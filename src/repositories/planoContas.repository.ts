import { supabase } from '../config/supabase.js';
import {
  AtualizarContaContabilInput,
  ContaContabil,
  CriarContaContabilInput
} from '../models/planoContas.model.js';
import { AppError } from '../shared/errors/AppError.js';

export class PlanoContasRepository {
  async listarPorEmpresa(empresaId: number): Promise<ContaContabil[]> {
    const { data, error } = await supabase
      .from('plano_contas')
      .select('*')
      .eq('empresa_id', empresaId)
      .order('codigo', { ascending: true });

    if (error) throw new AppError(error.message, 500);
    return (data ?? []).map(this.mapRow);
  }

  async buscarPorEmpresaECodigo(empresaId: number, codigo: string): Promise<ContaContabil | null> {
    const { data, error } = await supabase
      .from('plano_contas')
      .select('*')
      .eq('empresa_id', empresaId)
      .eq('codigo', codigo)
      .maybeSingle();

    if (error) throw new AppError(error.message, 500);
    return data ? this.mapRow(data) : null;
  }

  async listarCodigosExistentes(empresaId: number, codigos: string[]): Promise<string[]> {
    if (codigos.length === 0) return [];

    const { data, error } = await supabase
      .from('plano_contas')
      .select('codigo')
      .eq('empresa_id', empresaId)
      .in('codigo', codigos);

    if (error) throw new AppError(error.message, 500);
    return (data ?? []).map((row) => row.codigo);
  }

  async empresaPossuiContas(empresaId: number): Promise<boolean> {
    const { count, error } = await supabase
      .from('plano_contas')
      .select('id', { count: 'exact', head: true })
      .eq('empresa_id', empresaId);

    if (error) throw new AppError(error.message, 500);
    return (count ?? 0) > 0;
  }

  async criar(dados: CriarContaContabilInput): Promise<ContaContabil> {
    const { data, error } = await supabase
      .from('plano_contas')
      .insert({
        empresa_id: dados.empresaId,
        codigo: dados.codigo,
        nome: dados.nome,
        grupo: dados.grupo,
        subgrupo: dados.subgrupo ?? null,
        tipo: dados.tipo,
        natureza: dados.natureza,
        saldo_inicial: dados.saldoInicial ?? 0
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new AppError(`Já existe uma conta com o código '${dados.codigo}' nesta empresa.`, 422);
      }
      throw new AppError(error.message, 500);
    }

    return this.mapRow(data);
  }

  async criarEmLote(lista: CriarContaContabilInput[]): Promise<ContaContabil[]> {
    const rows = lista.map((dados) => ({
      empresa_id: dados.empresaId,
      codigo: dados.codigo,
      nome: dados.nome,
      grupo: dados.grupo,
      subgrupo: dados.subgrupo ?? null,
      tipo: dados.tipo,
      natureza: dados.natureza,
      saldo_inicial: dados.saldoInicial ?? 0
    }));

    const { data, error } = await supabase
      .from('plano_contas')
      .insert(rows)
      .select('*');

    if (error) {
      if (error.code === '23505') {
        throw new AppError('Um ou mais códigos já existem nesta empresa.', 422);
      }
      throw new AppError(error.message, 500);
    }

    return (data ?? []).map(this.mapRow);
  }

  async atualizar(id: number, dados: AtualizarContaContabilInput): Promise<ContaContabil> {
    const { data, error } = await supabase
      .from('plano_contas')
      .update({
        codigo: dados.codigo,
        nome: dados.nome,
        grupo: dados.grupo,
        subgrupo: dados.subgrupo ?? null,
        tipo: dados.tipo,
        natureza: dados.natureza,
        saldo_inicial: dados.saldoInicial
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new AppError(`Já existe outra conta com o código '${dados.codigo}' nesta empresa.`, 422);
      }
      throw new AppError(error.message, 500);
    }

    return this.mapRow(data);
  }

  async possuiLancamentosVinculados(contaId: number): Promise<boolean> {
    const { count, error } = await supabase
      .from('partidas_lancamento')
      .select('id', { count: 'exact', head: true })
      .eq('conta_id', contaId);

    // Se a tabela ainda não existir no banco, não bloqueia
    if (error) {
      if (error.code === '42P01') return false;
      throw new AppError(error.message, 500);
    }

    return (count ?? 0) > 0;
  }

  async excluir(id: number): Promise<void> {
    const { error } = await supabase
      .from('plano_contas')
      .delete()
      .eq('id', id);

    if (error) throw new AppError(error.message, 500);
  }

  private mapRow(row: any): ContaContabil {
    return {
      id: row.id,
      empresaId: row.empresa_id,
      codigo: row.codigo,
      nome: row.nome,
      grupo: row.grupo,
      subgrupo: row.subgrupo,
      tipo: row.tipo,
      natureza: row.natureza,
      saldoInicial: Number(row.saldo_inicial)
    };
  }
}