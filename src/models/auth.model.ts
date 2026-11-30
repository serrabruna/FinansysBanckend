export interface UsuarioPerfil {
  id: string;
  email: string;
  nome: string | null;
}

export interface RegistroInput {
  nome: string;
  email: string;
  senha: string;
}

export interface LoginInput {
  email: string;
  senha: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  usuario: UsuarioPerfil;
}