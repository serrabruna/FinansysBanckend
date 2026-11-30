import { Router } from 'express';
import { RelatorioController } from '../controllers/relatorio.controller.js';

const router = Router({ mergeParams: true });
const controller = new RelatorioController();

router.get('/livro-razao', controller.livroRazao);
router.get('/balancete', controller.balancete);
router.get('/dre', controller.dre);
router.get('/balanco-patrimonial', controller.balancoPatrimonial);

export { router as relatorioRoutes };