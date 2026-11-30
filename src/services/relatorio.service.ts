import { z } from 'zod';
import { ContaContabil, NaturezaConta } from '../models/planoContas.model.js';
import {
  ContaBalanco,
  ContaLivroRazao,
  FiltroRelatorio,
  ItemDre,
  LinhaBalancete,
  MovimentoRazao,
  RelatorioBalancoPatrimonial,
  RelatorioBalancete,
  RelatorioDre
} from '../models/relatorio.model.js';
import { EmpresaRepository } from '../repositories/empresa.repository.js';
import { PlanoContasRepository } from '../repositories/planoContas.repository.js';
import { PartidaHistorica, RelatorioRepository } from '../repositories/relatorio.repository.js';
import { AppError, NotFoundError } from '../shared/errors/AppError.js';

const dataIsoRegex = /^\d{4}-\d{2}-\d{2}$/;

const filtroRelatorioSchema = z.object({
  dataInicio: z.string().regex(dataIsoRegex, 'dataInicio deve estar no formato YYYY-MM-DD.').optional(),
  dataFim: z.string().regex(dataIsoRegex, 'dataFim deve estar no formato YYYY-MM-DD.').optional(),
  contaCodigo: z.string().trim().min(1).optional()
});

interface ResumoContaCentavos {
  conta: ContaContabil;
  saldoAnteriorSigned: number; // + Devedor | - Credor
  debitosPeriodo: number;
  creditosPeriodo: number;
  saldoAtualSigned: number;    // + Devedor | - Credor
  partidasPeriodo: PartidaHistorica[];
}

export class RelatorioService {
  private readonly relatorioRepository: RelatorioRepository;
  private readonly planoContasRepository: PlanoContasRepository;
  private readonly empresaRepository: EmpresaRepository;

  constructor(
    relatorioRepository = new RelatorioRepository(),
    planoContasRepository = new PlanoContasRepository(),
    empresaRepository = new EmpresaRepository()
  ) {
    this.relatorioRepository = relatorioRepository;
    this.planoContasRepository = planoContasRepository;
    this.empresaRepository = empresaRepository;
  }

  async gerarLivroRazao(empresaId: number, query: unknown): Promise<ContaLivroRazao[]> {
    const filtros = await this.validarEntrada(empresaId, query);
    const { contas, resumos } = await this.processarMovimentacoes(empresaId, filtros);

    const contasAnaliticas = contas.filter((c) => {
      if (c.tipo !== 'ANALITICA') return false;
      if (filtros.contaCodigo && c.codigo !== filtros.contaCodigo) return false;
      return true;
    });

    if (filtros.contaCodigo && contasAnaliticas.length === 0) {
      throw new NotFoundError(
        `Conta analítica '${filtros.contaCodigo}' não encontrada no plano de contas desta empresa.`
      );
    }

    return contasAnaliticas.map((conta) => {
      const resumo = resumos.get(conta.id)!;
      let saldoCorrente = resumo.saldoAnteriorSigned;

      const movimentos: MovimentoRazao[] = resumo.partidasPeriodo.map((p) => {
        const debito = p.tipo === 'DEBITO' ? p.valorCentavos : 0;
        const credito = p.tipo === 'CREDITO' ? p.valorCentavos : 0;
        saldoCorrente += debito - credito;

        return {
          lancamentoId: p.lancamentoId,
          data: p.data,
          historico: p.historico,
          documento: p.documento,
          debito: this.paraReais(debito),
          credito: this.paraReais(credito),
          saldoProgressivo: this.paraReais(Math.abs(saldoCorrente)),
          naturezaSaldo: this.definirNaturezaSaldo(saldoCorrente, conta.natureza)
        };
      });

      return {
        contaId: conta.id,
        codigo: conta.codigo,
        nome: conta.nome,
        grupo: conta.grupo,
        subgrupo: conta.subgrupo,
        natureza: conta.natureza,
        saldoAnterior: this.paraReais(Math.abs(resumo.saldoAnteriorSigned)),
        totalDebitos: this.paraReais(resumo.debitosPeriodo),
        totalCreditos: this.paraReais(resumo.creditosPeriodo),
        saldoFinal: this.paraReais(Math.abs(resumo.saldoAtualSigned)),
        naturezaSaldoFinal: this.definirNaturezaSaldo(resumo.saldoAtualSigned, conta.natureza),
        movimentos
      };
    });
  }

