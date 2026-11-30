import { Router } from 'express';
import { AtivoController } from '../controllers/ativo.controller.js';

const router = Router({ mergeParams: true });
const controller = new AtivoController();

router.get('/', controller.listar);
router.post('/', controller.criar);
router.post('/depreciar', controller.depreciar);
router.post('/:id/baixar', controller.baixar);

export { router as ativoRoutes };