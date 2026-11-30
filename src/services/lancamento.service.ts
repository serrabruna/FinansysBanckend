import { z } from 'zod';
import {
  FiltroLancamentos,
  LancamentoContabil,
  PartidaPersistir
} from '../models/lancamento.model.js';
import { EmpresaRepository } from '../repositories/empresa.repository.js';
import { LancamentoRepository } from '../repositories/lancamento.repository.js';
import { PlanoContasRepository } from '../repositories/planoContas.repository.js';
import { AppError, NotFoundError } from '../shared/errors/AppError.js';

const dataIsoRegex = /^\d{4}-\d{2}-\d{2}$/;

const partidaInputSchema = z
  .object({
    contaId: z.number().int().positive().optional(),
    contaCodigo: z.string().trim().min(1).optional(),
    tipo: z.enum(['DEBITO', 'CREDITO']),
    valor: z.number().positive('O valor da partida deve ser maior que zero.')
  })
  .refine((p) => p.contaId !== undefined || p.contaCodigo !== undefined, {
    message: 'Informe contaId ou contaCodigo em cada partida.'
  });

const criarLancamentoSchema = z.object({
  data: z.string().regex(dataIsoRegex, 'Data inválida. Use o formato YYYY-MM-DD.'),
  historico: z.string().trim().min(1, 'O histórico do lançamento é obrigatório.'),
  documento: z.string().trim().optional().nullable(),
  partidas: z
    .array(partidaInputSchema)
    .min(2, 'Todo lançamento deve possuir no mínimo 2 partidas.')
});

const filtroSchema = z.object({
  dataInicio: z.string().regex(dataIsoRegex, 'dataInicio deve estar no formato YYYY-MM-DD.').optional(),
  dataFim: z.string().regex(dataIsoRegex, 'dataFim deve estar no formato YYYY-MM-DD.').optional()
});

export class LancamentoService {
  private readonly repository: LancamentoRepository;
  private readonly empresaRepository: EmpresaRepository;
  private readonly planoContasRepository: PlanoContasRepository;

  constructor(
    repository = new LancamentoRepository(),
    empresaRepository = new EmpresaRepository(),
    planoContasRepository = new PlanoContasRepository()
  ) {
    this.repository = repository;
    this.empresaRepository = empresaRepository;
    this.planoContasRepository = planoContasRepository;
  }

  async listar(empresaId: number, query: unknown): Promise<LancamentoContabil[]> {
    await this.validarEmpresaExistente(empresaId);
    const filtros: FiltroLancamentos = filtroSchema.parse(query ?? {});

    if (filtros.dataInicio && filtros.dataFim && filtros.dataInicio > filtros.dataFim) {
      throw new AppError('dataInicio não pode ser posterior a dataFim.', 422);
    }

    return this.repository.listarPorEmpresa(empresaId, filtros);
  }

  async criar(empresaId: number, input: unknown): Promise<LancamentoContabil> {
    await this.validarEmpresaExistente(empresaId);
    const dados = criarLancamentoSchema.parse(input);

    const possuiDebito = dados.partidas.some((p) => p.tipo === 'DEBITO');
    const possuiCredito = dados.partidas.some((p) => p.tipo === 'CREDITO');

    if (!possuiDebito || !possuiCredito) {
      throw new AppError(
        'Todo lançamento deve conter pelo menos uma partida a Débito e uma a Crédito.',
        422
      );
    }

    const totalDebitoCentavos = dados.partidas
      .filter((p) => p.tipo === 'DEBITO')
      .reduce((acc, p) => acc + Math.round(p.valor * 100), 0);

    const totalCreditoCentavos = dados.partidas
      .filter((p) => p.tipo === 'CREDITO')
      .reduce((acc, p) => acc + Math.round(p.valor * 100), 0);

    if (totalDebitoCentavos !== totalCreditoCentavos) {
      throw new AppError(
        `Partidas dobradas desbalanceadas: total Débito (R$ ${(totalDebitoCentavos / 100).toFixed(2)}) difere do total Crédito (R$ ${(totalCreditoCentavos / 100).toFixed(2)}).`,
        422
      );
    }

    const contasEmpresa = await this.planoContasRepository.listarPorEmpresa(empresaId);
    const mapaPorId = new Map(contasEmpresa.map((c) => [c.id, c]));
    const mapaPorCodigo = new Map(contasEmpresa.map((c) => [c.codigo, c]));

    const partidasValidadas: PartidaPersistir[] = dados.partidas.map((p) => {
      const conta = p.contaId !== undefined
        ? mapaPorId.get(p.contaId)
        : mapaPorCodigo.get(p.contaCodigo!);

      if (!conta) {
        const identificador = p.contaCodigo ?? p.contaId;
        throw new AppError(`Conta '${identificador}' não encontrada no plano de contas desta empresa.`, 422);
      }

      if (conta.tipo !== 'ANALITICA') {
        throw new AppError(
          `Não é permitido lançar na conta sintética '${conta.codigo} - ${conta.nome}'. Utilize apenas contas analíticas.`,
          422
        );
      }

      return {
        contaId: conta.id,
        tipo: p.tipo,
        valor: Math.round(p.valor * 100) / 100
      };
    });

    return this.repository.registrarAtomico({
      empresaId,
      data: dados.data,
      historico: dados.historico,
      documento: dados.documento || null,
      partidas: partidasValidadas
    });
  }

  async excluir(empresaId: number, id: number): Promise<void> {
    await this.validarEmpresaExistente(empresaId);

    if (Number.isNaN(id) || id <= 0) {
      throw new AppError('ID de lançamento inválido.', 400);
    }

    const existente = await this.repository.buscarPorId(empresaId, id);
    if (!existente) {
      throw new NotFoundError('Lançamento não encontrado para esta empresa.');
    }

    await this.repository.excluir(empresaId, id);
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