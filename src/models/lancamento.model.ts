export type TipoPartida = 'DEBITO' | 'CREDITO';

export interface PartidaLancamento {
  id: number;
  contaId: number;
  contaCodigo: string;
  contaNome: string;
  tipo: TipoPartida;
  valor: number;
}

export interface LancamentoContabil {
  id: number;
  empresaId: number;
  data: string;
  historico: string;
  documento: string | null;
  criadoEm: string;
  partidas: PartidaLancamento[];
}

export interface PartidaPersistir {
  contaId: number;
  tipo: TipoPartida;
  valor: number;
}

export interface CriarLancamentoPersistir {
  empresaId: number;
  data: string;
  historico: string;
  documento?: string | null;
  partidas: PartidaPersistir[];
}

export interface FiltroLancamentos {
  dataInicio?: string;
  dataFim?: string;
}