import { supabase } from '../config/supabase.js';
import { AtivoImobilizado, CriarAtivoPersistir } from '../models/ativo.model.js';
import { AppError } from '../shared/errors/AppError.js';

export class AtivoRepository {
  async listarPorEmpresa(empresaId: number): Promise<AtivoImobilizado[]> {
    const { data, error } = await supabase
      .from('ativos_imobilizados')
      .select('*')
      .eq('empresa_id', empresaId)
      .order('codigo', { ascending: true });

    if (error) throw new AppError(error.message, 500);
    return (data ?? []).map(this.mapRow);
  }

  async buscarPorId(empresaId: number, id: number): Promise<AtivoImobilizado | null> {
    const { data, error } = await supabase
      .from('ativos_imobilizados')
      .select('*')
      .eq('empresa_id', empresaId)
      .eq('id', id)
      .maybeSingle();

    if (error) throw new AppError(error.message, 500);
    return data ? this.mapRow(data) : null;
  }

  async buscarPorCodigo(empresaId: number, codigo: string): Promise<AtivoImobilizado | null> {
    const { data, error } = await supabase
      .from('ativos_imobilizados')
      .select('*')
      .eq('empresa_id', empresaId)
      .eq('codigo', codigo)
      .maybeSingle();

    if (error) throw new AppError(error.message, 500);
    return data ? this.mapRow(data) : null;
  }

  async criar(dados: CriarAtivoPersistir): Promise<AtivoImobilizado> {
    const { data, error } = await supabase
      .from('ativos_imobilizados')
      .insert({
        empresa_id: dados.empresaId,
        codigo: dados.codigo,
        nome: dados.nome,
        descricao: dados.descricao ?? null,
        data_aquisicao: dados.dataAquisicao,
        valor_aquisicao: dados.valorAquisicao,
        valor_residual: dados.valorResidual,
        vida_util_meses: dados.vidaUtilMeses,
        depreciacao_acumulada: 0,
        status: 'ATIVO',
        conta_imobilizado_id: dados.contaImobilizadoId,
        conta_depreciacao_acumulada_id: dados.contaDepreciacaoAcumuladaId,
        conta_despesa_depreciacao_id: dados.contaDespesaDepreciacaoId,
        lancamento_aquisicao_id: dados.lancamentoAquisicaoId ?? null
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new AppError(`Já existe um ativo com o código '${dados.codigo}' nesta empresa.`, 422);
      }
      throw new AppError(error.message, 500);
    }

    return this.mapRow(data);
  }

  async atualizarDepreciacaoAcumulada(
    id: number,
    novaDepreciacaoAcumulada: number
  ): Promise<AtivoImobilizado> {
    const { data, error } = await supabase
      .from('ativos_imobilizados')
      .update({
        depreciacao_acumulada: novaDepreciacaoAcumulada
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 500);
    return this.mapRow(data);
  }

  async registrarBaixa(
    id: number,
    dataBaixa: string,
    lancamentoBaixaId: number
  ): Promise<AtivoImobilizado> {
    const { data, error } = await supabase
      .from('ativos_imobilizados')
      .update({
        status: 'BAIXADO',
        data_baixa: dataBaixa,
        lancamento_baixa_id: lancamentoBaixaId
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 500);
    return this.mapRow(data);
  }

  private mapRow(row: any): AtivoImobilizado {
    const valorAquisicao = Number(row.valor_aquisicao);
    const valorResidual = Number(row.valor_residual);
    const vidaUtilMeses = Number(row.vida_util_meses);
    const depreciacaoAcumulada = Number(row.depreciacao_acumulada);
    const valorDepreciavel = Math.round((valorAquisicao - valorResidual) * 100) / 100;
    const quotaMensalEstimada =
      vidaUtilMeses > 0 ? Math.round((valorDepreciavel / vidaUtilMeses) * 100) / 100 : 0;
    const valorContabilLiquido =
      Math.round((valorAquisicao - depreciacaoAcumulada) * 100) / 100;

    return {
      id: row.id,
      empresaId: row.empresa_id,
      codigo: row.codigo,
      nome: row.nome,
      descricao: row.descricao,
      dataAquisicao: row.data_aquisicao,
      valorAquisicao,
      valorResidual,
      valorDepreciavel,
      vidaUtilMeses,
      quotaMensalEstimada,
      depreciacaoAcumulada,
      valorContabilLiquido,
      status: row.status,
      dataBaixa: row.data_baixa,
      contaImobilizadoId: row.conta_imobilizado_id,
      contaDepreciacaoAcumuladaId: row.conta_depreciacao_acumulada_id,
      contaDespesaDepreciacaoId: row.conta_despesa_depreciacao_id,
      lancamentoAquisicaoId: row.lancamento_aquisicao_id,
      lancamentoBaixaId: row.lancamento_baixa_id,
      criadoEm: row.criado_em
    };
  }
}