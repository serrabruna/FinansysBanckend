import { NextFunction, Request, Response } from 'express';
import { PlanoContasService } from '../services/planoContas.service.js';

type PlanoContasParams = {
  empresaId: string;
  codigo: string;
};

export class PlanoContasController {
  private readonly service: PlanoContasService;

  constructor(service = new PlanoContasService()) {
    this.service = service;
  }

  listar = async (req: Request<PlanoContasParams>, res: Response, next: NextFunction) => {
    try {
      const contas = await this.service.listar(Number(req.params.empresaId));
      res.json(contas);
    } catch (err) {
      next(err);
    }
  };

  criar = async (req: Request<PlanoContasParams>, res: Response, next: NextFunction) => {
    try {
      const criada = await this.service.criar(Number(req.params.empresaId), req.body);
      res.status(201).json(criada);
    } catch (err) {
      next(err);
    }
  };

  atualizar = async (req: Request<PlanoContasParams>, res: Response, next: NextFunction) => {
    try {
      const atualizada = await this.service.atualizar(
        Number(req.params.empresaId),
        req.params.codigo,
        req.body
      );
      res.json(atualizada);
    } catch (err) {
      next(err);
    }
  };

  excluir = async (req: Request<PlanoContasParams>, res: Response, next: NextFunction) => {
    try {
      await this.service.excluir(Number(req.params.empresaId), req.params.codigo);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  carregarPadrao = async (req: Request<PlanoContasParams>, res: Response, next: NextFunction) => {
    try {
      const contas = await this.service.carregarPlanoPadrao(Number(req.params.empresaId));
      res.status(201).json(contas);
    } catch (err) {
      next(err);
    }
  };

  importar = async (req: Request<PlanoContasParams>, res: Response, next: NextFunction) => {
    try {
      const contas = await this.service.importar(Number(req.params.empresaId), req.body);
      res.status(201).json(contas);
    } catch (err) {
      next(err);
    }
  };
}