  async gerarBalancete(empresaId: number, query: unknown): Promise<RelatorioBalancete> {
    const filtros = await this.validarEntrada(empresaId, query);
    const { contas, resumos } = await this.processarMovimentacoes(empresaId, filtros);

    const linhas: LinhaBalancete[] = [];
    let totalAntDevedor = 0;
    let totalAntCredor = 0;
    let totalMovDebito = 0;
    let totalMovCredito = 0;
    let totalAtualDevedor = 0;
    let totalAtualCredor = 0;

    for (const conta of contas) {
      let saldoAntSigned = 0;
      let movDeb = 0;
      let movCred = 0;

      if (conta.tipo === 'ANALITICA') {
        const r = resumos.get(conta.id)!;
        saldoAntSigned = r.saldoAnteriorSigned;
        movDeb = r.debitosPeriodo;
        movCred = r.creditosPeriodo;
      } else {
        // Totaliza contas analíticas filhas (ex: '1.1' agrega '1.1.01', '1.1.02', ...)
        const prefixo = `${conta.codigo}.`;
        for (const filha of contas) {
          if (filha.tipo === 'ANALITICA' && filha.codigo.startsWith(prefixo)) {
            const r = resumos.get(filha.id)!;
            saldoAntSigned += r.saldoAnteriorSigned;
            movDeb += r.debitosPeriodo;
            movCred += r.creditosPeriodo;
          }
        }
      }

      const saldoAtualSigned = saldoAntSigned + movDeb - movCred;

      const antDev = saldoAntSigned > 0 ? saldoAntSigned : 0;
      const antCred = saldoAntSigned < 0 ? Math.abs(saldoAntSigned) : 0;
      const atualDev = saldoAtualSigned > 0 ? saldoAtualSigned : 0;
      const atualCred = saldoAtualSigned < 0 ? Math.abs(saldoAtualSigned) : 0;

      // Soma nos totais gerais apenas as contas analíticas para não duplicar com sintéticas
      if (conta.tipo === 'ANALITICA') {
        totalAntDevedor += antDev;
        totalAntCredor += antCred;
        totalMovDebito += movDeb;
        totalMovCredito += movCred;
        totalAtualDevedor += atualDev;
        totalAtualCredor += atualCred;
      }

      linhas.push({
        contaId: conta.id,
        codigo: conta.codigo,
        nome: conta.nome,
        grupo: conta.grupo,
        subgrupo: conta.subgrupo,
        tipo: conta.tipo,
        natureza: conta.natureza,
        saldoAnteriorDevedor: this.paraReais(antDev),
        saldoAnteriorCredor: this.paraReais(antCred),
        movimentoDebito: this.paraReais(movDeb),
        movimentoCredito: this.paraReais(movCred),
        saldoAtualDevedor: this.paraReais(atualDev),
        saldoAtualCredor: this.paraReais(atualCred)
      });
    }

    const equilibrado =
      totalAntDevedor === totalAntCredor &&
      totalMovDebito === totalMovCredito &&
      totalAtualDevedor === totalAtualCredor;

    return {
      empresaId,
      periodo: {
        dataInicio: filtros.dataInicio ?? null,
        dataFim: filtros.dataFim ?? null
      },
      contas: linhas,
      totais: {
        saldoAnteriorDevedor: this.paraReais(totalAntDevedor),
        saldoAnteriorCredor: this.paraReais(totalAntCredor),
        movimentoDebito: this.paraReais(totalMovDebito),
        movimentoCredito: this.paraReais(totalMovCredito),
        saldoAtualDevedor: this.paraReais(totalAtualDevedor),
        saldoAtualCredor: this.paraReais(totalAtualCredor),
        equilibrado
      }
    };
  }

