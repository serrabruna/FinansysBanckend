import { Router } from 'express';
import { EmpresaController } from '../controllers/empresa.controller.js';

const router = Router();
const controller = new EmpresaController();

router.get('/', controller.listar);
router.get('/:id', controller.buscarPorId);
router.post('/', controller.criar);
router.put('/:id', controller.atualizar);
router.delete('/:id', controller.excluir);

export { router as empresaRoutes };