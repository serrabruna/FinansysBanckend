import { z } from 'zod';
import { ContaContabil, CriarContaContabilInput } from '../models/planoContas.model.js';
import { EmpresaRepository } from '../repositories/empresa.repository.js';
import { PlanoContasRepository } from '../repositories/planoContas.repository.js';
import { AppError, NotFoundError } from '../shared/errors/AppError.js';

const contaSchema = z.object({
  codigo: z.string().trim().min(1, 'O código da conta é obrigatório.'),
  nome: z.string().trim().min(1, 'O nome da conta é obrigatório.'),
  grupo: z.enum(['ATIVO', 'PASSIVO', 'PATRIMONIO_LIQUIDO', 'RECEITAS', 'DESPESAS']),
  subgrupo: z.string().trim().optional().nullable(),
  tipo: z.enum(['SINTETICA', 'ANALITICA']),
  natureza: z.enum(['DEVEDORA', 'CREDORA']),
  saldoInicial: z.number().optional().default(0)
});

export class PlanoContasService {
  private readonly repository: PlanoContasRepository;
  private readonly empresaRepository: EmpresaRepository;

  constructor(
    repository = new PlanoContasRepository(),
    empresaRepository = new EmpresaRepository()
  ) {
    this.repository = repository;
    this.empresaRepository = empresaRepository;
  }

  async listar(empresaId: number): Promise<ContaContabil[]> {
    await this.validarEmpresaExistente(empresaId);
    return this.repository.listarPorEmpresa(empresaId);
  }

  async criar(empresaId: number, input: unknown): Promise<ContaContabil> {
    await this.validarEmpresaExistente(empresaId);
    const dados = contaSchema.parse(input);

    const existente = await this.repository.buscarPorEmpresaECodigo(empresaId, dados.codigo);
    if (existente) {
      throw new AppError(`Já existe uma conta com o código '${dados.codigo}' nesta empresa.`, 422);
    }

    return this.repository.criar({
      empresaId,
      codigo: dados.codigo,
      nome: dados.nome,
      grupo: dados.grupo,
      subgrupo: dados.subgrupo || null,
      tipo: dados.tipo,
      natureza: dados.natureza,
      saldoInicial: dados.saldoInicial ?? 0
    });
  }

  async atualizar(empresaId: number, codigoAtual: string, input: unknown): Promise<ContaContabil> {
    await this.validarEmpresaExistente(empresaId);
    const dados = contaSchema.parse(input);
    const codigoNormalizado = codigoAtual.trim();

    const conta = await this.repository.buscarPorEmpresaECodigo(empresaId, codigoNormalizado);
    if (!conta) {
      throw new NotFoundError(`Conta '${codigoNormalizado}' não encontrada para esta empresa.`);
    }

    if (codigoNormalizado !== dados.codigo) {
      const conflito = await this.repository.buscarPorEmpresaECodigo(empresaId, dados.codigo);
      if (conflito) {
        throw new AppError(`Já existe outra conta com o código '${dados.codigo}' nesta empresa.`, 422);
      }
    }

    return this.repository.atualizar(conta.id, {
      codigo: dados.codigo,
      nome: dados.nome,
      grupo: dados.grupo,
      subgrupo: dados.subgrupo || null,
      tipo: dados.tipo,
      natureza: dados.natureza,
      saldoInicial: dados.saldoInicial ?? conta.saldoInicial
    });
  }

  async excluir(empresaId: number, codigo: string): Promise<void> {
    await this.validarEmpresaExistente(empresaId);
    const codigoNormalizado = codigo.trim();

    const conta = await this.repository.buscarPorEmpresaECodigo(empresaId, codigoNormalizado);
    if (!conta) {
      throw new NotFoundError(`Conta '${codigoNormalizado}' não encontrada para esta empresa.`);
    }

    const possuiLancamentos = await this.repository.possuiLancamentosVinculados(conta.id);
    if (possuiLancamentos) {
      throw new AppError(
        `Não é possível excluir a conta '${codigoNormalizado}' pois ela já possui lançamentos vinculados.`,
        422
      );
    }

    await this.repository.excluir(conta.id);
  }

