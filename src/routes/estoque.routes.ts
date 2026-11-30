import { Router } from 'express';
import { EstoqueController } from '../controllers/estoque.controller.js';

const router = Router({ mergeParams: true });
const controller = new EstoqueController();

router.get('/produtos', controller.listarProdutos);
router.post('/produtos', controller.criarProduto);
router.get('/movimentacoes', controller.listarMovimentacoes);
router.post('/entradas', controller.registrarEntrada);
router.post('/saidas', controller.registrarSaida);

export { router as estoqueRoutes };