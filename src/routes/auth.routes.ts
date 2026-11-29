import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { authMiddleware } from '../shared/middlewares/authMiddleware.js';

const router = Router();
const controller = new AuthController();

router.post('/registro', controller.registrar);
router.post('/login', controller.login);
router.get('/me', authMiddleware, controller.me);

export { router as authRoutes };