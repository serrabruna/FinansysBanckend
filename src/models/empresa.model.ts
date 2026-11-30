export interface Empresa {
  id: number;
  razaoSocial: string;
  nomeFantasia: string | null;
  cnpj: string;
  usuarioId?: string | null;
  criadoEm: string;
}

export interface CriarEmpresaInput {
  razaoSocial: string;
  nomeFantasia?: string | null;
  cnpj: string;
  usuarioId?: string | null;
}

export interface AtualizarEmpresaInput {
  razaoSocial: string;
  nomeFantasia?: string | null;
  cnpj: string;
}