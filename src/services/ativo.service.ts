import { z } from 'zod';
import {
  AtivoImobilizado,
  ItemDepreciado,
  ResultadoDepreciacao
} from '../models/ativo.model.js';
import { AtivoRepository } from '../repositories/ativo.repository.js';
import { EmpresaRepository } from '../repositories/empresa.repository.js';
import { PlanoContasRepository } from '../repositories/planoContas.repository.js';
import { AppError, NotFoundError } from '../shared/errors/AppError.js';
import { LancamentoService } from './lancamento.service.js';

const dataIsoRegex = /^\d{4}-\d{2}-\d{2}$/;

const criarAtivoSchema = z.object({
  codigo: z.string().trim().min(1, 'O código do ativo é obrigatório.'),
  nome: z.string().trim().min(1, 'O nome do ativo é obrigatório.'),
  descricao: z.string().trim().optional().nullable(),
  dataAquisicao: z.string().regex(dataIsoRegex, 'dataAquisicao deve estar no formato YYYY-MM-DD.'),
  valorAquisicao: z.number().positive('O valor de aquisição deve ser maior que zero.'),
  valorResidual: z.number().min(0, 'O valor residual não pode ser negativo.').default(0),
  vidaUtilMeses: z.number().int().positive('A vida útil em meses deve ser maior que zero.'),
  contaImobilizadoCodigo: z.string().trim().min(1).default('1.2.02'),
  contaDepreciacaoAcumuladaCodigo: z.string().trim().min(1).default('1.2.03'),
  contaDespesaDepreciacaoCodigo: z.string().trim().min(1).default('3.2.03'),
  gerarLancamentoAquisicao: z.boolean().optional().default(true),
  contaContrapartidaCodigo: z.string().trim().min(1).default('1.1.02'),
  documento: z.string().trim().optional().nullable()
});

const depreciarSchema = z.object({
  data: z.string().regex(dataIsoRegex, 'data deve estar no formato YYYY-MM-DD.'),
  competencia: z.string().trim().optional().nullable(),
  historico: z.string().trim().optional().nullable()
});

const baixarAtivoSchema = z.object({
  dataBaixa: z.string().regex(dataIsoRegex, 'dataBaixa deve estar no formato YYYY-MM-DD.'),
  contaContrapartidaBaixaCodigo: z.string().trim().min(1).default('3.2.03'),
  valorVenda: z.number().min(0).optional().default(0),
  contaRecebimentoVendaCodigo: z.string().trim().min(1).default('1.1.02'),
  historico: z.string().trim().optional().nullable()
});

export class AtivoService {
  private readonly repository: AtivoRepository;
  private readonly empresaRepository: EmpresaRepository;
  private readonly planoContasRepository: PlanoContasRepository;
  private readonly lancamentoService: LancamentoService;

  constructor(
    repository = new AtivoRepository(),
    empresaRepository = new EmpresaRepository(),
    planoContasRepository = new PlanoContasRepository(),
    lancamentoService = new LancamentoService()
  ) {
    this.repository = repository;
    this.empresaRepository = empresaRepository;
    this.planoContasRepository = planoContasRepository;
    this.lancamentoService = lancamentoService;
  }

  async listar(empresaId: number): Promise<AtivoImobilizado[]> {
    await this.validarEmpresaExistente(empresaId);
    return this.repository.listarPorEmpresa(empresaId);
  }