  async carregarPlanoPadrao(empresaId: number): Promise<ContaContabil[]> {
    await this.validarEmpresaExistente(empresaId);

    if (await this.repository.empresaPossuiContas(empresaId)) {
      throw new AppError(
        'A empresa já possui contas cadastradas. Remova-as antes de carregar o plano padrão.',
        422
      );
    }

    const contasPadrao: CriarContaContabilInput[] = [
      // 1 - ATIVO
      { empresaId, codigo: '1', nome: 'ATIVO', grupo: 'ATIVO', subgrupo: null, tipo: 'SINTETICA', natureza: 'DEVEDORA', saldoInicial: 0 },
      { empresaId, codigo: '1.1', nome: 'ATIVO CIRCULANTE', grupo: 'ATIVO', subgrupo: 'Circulante', tipo: 'SINTETICA', natureza: 'DEVEDORA', saldoInicial: 0 },
      { empresaId, codigo: '1.1.01', nome: 'Caixa Geral', grupo: 'ATIVO', subgrupo: 'Disponibilidades', tipo: 'ANALITICA', natureza: 'DEVEDORA', saldoInicial: 0 },
      { empresaId, codigo: '1.1.02', nome: 'Bancos Conta Movimento', grupo: 'ATIVO', subgrupo: 'Disponibilidades', tipo: 'ANALITICA', natureza: 'DEVEDORA', saldoInicial: 0 },
      { empresaId, codigo: '1.1.03', nome: 'Clientes a Receber', grupo: 'ATIVO', subgrupo: 'Créditos', tipo: 'ANALITICA', natureza: 'DEVEDORA', saldoInicial: 0 },
      { empresaId, codigo: '1.1.04', nome: 'Estoque de Mercadorias', grupo: 'ATIVO', subgrupo: 'Estoques', tipo: 'ANALITICA', natureza: 'DEVEDORA', saldoInicial: 0 },
      { empresaId, codigo: '1.2', nome: 'ATIVO NÃO CIRCULANTE', grupo: 'ATIVO', subgrupo: 'Não Circulante', tipo: 'SINTETICA', natureza: 'DEVEDORA', saldoInicial: 0 },
      { empresaId, codigo: '1.2.01', nome: 'Móveis e Utensílios', grupo: 'ATIVO', subgrupo: 'Imobilizado', tipo: 'ANALITICA', natureza: 'DEVEDORA', saldoInicial: 0 },
      { empresaId, codigo: '1.2.02', nome: 'Equipamentos de Informática', grupo: 'ATIVO', subgrupo: 'Imobilizado', tipo: 'ANALITICA', natureza: 'DEVEDORA', saldoInicial: 0 },
      { empresaId, codigo: '1.2.03', nome: '(-) Depreciação Acumulada', grupo: 'ATIVO', subgrupo: 'Imobilizado', tipo: 'ANALITICA', natureza: 'CREDORA', saldoInicial: 0 },

      // 2 - PASSIVO E PATRIMÔNIO LÍQUIDO
      { empresaId, codigo: '2', nome: 'PASSIVO', grupo: 'PASSIVO', subgrupo: null, tipo: 'SINTETICA', natureza: 'CREDORA', saldoInicial: 0 },
      { empresaId, codigo: '2.1', nome: 'PASSIVO CIRCULANTE', grupo: 'PASSIVO', subgrupo: 'Circulante', tipo: 'SINTETICA', natureza: 'CREDORA', saldoInicial: 0 },
      { empresaId, codigo: '2.1.01', nome: 'Fornecedores a Pagar', grupo: 'PASSIVO', subgrupo: 'Obrigações', tipo: 'ANALITICA', natureza: 'CREDORA', saldoInicial: 0 },
      { empresaId, codigo: '2.1.02', nome: 'Salários e Encargos a Pagar', grupo: 'PASSIVO', subgrupo: 'Obrigações Trabalhistas', tipo: 'ANALITICA', natureza: 'CREDORA', saldoInicial: 0 },
      { empresaId, codigo: '2.1.03', nome: 'Impostos a Recolher', grupo: 'PASSIVO', subgrupo: 'Obrigações Tributárias', tipo: 'ANALITICA', natureza: 'CREDORA', saldoInicial: 0 },
      { empresaId, codigo: '2.3', nome: 'PATRIMÔNIO LÍQUIDO', grupo: 'PATRIMONIO_LIQUIDO', subgrupo: 'Patrimônio Líquido', tipo: 'SINTETICA', natureza: 'CREDORA', saldoInicial: 0 },
      { empresaId, codigo: '2.3.01', nome: 'Capital Social Subscrito', grupo: 'PATRIMONIO_LIQUIDO', subgrupo: 'Capital', tipo: 'ANALITICA', natureza: 'CREDORA', saldoInicial: 0 },
      { empresaId, codigo: '2.3.02', nome: 'Lucros ou Prejuízos Acumulados', grupo: 'PATRIMONIO_LIQUIDO', subgrupo: 'Reservas/Resultados', tipo: 'ANALITICA', natureza: 'CREDORA', saldoInicial: 0 },

      // 3 - DESPESAS E CUSTOS
      { empresaId, codigo: '3', nome: 'DESPESAS E CUSTOS', grupo: 'DESPESAS', subgrupo: null, tipo: 'SINTETICA', natureza: 'DEVEDORA', saldoInicial: 0 },
      { empresaId, codigo: '3.1.01', nome: 'Custo das Mercadorias Vendidas (CMV)', grupo: 'DESPESAS', subgrupo: 'Custos', tipo: 'ANALITICA', natureza: 'DEVEDORA', saldoInicial: 0 },
      { empresaId, codigo: '3.2.01', nome: 'Despesas com Salários', grupo: 'DESPESAS', subgrupo: 'Despesas Operacionais', tipo: 'ANALITICA', natureza: 'DEVEDORA', saldoInicial: 0 },
      { empresaId, codigo: '3.2.02', nome: 'Despesas com Aluguel e Energia', grupo: 'DESPESAS', subgrupo: 'Despesas Operacionais', tipo: 'ANALITICA', natureza: 'DEVEDORA', saldoInicial: 0 },
      { empresaId, codigo: '3.2.03', nome: 'Despesa com Depreciação', grupo: 'DESPESAS', subgrupo: 'Despesas Operacionais', tipo: 'ANALITICA', natureza: 'DEVEDORA', saldoInicial: 0 },

      // 4 - RECEITAS
      { empresaId, codigo: '4', nome: 'RECEITAS', grupo: 'RECEITAS', subgrupo: null, tipo: 'SINTETICA', natureza: 'CREDORA', saldoInicial: 0 },
      { empresaId, codigo: '4.1.01', nome: 'Receita Bruta de Vendas', grupo: 'RECEITAS', subgrupo: 'Receita Operacional', tipo: 'ANALITICA', natureza: 'CREDORA', saldoInicial: 0 },
      { empresaId, codigo: '4.1.02', nome: 'Receita de Prestação de Serviços', grupo: 'RECEITAS', subgrupo: 'Receita Operacional', tipo: 'ANALITICA', natureza: 'CREDORA', saldoInicial: 0 }
    ];

    return this.repository.criarEmLote(contasPadrao);
  }

