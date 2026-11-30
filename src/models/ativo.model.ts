export type StatusAtivo = 'ATIVO' | 'BAIXADO';

export interface AtivoImobilizado {
  id: number;
  empresaId: number;
  codigo: string;
  nome: string;
  descricao: string | null;
  dataAquisicao: string;
  valorAquisicao: number;
  valorResidual: number;
  valorDepreciavel: number;
  vidaUtilMeses: number;
  quotaMensalEstimada: number;
  depreciacaoAcumulada: number;
  valorContabilLiquido: number;
  status: StatusAtivo;
  dataBaixa: string | null;
  contaImobilizadoId: number;
  contaDepreciacaoAcumuladaId: number;
  contaDespesaDepreciacaoId: number;
  lancamentoAquisicaoId: number | null;
  lancamentoBaixaId: number | null;
  criadoEm: string;
}

export interface CriarAtivoPersistir {
  empresaId: number;
  codigo: string;
  nome: string;
  descricao?: string | null;
  dataAquisicao: string;
  valorAquisicao: number;
  valorResidual: number;
  vidaUtilMeses: number;
  contaImobilizadoId: number;
  contaDepreciacaoAcumuladaId: number;
  contaDespesaDepreciacaoId: number;
  lancamentoAquisicaoId?: number | null;
}

export interface ItemDepreciado {
  ativoId: number;
  codigo: string;
  nome: string;
  quotaDepreciada: number;
  depreciacaoAcumuladaAnterior: number;
  depreciacaoAcumuladaAtual: number;
  saldoDepreciavelRestante: number;
}

export interface ResultadoDepreciacao {
  empresaId: number;
  data: string;
  competencia: string | null;
  quantidadeAtivosDepreciados: number;
  valorTotalDepreciado: number;
  lancamentoId: number;
  itens: ItemDepreciado[];
}