  async criar(empresaId: number, input: unknown): Promise<AtivoImobilizado> {
    await this.validarEmpresaExistente(empresaId);
    const dados = criarAtivoSchema.parse(input);

    if (dados.valorResidual >= dados.valorAquisicao) {
      throw new AppError(
        'O valor residual deve ser menor que o valor de aquisição para que haja parcela depreciável.',
        422
      );
    }

    const existente = await this.repository.buscarPorCodigo(empresaId, dados.codigo);
    if (existente) {
      throw new AppError(`Já existe um ativo com o código '${dados.codigo}' nesta empresa.`, 422);
    }

    const contas = await this.planoContasRepository.listarPorEmpresa(empresaId);
    const mapaContas = new Map(contas.map((c) => [c.codigo, c]));

    const contaImobilizado = this.obterContaAnalitica(mapaContas, dados.contaImobilizadoCodigo, 'Imobilizado');
    const contaDepAcum = this.obterContaAnalitica(
      mapaContas,
      dados.contaDepreciacaoAcumuladaCodigo,
      'Depreciação Acumulada'
    );
    const contaDespDep = this.obterContaAnalitica(
      mapaContas,
      dados.contaDespesaDepreciacaoCodigo,
      'Despesa com Depreciação'
    );

    let lancamentoAquisicaoId: number | null = null;

    if (dados.gerarLancamentoAquisicao) {
      const lancamento = await this.lancamentoService.criar(empresaId, {
        data: dados.dataAquisicao,
        historico: `Aquisição de ativo imobilizado: ${dados.nome} (${dados.codigo})`,
        documento: dados.documento || null,
        partidas: [
          { contaId: contaImobilizado.id, tipo: 'DEBITO', valor: dados.valorAquisicao },
          { contaCodigo: dados.contaContrapartidaCodigo, tipo: 'CREDITO', valor: dados.valorAquisicao }
        ]
      });
      lancamentoAquisicaoId = lancamento.id;
    }

    return this.repository.criar({
      empresaId,
      codigo: dados.codigo,
      nome: dados.nome,
      descricao: dados.descricao || null,
      dataAquisicao: dados.dataAquisicao,
      valorAquisicao: dados.valorAquisicao,
      valorResidual: dados.valorResidual,
      vidaUtilMeses: dados.vidaUtilMeses,
      contaImobilizadoId: contaImobilizado.id,
      contaDepreciacaoAcumuladaId: contaDepAcum.id,
      contaDespesaDepreciacaoId: contaDespDep.id,
      lancamentoAquisicaoId
    });
  }

  async depreciar(empresaId: number, input: unknown): Promise<ResultadoDepreciacao> {
    await this.validarEmpresaExistente(empresaId);
    const dados = depreciarSchema.parse(input);

    const ativos = await this.repository.listarPorEmpresa(empresaId);

    const elegiveis = ativos.filter((ativo) => {
      if (ativo.status !== 'ATIVO') return false;
      if (ativo.dataAquisicao > dados.data) return false;
      const depreciavelCentavos = Math.round((ativo.valorAquisicao - ativo.valorResidual) * 100);
      const acumuladaCentavos = Math.round(ativo.depreciacaoAcumulada * 100);
      return acumuladaCentavos < depreciavelCentavos;
    });

    if (elegiveis.length === 0) {
      throw new AppError(
        'Não há ativos elegíveis para depreciação na data informada (todos já estão totalmente depreciados, baixados ou foram adquiridos após a data).',
        422
      );
    }

    const itensDepreciados: ItemDepreciado[] = [];
    const debitosPorConta = new Map<number, number>();
    const creditosPorConta = new Map<number, number>();
    let totalDepreciadoCentavos = 0;

    for (const ativo of elegiveis) {
      const depreciavelCentavos = Math.round((ativo.valorAquisicao - ativo.valorResidual) * 100);
      const acumuladaAnteriorCentavos = Math.round(ativo.depreciacaoAcumulada * 100);
      const restanteCentavos = depreciavelCentavos - acumuladaAnteriorCentavos;

      const quotaLinearCentavos = Math.round(depreciavelCentavos / ativo.vidaUtilMeses);
      const quotaAplicadaCentavos = Math.min(quotaLinearCentavos, restanteCentavos);

      if (quotaAplicadaCentavos <= 0) continue;

      const acumuladaAtualCentavos = acumuladaAnteriorCentavos + quotaAplicadaCentavos;
      const saldoRestanteCentavos = depreciavelCentavos - acumuladaAtualCentavos;

      totalDepreciadoCentavos += quotaAplicadaCentavos;

      debitosPorConta.set(
        ativo.contaDespesaDepreciacaoId,
        (debitosPorConta.get(ativo.contaDespesaDepreciacaoId) ?? 0) + quotaAplicadaCentavos
      );
      creditosPorConta.set(
        ativo.contaDepreciacaoAcumuladaId,
        (creditosPorConta.get(ativo.contaDepreciacaoAcumuladaId) ?? 0) + quotaAplicadaCentavos
      );

      itensDepreciados.push({
        ativoId: ativo.id,
        codigo: ativo.codigo,
        nome: ativo.nome,
        quotaDepreciada: quotaAplicadaCentavos / 100,
        depreciacaoAcumuladaAnterior: acumuladaAnteriorCentavos / 100,
        depreciacaoAcumuladaAtual: acumuladaAtualCentavos / 100,
        saldoDepreciavelRestante: saldoRestanteCentavos / 100
      });
    }

    if (itensDepreciados.length === 0 || totalDepreciadoCentavos <= 0) {
      throw new AppError('Nenhum valor de depreciação pôde ser apurado para os ativos.', 422);
    }

    const partidas: Array<{ contaId: number; tipo: 'DEBITO' | 'CREDITO'; valor: number }> = [];

    for (const [contaId, centavos] of debitosPorConta.entries()) {
      partidas.push({ contaId, tipo: 'DEBITO', valor: centavos / 100 });
    }
    for (const [contaId, centavos] of creditosPorConta.entries()) {
      partidas.push({ contaId, tipo: 'CREDITO', valor: centavos / 100 });
    }

    const competenciaTexto = dados.competencia ? ` (${dados.competencia})` : '';
    const lancamento = await this.lancamentoService.criar(empresaId, {
      data: dados.data,
      historico:
        dados.historico ||
        `Apuração de depreciação mensal do ativo imobilizado${competenciaTexto}`,
      partidas
    });

    for (const item of itensDepreciados) {
      await this.repository.atualizarDepreciacaoAcumulada(
        item.ativoId,
        item.depreciacaoAcumuladaAtual
      );
    }

    return {
      empresaId,
      data: dados.data,
      competencia: dados.competencia ?? null,
      quantidadeAtivosDepreciados: itensDepreciados.length,
      valorTotalDepreciado: totalDepreciadoCentavos / 100,
      lancamentoId: lancamento.id,
      itens: itensDepreciados
    };
  }