  async importar(empresaId: number, input: unknown): Promise<ContaContabil[]> {
    await this.validarEmpresaExistente(empresaId);

    const contas = z
      .array(contaSchema)
      .min(1, 'A lista de contas para importação não pode estar vazia.')
      .parse(input);

    const codigosNoLote = new Set<string>();
    for (const conta of contas) {
      if (codigosNoLote.has(conta.codigo)) {
        throw new AppError(`Código duplicado dentro do arquivo de importação: '${conta.codigo}'.`, 422);
      }
      codigosNoLote.add(conta.codigo);
    }

    const duplicadosNoBanco = await this.repository.listarCodigosExistentes(
      empresaId,
      Array.from(codigosNoLote)
    );

    if (duplicadosNoBanco.length > 0) {
      throw new AppError(
        `Já existe uma conta cadastrada com o código '${duplicadosNoBanco[0]}' nesta empresa.`,
        422
      );
    }

    const listaParaInserir: CriarContaContabilInput[] = contas.map((c) => ({
      empresaId,
      codigo: c.codigo,
      nome: c.nome,
      grupo: c.grupo,
      subgrupo: c.subgrupo || null,
      tipo: c.tipo,
      natureza: c.natureza,
      saldoInicial: c.saldoInicial ?? 0
    }));

    return this.repository.criarEmLote(listaParaInserir);
  }

  private async validarEmpresaExistente(empresaId: number): Promise<void> {
    if (Number.isNaN(empresaId) || empresaId <= 0) {
      throw new AppError('ID de empresa inválido.', 400);
    }

    const empresa = await this.empresaRepository.buscarPorId(empresaId);
    if (!empresa) {
      throw new NotFoundError('Empresa não encontrada.');
    }
  }
}