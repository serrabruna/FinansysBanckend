import { NextFunction, Request, Response } from 'express';
import { AuthService } from '../../services/auth.service.js';
import { UnauthorizedError } from '../errors/AppError.js';

const authService = new AuthService();

export async function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Token de autenticação não informado.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedError('Token de autenticação inválido.');
    }

    const usuario = await authService.validarToken(token);
    req.usuario = {
      id: usuario.id,
      email: usuario.email,
      nome: usuario.nome ?? undefined
    };

    next();
  } catch (err) {
    next(err);
  }
}