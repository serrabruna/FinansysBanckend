import { NextFunction, Request, Response } from 'express';
import { AuthService } from '../services/auth.service.js';

export class AuthController {
  private readonly service: AuthService;

  constructor(service = new AuthService()) {
    this.service = service;
  }

  registrar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const resultado = await this.service.registrar(req.body);
      res.status(201).json(resultado);
    } catch (err) {
      next(err);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const resultado = await this.service.login(req.body);
      res.json(resultado);
    } catch (err) {
      next(err);
    }
  };

  me = (req: Request, res: Response) => {
    res.json({ usuario: req.usuario });
  };
}