import express from 'express';
import cors from 'cors';
import './config/supabase.js';
import { authRoutes } from './routes/auth.routes.js';
import { empresaRoutes } from './routes/empresa.routes.js';
import { planoContasRoutes } from './routes/planoContas.routes.js';
import { lancamentoRoutes } from './routes/lancamento.routes.js';
import { relatorioRoutes } from './routes/relatorio.routes.js';
import { estoqueRoutes } from './routes/estoque.routes.js';
import { ativoRoutes } from './routes/ativo.routes.js';
import { errorHandler } from './shared/errors/errorHandler.js';

const app = express();

app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:4200',
  credentials: true
}));
app.use(express.json());

app.get('/api/status', (_req, res) => {
  res.json({
    status: 'ok',
    servico: 'FinanSys API',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/empresas', empresaRoutes);
app.use('/api/empresas/:empresaId/plano-contas', planoContasRoutes);
app.use('/api/empresas/:empresaId/lancamentos', lancamentoRoutes);
app.use('/api/empresas/:empresaId/relatorios', relatorioRoutes);
app.use('/api/empresas/:empresaId/estoque', estoqueRoutes);
app.use('/api/empresas/:empresaId/ativos', ativoRoutes);

app.use(errorHandler);

export { app };