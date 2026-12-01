export type TipoMovimentacaoEstoque = 'ENTRADA' | 'SAIDA';

export interface ProdutoEstoque {
  id: number;
  empresaId: number;
  codigo: string;
  nome: string;
  unidade: string;
  quantidadeAtual: number;
  custoMedio: number;
  valorTotalEstoque: number;
  criadoEm: string;
}

export interface MovimentacaoEstoque {
  id: number;
  empresaId: number;
  produtoId: number;
  produtoCodigo: string;
  produtoNome: string;
  lancamentoId: number;
  tipo: TipoMovimentacaoEstoque;
  data: string;
  quantidade: number;
  custoUnitario: number;
  valorTotal: number;
  saldoQuantidadeApos: number;
  saldoValorTotalApos: number;
  precoVendaUnitario: number | null;
  valorVendaTotal: number | null;
  documento: string | null;
  observacao: string | null;
  criadoEm: string;
}

export interface CriarProdutoInput {
  empresaId: number;
  codigo: string;
  nome: string;
  unidade: string;
  quantidadeInicial?: number;
  custoInicial?: number;
}

export interface CriarMovimentacaoPersistir {
  empresaId: number;
  produtoId: number;
  lancamentoId: number;
  tipo: TipoMovimentacaoEstoque;
  data: string;
  quantidade: number;
  custoUnitario: number;
  valorTotal: number;
  precoVendaUnitario?: number | null;
  valorVendaTotal?: number | null;
  documento?: string | null;
  observacao?: string | null;
}