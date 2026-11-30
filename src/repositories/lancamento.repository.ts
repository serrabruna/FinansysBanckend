import { supabase } from '../config/supabase.js';
import {
  CriarLancamentoPersistir,
  FiltroLancamentos,
  LancamentoContabil
} from '../models/lancamento.model.js';
import { AppError } from '../shared/errors/AppError.js';

export class LancamentoRepository {
  async listarPorEmpresa(
    empresaId: number,
    filtros?: FiltroLancamentos
  ): Promise<LancamentoContabil[]> {
    let query = supabase
      .from('lancamentos')
      .select(`
        id,
        empresa_id,
        data,
        historico,
        documento,
        criado_em,
        partidas_lancamento (
          id,
          conta_id,
          tipo,
          valor,
          plano_contas (
            codigo,
            nome
          )
        )
      `)
      .eq('empresa_id', empresaId)
      .order('data', { ascending: false })
      .order('id', { ascending: false });

    if (filtros?.dataInicio) {
      query = query.gte('data', filtros.dataInicio);
    }

    if (filtros?.dataFim) {
      query = query.lte('data', filtros.dataFim);
    }

    const { data, error } = await query;

    if (error) throw new AppError(error.message, 500);
    return (data ?? []).map(this.mapRow);
  }

  async buscarPorId(empresaId: number, id: number): Promise<LancamentoContabil | null> {
    const { data, error } = await supabase
      .from('lancamentos')
      .select(`
        id,
        empresa_id,
        data,
        historico,
        documento,
        criado_em,
        partidas_lancamento (
          id,
          conta_id,
          tipo,
          valor,
          plano_contas (
            codigo,
            nome
          )
        )
      `)
      .eq('empresa_id', empresaId)
      .eq('id', id)
      .maybeSingle();

    if (error) throw new AppError(error.message, 500);
    return data ? this.mapRow(data) : null;
  }

  async registrarAtomico(dados: CriarLancamentoPersistir): Promise<LancamentoContabil> {
    const { data: lancamentoId, error } = await supabase.rpc('registrar_lancamento', {
      p_empresa_id: dados.empresaId,
      p_data: dados.data,
      p_historico: dados.historico,
      p_documento: dados.documento ?? null,
      p_partidas: dados.partidas
    });

    if (error) throw new AppError(error.message, 500);

    const criado = await this.buscarPorId(dados.empresaId, Number(lancamentoId));
    if (!criado) {
      throw new AppError('Falha ao recuperar lançamento recém-registrado.', 500);
    }

    return criado;
  }

  async excluir(empresaId: number, id: number): Promise<void> {
    const { error } = await supabase
      .from('lancamentos')
      .delete()
      .eq('empresa_id', empresaId)
      .eq('id', id);

    if (error) throw new AppError(error.message, 500);
  }

  private mapRow(row: any): LancamentoContabil {
    const partidasRaw = Array.isArray(row.partidas_lancamento) ? row.partidas_lancamento : [];

    return {
      id: row.id,
      empresaId: row.empresa_id,
      data: row.data,
      historico: row.historico,
      documento: row.documento,
      criadoEm: row.criado_em,
      partidas: partidasRaw.map((p: any) => ({
        id: p.id,
        contaId: p.conta_id,
        contaCodigo: p.plano_contas?.codigo ?? '',
        contaNome: p.plano_contas?.nome ?? '',
        tipo: p.tipo,
        valor: Number(p.valor)
      }))
    };
  }
}