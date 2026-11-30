import { NextFunction, Request, Response } from 'express';
import { EmpresaService } from '../services/empresa.service.js';

export class EmpresaController {
  private readonly service: EmpresaService;

  constructor(service = new EmpresaService()) {
    this.service = service;
  }

  listar = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const empresas = await this.service.listar();
      res.json(empresas);
    } catch (err) {
      next(err);
    }
  };

  buscarPorId = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const empresa = await this.service.buscarPorId(Number(req.params.id));
      res.json(empresa);
    } catch (err) {
      next(err);
    }
  };

  criar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const criada = await this.service.criar(req.body, req.usuario?.id);
      res.status(201).json(criada);
    } catch (err) {
      next(err);
    }
  };

  atualizar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const atualizada = await this.service.atualizar(Number(req.params.id), req.body);
      res.json(atualizada);
    } catch (err) {
      next(err);
    }
  };

  excluir = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.service.excluir(Number(req.params.id));
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}