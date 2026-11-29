import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from './AppError.js';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: err.statusCode,
      mensagem: err.message,
      detalhes: err.detalhes ?? null,
      timestamp: new Date().toISOString()
    });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      status: 400,
      mensagem: 'Dados de entrada inválidos.',
      detalhes: err.flatten().fieldErrors,
      timestamp: new Date().toISOString()
    });
  }

  console.error(err);
  return res.status(500).json({
    status: 500,
    mensagem: 'Erro interno no servidor.',
    timestamp: new Date().toISOString()
  });
}