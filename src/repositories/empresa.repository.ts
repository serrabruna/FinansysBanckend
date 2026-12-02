import { supabase } from '../config/supabase.js';
import { AtualizarEmpresaInput, CriarEmpresaInput, Empresa } from '../models/empresa.model.js';
import { AppError } from '../shared/errors/AppError.js';

export class EmpresaRepository {
  async listar(usuarioId?: string): Promise<Empresa[]> {
    let query = supabase
      .from('empresas')
      .select('*')
      .order('razao_social', { ascending: true });

    if (usuarioId) {
      query = query.eq('usuario_id', usuarioId);
    }

    const { data, error } = await query;

    if (error) throw new AppError(error.message, 500);
    return (data ?? []).map(this.mapRow);
  }

  async buscarPorId(id: number, usuarioId?: string): Promise<Empresa | null> {
    let query = supabase
      .from('empresas')
      .select('*')
      .eq('id', id);

    if (usuarioId) {
      query = query.eq('usuario_id', usuarioId);
    }

    const { data, error } = await query.maybeSingle();

    if (error) throw new AppError(error.message, 500);
    return data ? this.mapRow(data) : null;
  }

  async buscarPorCnpj(cnpj: string): Promise<Empresa | null> {
    const { data, error } = await supabase
      .from('empresas')
      .select('*')
      .eq('cnpj', cnpj)
      .maybeSingle();

    if (error) throw new AppError(error.message, 500);
    return data ? this.mapRow(data) : null;
  }

  async criar(dados: CriarEmpresaInput): Promise<Empresa> {
    const { data, error } = await supabase
      .from('empresas')
      .insert({
        razao_social: dados.razaoSocial,
        nome_fantasia: dados.nomeFantasia ?? null,
        cnpj: dados.cnpj,
        usuario_id: dados.usuarioId ?? null
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new AppError('Já existe uma empresa cadastrada com este CNPJ.', 422);
      }
      throw new AppError(error.message, 500);
    }

    return this.mapRow(data);
  }

  async atualizar(id: number, dados: AtualizarEmpresaInput): Promise<Empresa> {
    const { data, error } = await supabase
      .from('empresas')
      .update({
        razao_social: dados.razaoSocial,
        nome_fantasia: dados.nomeFantasia ?? null,
        cnpj: dados.cnpj
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new AppError('Já existe outra empresa cadastrada com este CNPJ.', 422);
      }
      throw new AppError(error.message, 500);
    }

    return this.mapRow(data);
  }

  async excluir(id: number): Promise<void> {
    const { error } = await supabase
      .from('empresas')
      .delete()
      .eq('id', id);

    if (error) throw new AppError(error.message, 500);
  }

  private mapRow(row: any): Empresa {
    return {
      id: row.id,
      razaoSocial: row.razao_social,
      nomeFantasia: row.nome_fantasia,
      cnpj: row.cnpj,
      usuarioId: row.usuario_id ?? null,
      criadoEm: row.criado_em
    };
  }
}