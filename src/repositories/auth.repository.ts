import { createClient } from '@supabase/supabase-js';
import { supabase } from '../config/supabase.js';
import { AppError, UnauthorizedError } from '../shared/errors/AppError.js';
import { AuthResponse, LoginInput, RegistroInput, UsuarioPerfil } from '../models/auth.model.js';

export class AuthRepository {
  async criarUsuario({ nome, email, senha }: RegistroInput): Promise<void> {
    const { error } = await supabase.auth.admin.createUser({
      email,
      password: senha,
      email_confirm: true,
      user_metadata: { nome }
    });

    if (error) {
      if (error.message.toLowerCase().includes('already') || error.status === 422) {
        throw new AppError('Já existe um usuário cadastrado com este e-mail.', 422);
      }
      throw new AppError(error.message, 400);
    }
  }

  async autenticar({ email, senha }: LoginInput): Promise<AuthResponse> {
    const authClient = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    const { data, error } = await authClient.auth.signInWithPassword({
      email,
      password: senha
    });

    if (error || !data.session || !data.user) {
      throw new UnauthorizedError('E-mail ou senha inválidos.');
    }

    return {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresIn: data.session.expires_in,
      usuario: {
        id: data.user.id,
        email: data.user.email ?? email,
        nome: data.user.user_metadata?.nome ?? null
      }
    };
  }

  async buscarUsuarioPorToken(token: string): Promise<UsuarioPerfil> {
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      throw new UnauthorizedError('Token inválido ou expirado.');
    }

    return {
      id: data.user.id,
      email: data.user.email ?? '',
      nome: data.user.user_metadata?.nome ?? null
    };
  }
}