  async gerarDre(empresaId: number, query: unknown): Promise<RelatorioDre> {
    const filtros = await this.validarEntrada(empresaId, query);
    const { contas, resumos } = await this.processarMovimentacoes(empresaId, filtros);

    const receitas: ItemDre[] = [];
    const custos: ItemDre[] = [];
    const despesasOperacionais: ItemDre[] = [];

    let totalReceitasCentavos = 0;
    let totalCustosCentavos = 0;
    let totalDespesasCentavos = 0;

    for (const conta of contas) {
      if (conta.tipo !== 'ANALITICA') continue;
      if (conta.grupo !== 'RECEITAS' && conta.grupo !== 'DESPESAS') continue;

      const r = resumos.get(conta.id)!;
      // Quando dataInicio é informada, a DRE apura a variação líquida do período;
      // sem dataInicio, apura o saldo acumulado até dataFim.
      const variacaoSigned = filtros.dataInicio
        ? r.debitosPeriodo - r.creditosPeriodo
        : r.saldoAtualSigned;

      if (conta.grupo === 'RECEITAS') {
        // Receita tem natureza credora (variacaoSigned negativo representa receita positiva)
        const valorCentavos = -variacaoSigned;
        totalReceitasCentavos += valorCentavos;
        receitas.push({
          codigo: conta.codigo,
          nome: conta.nome,
          subgrupo: conta.subgrupo,
          valor: this.paraReais(valorCentavos)
        });
      } else {
        // Despesa/Custo tem natureza devedora (variacaoSigned positivo representa gasto positivo)
        const valorCentavos = variacaoSigned;
        const ehCusto =
          conta.codigo.startsWith('3.1') ||
          (conta.subgrupo?.toLowerCase().includes('custo') ?? false);

        if (ehCusto) {
          totalCustosCentavos += valorCentavos;
          custos.push({
            codigo: conta.codigo,
            nome: conta.nome,
            subgrupo: conta.subgrupo,
            valor: this.paraReais(valorCentavos)
          });
        } else {
          totalDespesasCentavos += valorCentavos;
          despesasOperacionais.push({
            codigo: conta.codigo,
            nome: conta.nome,
            subgrupo: conta.subgrupo,
            valor: this.paraReais(valorCentavos)
          });
        }
      }
    }

    const lucroBrutoCentavos = totalReceitasCentavos - totalCustosCentavos;
    const resultadoLiquidoCentavos = lucroBrutoCentavos - totalDespesasCentavos;

    let situacao: 'LUCRO' | 'PREJUIZO' | 'EQUILIBRIO' = 'EQUILIBRIO';
    if (resultadoLiquidoCentavos > 0) situacao = 'LUCRO';
    else if (resultadoLiquidoCentavos < 0) situacao = 'PREJUIZO';

    return {
      empresaId,
      periodo: {
        dataInicio: filtros.dataInicio ?? null,
        dataFim: filtros.dataFim ?? null
      },
      receitas,
      totalReceitas: this.paraReais(totalReceitasCentavos),
      custos,
      totalCustos: this.paraReais(totalCustosCentavos),
      lucroBruto: this.paraReais(lucroBrutoCentavos),
      despesasOperacionais,
      totalDespesasOperacionais: this.paraReais(totalDespesasCentavos),
      resultadoLiquido: this.paraReais(resultadoLiquidoCentavos),
      situacao
    };
  }

