import { supabase } from '../config/supabase.js';
import { TipoPartida } from '../models/lancamento.model.js';
import { AppError } from '../shared/errors/AppError.js';

export interface PartidaHistorica {
  id: number;
  lancamentoId: number;
  data: string;
  historico: string;
  documento: string | null;
  contaId: number;
  tipo: TipoPartida;
  valorCentavos: number;
}

export class RelatorioRepository {
  async listarPartidasEmpresa(empresaId: number): Promise<PartidaHistorica[]> {
    const { data, error } = await supabase
      .from('lancamentos')
      .select(`
        id,
        data,
        historico,
        documento,
        partidas_lancamento (
          id,
          conta_id,
          tipo,
          valor
        )
      `)
      .eq('empresa_id', empresaId)
      .order('data', { ascending: true })
      .order('id', { ascending: true });

    if (error) throw new AppError(error.message, 500);

    const partidas: PartidaHistorica[] = [];

    for (const lancamento of data ?? []) {
      const lista = Array.isArray(lancamento.partidas_lancamento)
        ? [...lancamento.partidas_lancamento].sort((a: any, b: any) => a.id - b.id)
        : [];

      for (const p of lista) {
        partidas.push({
          id: p.id,
          lancamentoId: lancamento.id,
          data: lancamento.data,
          historico: lancamento.historico,
          documento: lancamento.documento,
          contaId: p.conta_id,
          tipo: p.tipo,
          valorCentavos: Math.round(Number(p.valor) * 100)
        });
      }
    }

    return partidas;
  }
}