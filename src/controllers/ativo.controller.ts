import { NextFunction, Request, Response } from 'express';
import { AtivoService } from '../services/ativo.service.js';

type AtivoParams = {
  empresaId: string;
  id: string;
};

export class AtivoController {
  private readonly service: AtivoService;

  constructor(service = new AtivoService()) {
    this.service = service;
  }

  listar = async (req: Request<AtivoParams>, res: Response, next: NextFunction) => {
    try {
      const ativos = await this.service.listar(Number(req.params.empresaId));
      res.json(ativos);
    } catch (err) {
      next(err);
    }
  };

  criar = async (req: Request<AtivoParams>, res: Response, next: NextFunction) => {
    try {
      const ativo = await this.service.criar(Number(req.params.empresaId), req.body);
      res.status(201).json(ativo);
    } catch (err) {
      next(err);
    }
  };

  depreciar = async (req: Request<AtivoParams>, res: Response, next: NextFunction) => {
    try {
      const resultado = await this.service.depreciar(Number(req.params.empresaId), req.body);
      res.status(201).json(resultado);
    } catch (err) {
      next(err);
    }
  };

  baixar = async (req: Request<AtivoParams>, res: Response, next: NextFunction) => {
    try {
      const ativo = await this.service.baixar(
        Number(req.params.empresaId),
        Number(req.params.id),
        req.body
      );
      res.json(ativo);
    } catch (err) {
      next(err);
    }
  };
}