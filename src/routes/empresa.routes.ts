import { Router } from 'express';
import { EmpresaController } from '../controllers/empresa.controller.js';
import { authMiddleware } from '../shared/middlewares/authMiddleware.js';

const router = Router();
const controller = new EmpresaController();

router.use(authMiddleware);

router.get('/', controller.listar);
router.get('/:id', controller.buscarPorId);
router.post('/', controller.criar);
router.put('/:id', controller.atualizar);
router.delete('/:id', controller.excluir);

export { router as empresaRoutes };