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