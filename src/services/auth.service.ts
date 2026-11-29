import { z } from 'zod';
import { AuthResponse, UsuarioPerfil } from '../models/auth.model.js';
import { AuthRepository } from '../repositories/auth.repository.js';

const registroSchema = z.object({
  nome: z.string().trim().min(2, 'O nome deve ter pelo menos 2 caracteres.'),
  email: z.string().trim().email('E-mail inválido.'),
  senha: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres.')
});

const loginSchema = z.object({
  email: z.string().trim().email('E-mail inválido.'),
  senha: z.string().min(1, 'A senha é obrigatória.')
});

export class AuthService {
  private readonly repository: AuthRepository;

  constructor(repository = new AuthRepository()) {
    this.repository = repository;
  }

  async registrar(input: unknown): Promise<AuthResponse> {
    const dados = registroSchema.parse(input);
    await this.repository.criarUsuario(dados);
    return this.repository.autenticar({ email: dados.email, senha: dados.senha });
  }

  async login(input: unknown): Promise<AuthResponse> {
    const dados = loginSchema.parse(input);
    return this.repository.autenticar(dados);
  }

  async validarToken(token: string): Promise<UsuarioPerfil> {
    return this.repository.buscarUsuarioPorToken(token);
  }
}