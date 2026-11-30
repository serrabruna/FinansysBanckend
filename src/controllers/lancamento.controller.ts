import { NextFunction, Request, Response } from 'express';
import { LancamentoService } from '../services/lancamento.service.js';

type LancamentoParams = {
  empresaId: string;
  id: string;
};

export class LancamentoController {
  private readonly service: LancamentoService;

  constructor(service = new LancamentoService()) {
    this.service = service;
  }

  listar = async (req: Request<LancamentoParams>, res: Response, next: NextFunction) => {
    try {
      const lancamentos = await this.service.listar(Number(req.params.empresaId), req.query);
      res.json(lancamentos);
    } catch (err) {
      next(err);
    }
  };

  criar = async (req: Request<LancamentoParams>, res: Response, next: NextFunction) => {
    try {
      const criado = await this.service.criar(Number(req.params.empresaId), req.body);
      res.status(201).json(criado);
    } catch (err) {
      next(err);
    }
  };

  excluir = async (req: Request<LancamentoParams>, res: Response, next: NextFunction) => {
    try {
      await this.service.excluir(Number(req.params.empresaId), Number(req.params.id));
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}