import { NextFunction, Request, Response } from 'express';
import { EmpresaService } from '../services/empresa.service.js';
import { UnauthorizedError } from '../shared/errors/AppError.js';

export class EmpresaController {
  private readonly service: EmpresaService;

  constructor(service = new EmpresaService()) {
    this.service = service;
  }

  listar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.usuario?.id) throw new UnauthorizedError('Usuário não autenticado.');
      const empresas = await this.service.listar(req.usuario.id);
      res.json(empresas);
    } catch (err) {
      next(err);
    }
  };

  buscarPorId = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.usuario?.id) throw new UnauthorizedError('Usuário não autenticado.');
      const empresa = await this.service.buscarPorId(Number(req.params.id), req.usuario.id);
      res.json(empresa);
    } catch (err) {
      next(err);
    }
  };

  criar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.usuario?.id) throw new UnauthorizedError('Usuário não autenticado.');
      const criada = await this.service.criar(req.body, req.usuario.id);
      res.status(201).json(criada);
    } catch (err) {
      next(err);
    }
  };

  atualizar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.usuario?.id) throw new UnauthorizedError('Usuário não autenticado.');
      const atualizada = await this.service.atualizar(Number(req.params.id), req.body, req.usuario.id);
      res.json(atualizada);
    } catch (err) {
      next(err);
    }
  };

  excluir = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.usuario?.id) throw new UnauthorizedError('Usuário não autenticado.');
      await this.service.excluir(Number(req.params.id), req.usuario.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}