import { Router } from 'express';
import { LancamentoController } from '../controllers/lancamento.controller.js';

const router = Router({ mergeParams: true });
const controller = new LancamentoController();

router.get('/', controller.listar);
router.post('/', controller.criar);
router.delete('/:id', controller.excluir);

export { router as lancamentoRoutes };