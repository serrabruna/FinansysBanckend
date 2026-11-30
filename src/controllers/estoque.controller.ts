import { NextFunction, Request, Response } from 'express';
import { EstoqueService } from '../services/estoque.service.js';

type EstoqueParams = {
  empresaId: string;
};

export class EstoqueController {
  private readonly service: EstoqueService;

  constructor(service = new EstoqueService()) {
    this.service = service;
  }

  listarProdutos = async (req: Request<EstoqueParams>, res: Response, next: NextFunction) => {
    try {
      const produtos = await this.service.listarProdutos(Number(req.params.empresaId));
      res.json(produtos);
    } catch (err) {
      next(err);
    }
  };

  criarProduto = async (req: Request<EstoqueParams>, res: Response, next: NextFunction) => {
    try {
      const produto = await this.service.criarProduto(Number(req.params.empresaId), req.body);
      res.status(201).json(produto);
    } catch (err) {
      next(err);
    }
  };

  listarMovimentacoes = async (req: Request<EstoqueParams>, res: Response, next: NextFunction) => {
    try {
      const movimentacoes = await this.service.listarMovimentacoes(Number(req.params.empresaId));
      res.json(movimentacoes);
    } catch (err) {
      next(err);
    }
  };

  registrarEntrada = async (req: Request<EstoqueParams>, res: Response, next: NextFunction) => {
    try {
      const movimentacao = await this.service.registrarEntrada(
        Number(req.params.empresaId),
        req.body
      );
      res.status(201).json(movimentacao);
    } catch (err) {
      next(err);
    }
  };

  registrarSaida = async (req: Request<EstoqueParams>, res: Response, next: NextFunction) => {
    try {
      const movimentacao = await this.service.registrarSaida(
        Number(req.params.empresaId),
        req.body
      );
      res.status(201).json(movimentacao);
    } catch (err) {
      next(err);
    }
  };
}