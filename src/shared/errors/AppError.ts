export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number = 422,
    public readonly detalhes?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Não autorizado. Token ausente ou inválido.') {
    super(message, 401);
    this.name = 'UnauthorizedError';
  }
}