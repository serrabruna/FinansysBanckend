import { z } from 'zod';
import { MovimentacaoEstoque, ProdutoEstoque } from '../models/estoque.model.js';
import { EmpresaRepository } from '../repositories/empresa.repository.js';
import { EstoqueRepository } from '../repositories/estoque.repository.js';
import { AppError, NotFoundError } from '../shared/errors/AppError.js';
import { LancamentoService } from './lancamento.service.js';

const dataIsoRegex = /^\d{4}-\d{2}-\d{2}$/;

const criarProdutoSchema = z.object({
  codigo: z.string().trim().min(1, 'O código do produto é obrigatório.'),
  nome: z.string().trim().min(1, 'O nome do produto é obrigatório.'),
  unidade: z.string().trim().min(1).default('UN'),
  quantidadeInicial: z.number().min(0).optional().default(0),
  custoInicial: z.number().min(0).optional().default(0),
});

const entradaSchema = z
  .object({
    produtoId: z.number().int().positive().optional(),
    produtoCodigo: z.string().trim().min(1).optional(),
    data: z.string().regex(dataIsoRegex, 'Data inválida. Use o formato YYYY-MM-DD.'),
    quantidade: z.number().positive('A quantidade de entrada deve ser maior que zero.'),
    custoUnitario: z.number().positive('O custo unitário deve ser maior que zero.'),
    contaEstoqueCodigo: z.string().trim().min(1).default('1.1.04'),
    contaContrapartidaCodigo: z.string().trim().min(1).default('1.1.01'),
    documento: z.string().trim().optional().nullable(),
    observacao: z.string().trim().optional().nullable(),
  })
  .refine((d) => d.produtoId !== undefined || d.produtoCodigo !== undefined, {
    message: 'Informe produtoId ou produtoCodigo.',
  });

const saidaSchema = z
  .object({
    produtoId: z.number().int().positive().optional(),
    produtoCodigo: z.string().trim().min(1).optional(),
    data: z.string().regex(dataIsoRegex, 'Data inválida. Use o formato YYYY-MM-DD.'),
    quantidade: z.number().positive('A quantidade de saída deve ser maior que zero.'),
    precoVendaUnitario: z.number().positive().optional().nullable(),
    contaEstoqueCodigo: z.string().trim().min(1).default('1.1.04'),
    contaCmvCodigo: z.string().trim().min(1).default('3.1.01'),
    contaRecebimentoCodigo: z.string().trim().min(1).default('1.1.01'),
    contaReceitaCodigo: z.string().trim().min(1).default('4.1.01'),
    documento: z.string().trim().optional().nullable(),
    observacao: z.string().trim().optional().nullable(),
  })
  .refine((d) => d.produtoId !== undefined || d.produtoCodigo !== undefined, {
    message: 'Informe produtoId ou produtoCodigo.',
  });

export class EstoqueService {
  private readonly repository: EstoqueRepository;
  private readonly empresaRepository: EmpresaRepository;
  private readonly lancamentoService: LancamentoService;

  constructor(
    repository = new EstoqueRepository(),
    empresaRepository = new EmpresaRepository(),
    lancamentoService = new LancamentoService(),
  ) {
    this.repository = repository;
    this.empresaRepository = empresaRepository;
    this.lancamentoService = lancamentoService;
  }

  async listarProdutos(empresaId: number): Promise<ProdutoEstoque[]> {
    await this.validarEmpresaExistente(empresaId);
    return this.repository.listarProdutos(empresaId);
  }

  async criarProduto(empresaId: number, input: unknown): Promise<ProdutoEstoque> {
    await this.validarEmpresaExistente(empresaId);
    const dados = criarProdutoSchema.parse(input);

    const existente = await this.repository.buscarProdutoPorCodigo(empresaId, dados.codigo);
    if (existente) {
      throw new AppError(`Já existe um produto com o código '${dados.codigo}' nesta empresa.`, 422);
    }

    return this.repository.criarProduto({
      empresaId,
      codigo: dados.codigo,
      nome: dados.nome,
      unidade: dados.unidade.toUpperCase(),
      quantidadeInicial: dados.quantidadeInicial,
      custoInicial: dados.custoInicial,
    });
  }

