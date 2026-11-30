import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from './AppError.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      status: err.statusCode,
      mensagem: err.message,
      timestamp: new Date().toISOString()
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(422).json({
      status: 422,
      mensagem: 'Dados de entrada inválidos.',
      detalhes: err.issues,
      timestamp: new Date().toISOString()
    });
    return;
  }

  // Imprime o stack trace completo no terminal para diagnóstico
  console.error('[ERRO INTERNO 500]:', err);

  res.status(500).json({
    status: 500,
    mensagem: 'Erro interno no servidor.',
    detalhes: err instanceof Error ? err.message : String(err),
    timestamp: new Date().toISOString()
  });
}