  async gerarBalancoPatrimonial(
    empresaId: number,
    query: unknown
  ): Promise<RelatorioBalancoPatrimonial> {
    const filtros = await this.validarEntrada(empresaId, query);
    // O Balanço Patrimonial é estático na dataBase (dataFim): considera saldo inicial + toda movimentação até dataFim
    const { contas, resumos } = await this.processarMovimentacoes(empresaId, {
      dataFim: filtros.dataFim
    });

    const ativoCirculante: ContaBalanco[] = [];
    const ativoNaoCirculante: ContaBalanco[] = [];
    const passivoCirculante: ContaBalanco[] = [];
    const passivoNaoCirculante: ContaBalanco[] = [];
    const patrimonioLiquido: ContaBalanco[] = [];

    let totalAtivoCirculanteCentavos = 0;
    let totalAtivoNaoCirculanteCentavos = 0;
    let totalPassivoCirculanteCentavos = 0;
    let totalPassivoNaoCirculanteCentavos = 0;
    let totalPlCentavos = 0;
    let resultadoExercicioCentavos = 0; // + Lucro (credor) | - Prejuízo (devedor)

    for (const conta of contas) {
      if (conta.tipo !== 'ANALITICA') continue;
      const r = resumos.get(conta.id)!;

      if (conta.grupo === 'ATIVO') {
        // No Ativo, saldo devedor (+) aumenta o Ativo e saldo credor (-) reduz (ex: Depreciação Acumulada)
        const saldoAtivoCentavos = r.saldoAtualSigned;
        const item: ContaBalanco = {
          codigo: conta.codigo,
          nome: conta.nome,
          subgrupo: conta.subgrupo,
          saldo: this.paraReais(saldoAtivoCentavos)
        };

        const ehNaoCirculante =
          conta.codigo.startsWith('1.2') ||
          (conta.subgrupo?.toLowerCase().includes('não circulante') ?? false) ||
          (conta.subgrupo?.toLowerCase().includes('imobilizado') ?? false);

        if (ehNaoCirculante) {
          ativoNaoCirculante.push(item);
          totalAtivoNaoCirculanteCentavos += saldoAtivoCentavos;
        } else {
          ativoCirculante.push(item);
          totalAtivoCirculanteCentavos += saldoAtivoCentavos;
        }
      } else if (conta.grupo === 'PASSIVO') {
        // No Passivo, saldo credor (-r.saldoAtualSigned) aumenta o Passivo
        const saldoPassivoCentavos = -r.saldoAtualSigned;
        const item: ContaBalanco = {
          codigo: conta.codigo,
          nome: conta.nome,
          subgrupo: conta.subgrupo,
          saldo: this.paraReais(saldoPassivoCentavos)
        };

        const ehNaoCirculante =
          conta.codigo.startsWith('2.2') ||
          (conta.subgrupo?.toLowerCase().includes('não circulante') ?? false);

        if (ehNaoCirculante) {
          passivoNaoCirculante.push(item);
          totalPassivoNaoCirculanteCentavos += saldoPassivoCentavos;
        } else {
          passivoCirculante.push(item);
          totalPassivoCirculanteCentavos += saldoPassivoCentavos;
        }
      } else if (conta.grupo === 'PATRIMONIO_LIQUIDO') {
        const saldoPlCentavos = -r.saldoAtualSigned;
        patrimonioLiquido.push({
          codigo: conta.codigo,
          nome: conta.nome,
          subgrupo: conta.subgrupo,
          saldo: this.paraReais(saldoPlCentavos)
        });
        totalPlCentavos += saldoPlCentavos;
      } else if (conta.grupo === 'RECEITAS' || conta.grupo === 'DESPESAS') {
        // Receitas (-signed) aumentam o resultado; Despesas (+signed) reduzem o resultado
        resultadoExercicioCentavos += -r.saldoAtualSigned;
      }
    }

    const totalAtivoCentavos = totalAtivoCirculanteCentavos + totalAtivoNaoCirculanteCentavos;
    const totalPlComResultadoCentavos = totalPlCentavos + resultadoExercicioCentavos;
    const totalPassivoEPlCentavos =
      totalPassivoCirculanteCentavos +
      totalPassivoNaoCirculanteCentavos +
      totalPlComResultadoCentavos;

    return {
      empresaId,
      dataBase: filtros.dataFim ?? null,
      ativo: {
        circulante: ativoCirculante,
        totalCirculante: this.paraReais(totalAtivoCirculanteCentavos),
        naoCirculante: ativoNaoCirculante,
        totalNaoCirculante: this.paraReais(totalAtivoNaoCirculanteCentavos),
        totalAtivo: this.paraReais(totalAtivoCentavos)
      },
      passivoEPatrimonioLiquido: {
        passivoCirculante,
        totalPassivoCirculante: this.paraReais(totalPassivoCirculanteCentavos),
        passivoNaoCirculante,
        totalPassivoNaoCirculante: this.paraReais(totalPassivoNaoCirculanteCentavos),
        patrimonioLiquido,
        resultadoExercicioApurado: this.paraReais(resultadoExercicioCentavos),
        totalPatrimonioLiquido: this.paraReais(totalPlComResultadoCentavos),
        totalPassivoEPl: this.paraReais(totalPassivoEPlCentavos)
      },
      fechado: totalAtivoCentavos === totalPassivoEPlCentavos
    };
  }