  async listarMovimentacoes(empresaId: number): Promise<MovimentacaoEstoque[]> {
    await this.validarEmpresaExistente(empresaId);

    const [produtos, movimentacoesDesc] = await Promise.all([
      this.repository.listarProdutos(empresaId),
      this.repository.listarMovimentacoes(empresaId),
    ]);

    
    const cronologico = [...movimentacoesDesc].reverse();

    
    const variacaoLiquidaQtd = new Map<number, number>();
    const variacaoLiquidaValor = new Map<number, number>();

    for (const mov of cronologico) {
      const fator = mov.tipo === 'ENTRADA' ? 1 : -1;
      variacaoLiquidaQtd.set(
        mov.produtoId,
        (variacaoLiquidaQtd.get(mov.produtoId) ?? 0) + fator * mov.quantidade,
      );
      variacaoLiquidaValor.set(
        mov.produtoId,
        (variacaoLiquidaValor.get(mov.produtoId) ?? 0) + fator * mov.valorTotal,
      );
    }

    const saldoQtdPorProduto = new Map<number, number>();
    const saldoValorPorProduto = new Map<number, number>();

    for (const prod of produtos) {
      const qtdInicial = prod.quantidadeAtual - (variacaoLiquidaQtd.get(prod.id) ?? 0);
      const valorInicial = prod.valorTotalEstoque - (variacaoLiquidaValor.get(prod.id) ?? 0);
      saldoQtdPorProduto.set(prod.id, Math.max(0, Math.round(qtdInicial * 10000) / 10000));
      saldoValorPorProduto.set(prod.id, Math.max(0, Math.round(valorInicial * 100) / 100));
    }

    
    const comSaldoHistorico = cronologico.map((mov) => {
      const fator = mov.tipo === 'ENTRADA' ? 1 : -1;

      const novaQtd =
        Math.round(((saldoQtdPorProduto.get(mov.produtoId) ?? 0) + fator * mov.quantidade) * 10000) /
        10000;
      const novoValor =
        Math.round(((saldoValorPorProduto.get(mov.produtoId) ?? 0) + fator * mov.valorTotal) * 100) /
        100;

      saldoQtdPorProduto.set(mov.produtoId, novaQtd);
      saldoValorPorProduto.set(mov.produtoId, novoValor);

      return {
        ...mov,
        saldoQuantidadeApos: novaQtd,
        saldoValorTotalApos: novoValor,
      };
    });

    
    return comSaldoHistorico.reverse();
  }

  async registrarEntrada(empresaId: number, input: unknown): Promise<MovimentacaoEstoque> {
    await this.validarEmpresaExistente(empresaId);
    const dados = entradaSchema.parse(input);

    const produto = await this.resolverProduto(empresaId, dados.produtoId, dados.produtoCodigo);

    const valorEntrada = Math.round(dados.quantidade * dados.custoUnitario * 100) / 100;
    if (valorEntrada <= 0) {
      throw new AppError('O valor total da entrada deve ser maior que zero.', 422);
    }

    const valorAtualEstoque = produto.quantidadeAtual * produto.custoMedio;
    const novaQuantidade = Math.round((produto.quantidadeAtual + dados.quantidade) * 10000) / 10000;
    const novoCustoMedio =
      Math.round(((valorAtualEstoque + valorEntrada) / novaQuantidade) * 10000) / 10000;
    const novoValorTotal = Math.round(novaQuantidade * novoCustoMedio * 100) / 100;

    
    const lancamento = await this.lancamentoService.criar(empresaId, {
      data: dados.data,
      historico:
        dados.observacao ||
        `Entrada de estoque: ${dados.quantidade} ${produto.unidade} de ${produto.nome} (${produto.codigo})`,
      documento: dados.documento || null,
      partidas: [
        { contaCodigo: dados.contaEstoqueCodigo, tipo: 'DEBITO', valor: valorEntrada },
        { contaCodigo: dados.contaContrapartidaCodigo, tipo: 'CREDITO', valor: valorEntrada },
      ],
    });

    
    await this.repository.atualizarSaldoECusto(produto.id, novaQuantidade, novoCustoMedio);

    
    const movimentacao = await this.repository.registrarMovimentacao({
      empresaId,
      produtoId: produto.id,
      lancamentoId: lancamento.id,
      tipo: 'ENTRADA',
      data: dados.data,
      quantidade: dados.quantidade,
      custoUnitario: dados.custoUnitario,
      valorTotal: valorEntrada,
      documento: dados.documento || null,
      observacao: dados.observacao || null,
    });

    return {
      ...movimentacao,
      saldoQuantidadeApos: novaQuantidade,
      saldoValorTotalApos: novoValorTotal,
    };
  }