  async baixar(empresaId: number, ativoId: number, input: unknown): Promise<AtivoImobilizado> {
    await this.validarEmpresaExistente(empresaId);
    const dados = baixarAtivoSchema.parse(input);

    if (Number.isNaN(ativoId) || ativoId <= 0) {
      throw new AppError('ID do ativo inválido.', 400);
    }

    const ativo = await this.repository.buscarPorId(empresaId, ativoId);
    if (!ativo) {
      throw new NotFoundError('Ativo imobilizado não encontrado para esta empresa.');
    }

    if (ativo.status === 'BAIXADO') {
      throw new AppError(`O ativo '${ativo.codigo} - ${ativo.nome}' já foi baixado.`, 422);
    }

    const partidas: Array<{
      contaId?: number;
      contaCodigo?: string;
      tipo: 'DEBITO' | 'CREDITO';
      valor: number;
    }> = [];

    // 1. Baixa o valor total de aquisição no Ativo Imobilizado (Crédito)
    partidas.push({
      contaId: ativo.contaImobilizadoId,
      tipo: 'CREDITO',
      valor: ativo.valorAquisicao
    });

    // 2. Estorna a depreciação acumulada já apropriada (Débito)
    if (ativo.depreciacaoAcumulada > 0) {
      partidas.push({
        contaId: ativo.contaDepreciacaoAcumuladaId,
        tipo: 'DEBITO',
        valor: ativo.depreciacaoAcumulada
      });
    }

    // 3. Apura o valor contábil residual líquido (valorAquisicao - depreciacaoAcumulada)
    const valorLiquidoCentavos = Math.round(
      (ativo.valorAquisicao - ativo.depreciacaoAcumulada) * 100
    );

    if (valorLiquidoCentavos > 0) {
      partidas.push({
        contaCodigo: dados.contaContrapartidaBaixaCodigo,
        tipo: 'DEBITO',
        valor: valorLiquidoCentavos / 100
      });
    }

    const lancamentoBaixa = await this.lancamentoService.criar(empresaId, {
      data: dados.dataBaixa,
      historico:
        dados.historico ||
        `Baixa de ativo imobilizado: ${ativo.nome} (${ativo.codigo})`,
      partidas
    });

    return this.repository.registrarBaixa(ativo.id, dados.dataBaixa, lancamentoBaixa.id);
  }

  private obterContaAnalitica(
    mapaContas: Map<string, any>,
    codigo: string,
    papel: string
  ) {
    const conta = mapaContas.get(codigo);
    if (!conta) {
      throw new AppError(
        `Conta contábil de ${papel} ('${codigo}') não encontrada no plano de contas desta empresa.`,
        422
      );
    }
    if (conta.tipo !== 'ANALITICA') {
      throw new AppError(
        `A conta de ${papel} ('${codigo}') deve ser do tipo ANALITICA.`,
        422
      );
    }
    return conta;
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