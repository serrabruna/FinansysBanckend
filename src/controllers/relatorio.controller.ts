import { NextFunction, Request, Response } from 'express';
import { RelatorioService } from '../services/relatorio.service.js';

type RelatorioParams = {
  empresaId: string;
};

export class RelatorioController {
  private readonly service: RelatorioService;

  constructor(service = new RelatorioService()) {
    this.service = service;
  }

  livroRazao = async (req: Request<RelatorioParams>, res: Response, next: NextFunction) => {
    try {
      const razao = await this.service.gerarLivroRazao(Number(req.params.empresaId), req.query);
      res.json(razao);
    } catch (err) {
      next(err);
    }
  };

  balancete = async (req: Request<RelatorioParams>, res: Response, next: NextFunction) => {
    try {
      const balancete = await this.service.gerarBalancete(Number(req.params.empresaId), req.query);
      res.json(balancete);
    } catch (err) {
      next(err);
    }
  };

  dre = async (req: Request<RelatorioParams>, res: Response, next: NextFunction) => {
    try {
      const dre = await this.service.gerarDre(Number(req.params.empresaId), req.query);
      res.json(dre);
    } catch (err) {
      next(err);
    }
  };

  balancoPatrimonial = async (req: Request<RelatorioParams>, res: Response, next: NextFunction) => {
    try {
      const balanco = await this.service.gerarBalancoPatrimonial(
        Number(req.params.empresaId),
        req.query
      );
      res.json(balanco);
    } catch (err) {
      next(err);
    }
  };
}