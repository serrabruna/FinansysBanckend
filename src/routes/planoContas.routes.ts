import { Router } from 'express';
import { PlanoContasController } from '../controllers/planoContas.controller.js';

const router = Router({ mergeParams: true });
const controller = new PlanoContasController();

router.get('/', controller.listar);
router.post('/', controller.criar);
router.put('/:codigo', controller.atualizar);
router.delete('/:codigo', controller.excluir);
router.post('/padrao', controller.carregarPadrao);
router.post('/importar', controller.importar);

export { router as planoContasRoutes };