  private async processarMovimentacoes(
    empresaId: number,
    filtros: FiltroRelatorio
  ): Promise<{ contas: ContaContabil[]; resumos: Map<number, ResumoContaCentavos> }> {
    const [contas, partidas] = await Promise.all([
      this.planoContasRepository.listarPorEmpresa(empresaId),
      this.relatorioRepository.listarPartidasEmpresa(empresaId)
    ]);

    const resumos = new Map<number, ResumoContaCentavos>();

    for (const conta of contas) {
      const saldoInicialCentavos = Math.round(conta.saldoInicial * 100);
      const saldoInicialSigned =
        conta.natureza === 'DEVEDORA' ? saldoInicialCentavos : -saldoInicialCentavos;

      resumos.set(conta.id, {
        conta,
        saldoAnteriorSigned: saldoInicialSigned,
        debitosPeriodo: 0,
        creditosPeriodo: 0,
        saldoAtualSigned: saldoInicialSigned,
        partidasPeriodo: []
      });
    }

    for (const partida of partidas) {
      if (filtros.dataFim && partida.data > filtros.dataFim) {
        continue;
      }

      const resumo = resumos.get(partida.contaId);
      if (!resumo) continue;

      const delta = partida.tipo === 'DEBITO' ? partida.valorCentavos : -partida.valorCentavos;

      if (filtros.dataInicio && partida.data < filtros.dataInicio) {
        resumo.saldoAnteriorSigned += delta;
        resumo.saldoAtualSigned += delta;
      } else {
        if (partida.tipo === 'DEBITO') {
          resumo.debitosPeriodo += partida.valorCentavos;
        } else {
          resumo.creditosPeriodo += partida.valorCentavos;
        }
        resumo.saldoAtualSigned += delta;
        resumo.partidasPeriodo.push(partida);
      }
    }

    return { contas, resumos };
  }

  private async validarEntrada(empresaId: number, query: unknown): Promise<FiltroRelatorio> {
    if (Number.isNaN(empresaId) || empresaId <= 0) {
      throw new AppError('ID de empresa inválido.', 400);
    }

    const empresa = await this.empresaRepository.buscarPorId(empresaId);
    if (!empresa) {
      throw new NotFoundError('Empresa não encontrada.');
    }

    const filtros = filtroRelatorioSchema.parse(query ?? {});

    if (filtros.dataInicio && filtros.dataFim && filtros.dataInicio > filtros.dataFim) {
      throw new AppError('dataInicio não pode ser posterior a dataFim.', 422);
    }

    return filtros;
  }

  private definirNaturezaSaldo(saldoSigned: number, naturezaPadrao: NaturezaConta): NaturezaConta {
    if (saldoSigned > 0) return 'DEVEDORA';
    if (saldoSigned < 0) return 'CREDORA';
    return naturezaPadrao;
  }

  private paraReais(centavos: number): number {
    return Math.round(centavos) / 100;
  }
}