export type GrupoConta = 'ATIVO' | 'PASSIVO' | 'PATRIMONIO_LIQUIDO' | 'RECEITAS' | 'DESPESAS';
export type TipoConta = 'SINTETICA' | 'ANALITICA';
export type NaturezaConta = 'DEVEDORA' | 'CREDORA';

export interface ContaContabil {
  id: number;
  empresaId: number;
  codigo: string;
  nome: string;
  grupo: GrupoConta;
  subgrupo: string | null;
  tipo: TipoConta;
  natureza: NaturezaConta;
  saldoInicial: number;
}

export interface CriarContaContabilInput {
  empresaId: number;
  codigo: string;
  nome: string;
  grupo: GrupoConta;
  subgrupo?: string | null;
  tipo: TipoConta;
  natureza: NaturezaConta;
  saldoInicial?: number;
}

export interface AtualizarContaContabilInput {
  codigo: string;
  nome: string;
  grupo: GrupoConta;
  subgrupo?: string | null;
  tipo: TipoConta;
  natureza: NaturezaConta;
  saldoInicial: number;
}