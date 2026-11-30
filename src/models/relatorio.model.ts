import { GrupoConta, NaturezaConta, TipoConta } from './planoContas.model.js';

export interface FiltroRelatorio {
  dataInicio?: string;
  dataFim?: string;
  contaCodigo?: string;
}

// 1. LIVRO RAZÃO
export interface MovimentoRazao {
  lancamentoId: number;
  data: string;
  historico: string;
  documento: string | null;
  debito: number;
  credito: number;
  saldoProgressivo: number;
  naturezaSaldo: NaturezaConta;
}

export interface ContaLivroRazao {
  contaId: number;
  codigo: string;
  nome: string;
  grupo: GrupoConta;
  subgrupo: string | null;
  natureza: NaturezaConta;
  saldoAnterior: number;
  totalDebitos: number;
  totalCreditos: number;
  saldoFinal: number;
  naturezaSaldoFinal: NaturezaConta;
  movimentos: MovimentoRazao[];
}

// 2. BALANCETE DE VERIFICAÇÃO
export interface LinhaBalancete {
  contaId: number;
  codigo: string;
  nome: string;
  grupo: GrupoConta;
  subgrupo: string | null;
  tipo: TipoConta;
  natureza: NaturezaConta;
  saldoAnteriorDevedor: number;
  saldoAnteriorCredor: number;
  movimentoDebito: number;
  movimentoCredito: number;
  saldoAtualDevedor: number;
  saldoAtualCredor: number;
}

export interface RelatorioBalancete {
  empresaId: number;
  periodo: { dataInicio: string | null; dataFim: string | null };
  contas: LinhaBalancete[];
  totais: {
    saldoAnteriorDevedor: number;
    saldoAnteriorCredor: number;
    movimentoDebito: number;
    movimentoCredito: number;
    saldoAtualDevedor: number;
    saldoAtualCredor: number;
    equilibrado: boolean;
  };
}

// 3. DRE
export interface ItemDre {
  codigo: string;
  nome: string;
  subgrupo: string | null;
  valor: number;
}

export interface RelatorioDre {
  empresaId: number;
  periodo: { dataInicio: string | null; dataFim: string | null };
  receitas: ItemDre[];
  totalReceitas: number;
  custos: ItemDre[];
  totalCustos: number;
  lucroBruto: number;
  despesasOperacionais: ItemDre[];
  totalDespesasOperacionais: number;
  resultadoLiquido: number;
  situacao: 'LUCRO' | 'PREJUIZO' | 'EQUILIBRIO';
}

// 4. BALANÇO PATRIMONIAL
export interface ContaBalanco {
  codigo: string;
  nome: string;
  subgrupo: string | null;
  saldo: number;
}

export interface RelatorioBalancoPatrimonial {
  empresaId: number;
  dataBase: string | null;
  ativo: {
    circulante: ContaBalanco[];
    totalCirculante: number;
    naoCirculante: ContaBalanco[];
    totalNaoCirculante: number;
    totalAtivo: number;
  };
  passivoEPatrimonioLiquido: {
    passivoCirculante: ContaBalanco[];
    totalPassivoCirculante: number;
    passivoNaoCirculante: ContaBalanco[];
    totalPassivoNaoCirculante: number;
    patrimonioLiquido: ContaBalanco[];
    resultadoExercicioApurado: number;
    totalPatrimonioLiquido: number;
    totalPassivoEPl: number;
  };
  fechado: boolean;
}