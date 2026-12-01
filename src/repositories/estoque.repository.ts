import { supabase } from '../config/supabase.js';
import {
  CriarMovimentacaoPersistir,
  CriarProdutoInput,
  MovimentacaoEstoque,
  ProdutoEstoque,
} from '../models/estoque.model.js';
import { AppError } from '../shared/errors/AppError.js';

export class EstoqueRepository {
  async listarProdutos(empresaId: number): Promise<ProdutoEstoque[]> {
    const { data, error } = await supabase
      .from('produtos_estoque')
      .select('*')
      .eq('empresa_id', empresaId)
      .order('codigo', { ascending: true });

    if (error) throw new AppError(error.message, 500);
    return (data ?? []).map(this.mapProduto);
  }

  async buscarProdutoPorId(empresaId: number, id: number): Promise<ProdutoEstoque | null> {
    const { data, error } = await supabase
      .from('produtos_estoque')
      .select('*')
      .eq('empresa_id', empresaId)
      .eq('id', id)
      .maybeSingle();

    if (error) throw new AppError(error.message, 500);
    return data ? this.mapProduto(data) : null;
  }

  async buscarProdutoPorCodigo(empresaId: number, codigo: string): Promise<ProdutoEstoque | null> {
    const { data, error } = await supabase
      .from('produtos_estoque')
      .select('*')
      .eq('empresa_id', empresaId)
      .eq('codigo', codigo)
      .maybeSingle();

    if (error) throw new AppError(error.message, 500);
    return data ? this.mapProduto(data) : null;
  }

  async criarProduto(dados: CriarProdutoInput): Promise<ProdutoEstoque> {
    const { data, error } = await supabase
      .from('produtos_estoque')
      .insert({
        empresa_id: dados.empresaId,
        codigo: dados.codigo,
        nome: dados.nome,
        unidade: dados.unidade,
        quantidade_atual: dados.quantidadeInicial ?? 0,
        custo_medio: dados.custoInicial ?? 0,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new AppError(`Já existe um produto com o código '${dados.codigo}' nesta empresa.`, 422);
      }
      throw new AppError(error.message, 500);
    }

    return this.mapProduto(data);
  }

  async atualizarSaldoECusto(
    produtoId: number,
    quantidadeAtual: number,
    custoMedio: number,
  ): Promise<ProdutoEstoque> {
    const { data, error } = await supabase
      .from('produtos_estoque')
      .update({
        quantidade_atual: quantidadeAtual,
        custo_medio: custoMedio,
      })
      .eq('id', produtoId)
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 500);
    return this.mapProduto(data);
  }

  async listarMovimentacoes(empresaId: number): Promise<MovimentacaoEstoque[]> {
    const { data, error } = await supabase
      .from('movimentacoes_estoque')
      .select(`
        *,
        produtos_estoque (
          codigo,
          nome
        )
      `)
      .eq('empresa_id', empresaId)
      .order('data', { ascending: false })
      .order('id', { ascending: false });

    if (error) throw new AppError(error.message, 500);
    return (data ?? []).map(this.mapMovimentacao);
  }

  async registrarMovimentacao(dados: CriarMovimentacaoPersistir): Promise<MovimentacaoEstoque> {
    const { data, error } = await supabase
      .from('movimentacoes_estoque')
      .insert({
        empresa_id: dados.empresaId,
        produto_id: dados.produtoId,
        lancamento_id: dados.lancamentoId,
        tipo: dados.tipo,
        data: dados.data,
        quantidade: dados.quantidade,
        custo_unitario: dados.custoUnitario,
        valor_total: dados.valorTotal,
        preco_venda_unitario: dados.precoVendaUnitario ?? null,
        valor_venda_total: dados.valorVendaTotal ?? null,
        documento: dados.documento ?? null,
        observacao: dados.observacao ?? null,
      })
      .select(`
        *,
        produtos_estoque (
          codigo,
          nome
        )
      `)
      .single();

    if (error) throw new AppError(error.message, 500);
    return this.mapMovimentacao(data);
  }

  private mapProduto(row: any): ProdutoEstoque {
    const qtd = Number(row.quantidade_atual);
    const custo = Number(row.custo_medio);

    return {
      id: row.id,
      empresaId: row.empresa_id,
      codigo: row.codigo,
      nome: row.nome,
      unidade: row.unidade,
      quantidadeAtual: qtd,
      custoMedio: custo,
      valorTotalEstoque: Math.round(qtd * custo * 100) / 100,
      criadoEm: row.criado_em,
    };
  }

  private mapMovimentacao(row: any): MovimentacaoEstoque {
    return {
      id: row.id,
      empresaId: row.empresa_id,
      produtoId: row.produto_id,
      produtoCodigo: row.produtos_estoque?.codigo ?? '',
      produtoNome: row.produtos_estoque?.nome ?? '',
      lancamentoId: row.lancamento_id,
      tipo: row.tipo,
      data: row.data,
      quantidade: Number(row.quantidade),
      custoUnitario: Number(row.custo_unitario),
      valorTotal: Number(row.valor_total),
      saldoQuantidadeApos: 0,
      saldoValorTotalApos: 0,
      precoVendaUnitario: row.preco_venda_unitario !== null ? Number(row.preco_venda_unitario) : null,
      valorVendaTotal: row.valor_venda_total !== null ? Number(row.valor_venda_total) : null,
      documento: row.documento,
      observacao: row.observacao,
      criadoEm: row.criado_em,
    };
  }
}