  async registrarSaida(empresaId: number, input: unknown): Promise<MovimentacaoEstoque> {
    await this.validarEmpresaExistente(empresaId);
    const dados = saidaSchema.parse(input);

    const produto = await this.resolverProduto(empresaId, dados.produtoId, dados.produtoCodigo);

    
    if (dados.quantidade > produto.quantidadeAtual) {
      throw new AppError(
        `Saldo insuficiente em estoque para '${produto.codigo} - ${produto.nome}'. Disponível: ${produto.quantidadeAtual} ${produto.unidade}; solicitado: ${dados.quantidade} ${produto.unidade}.`,
        422,
      );
    }

    const custoUnitarioSaida = produto.custoMedio;
    const valorCmv = Math.round(dados.quantidade * custoUnitarioSaida * 100) / 100;

    if (valorCmv <= 0) {
      throw new AppError(
        'O produto não possui custo médio registrado para apuração de CMV.',
        422,
      );
    }

    const partidas: Array<{ contaCodigo: string; tipo: 'DEBITO' | 'CREDITO'; valor: number }> = [
      { contaCodigo: dados.contaCmvCodigo, tipo: 'DEBITO', valor: valorCmv },
      { contaCodigo: dados.contaEstoqueCodigo, tipo: 'CREDITO', valor: valorCmv },
    ];

    let valorVendaTotal: number | null = null;
    if (dados.precoVendaUnitario !== undefined && dados.precoVendaUnitario !== null) {
      valorVendaTotal = Math.round(dados.quantidade * dados.precoVendaUnitario * 100) / 100;
      partidas.push(
        { contaCodigo: dados.contaRecebimentoCodigo, tipo: 'DEBITO', valor: valorVendaTotal },
        { contaCodigo: dados.contaReceitaCodigo, tipo: 'CREDITO', valor: valorVendaTotal },
      );
    }

    
    const lancamento = await this.lancamentoService.criar(empresaId, {
      data: dados.data,
      historico:
        dados.observacao ||
        `${valorVendaTotal ? 'Venda e baixa' : 'Baixa'} de estoque: ${dados.quantidade} ${produto.unidade} de ${produto.nome} (${produto.codigo})`,
      documento: dados.documento || null,
      partidas,
    });

    
    const novaQuantidade = Math.round((produto.quantidadeAtual - dados.quantidade) * 10000) / 10000;
    const novoValorTotal = Math.round(novaQuantidade * produto.custoMedio * 100) / 100;
    await this.repository.atualizarSaldoECusto(produto.id, novaQuantidade, produto.custoMedio);

    
    const movimentacao = await this.repository.registrarMovimentacao({
      empresaId,
      produtoId: produto.id,
      lancamentoId: lancamento.id,
      tipo: 'SAIDA',
      data: dados.data,
      quantidade: dados.quantidade,
      custoUnitario: custoUnitarioSaida,
      valorTotal: valorCmv,
      precoVendaUnitario: dados.precoVendaUnitario ?? null,
      valorVendaTotal,
      documento: dados.documento || null,
      observacao: dados.observacao || null,
    });

    return {
      ...movimentacao,
      saldoQuantidadeApos: novaQuantidade,
      saldoValorTotalApos: novoValorTotal,
    };
  }

  private async resolverProduto(
    empresaId: number,
    produtoId?: number,
    produtoCodigo?: string,
  ): Promise<ProdutoEstoque> {
    const produto =
      produtoId !== undefined
        ? await this.repository.buscarProdutoPorId(empresaId, produtoId)
        : await this.repository.buscarProdutoPorCodigo(empresaId, produtoCodigo!);

    if (!produto) {
      throw new NotFoundError(
        `Produto '${produtoCodigo ?? produtoId}' não encontrado no estoque desta empresa.`,
      );
    }

    return produto;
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