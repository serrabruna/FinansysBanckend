import { z } from 'zod';
import { Empresa } from '../models/empresa.model.js';
import { EmpresaRepository } from '../repositories/empresa.repository.js';
import { AppError, NotFoundError } from '../shared/errors/AppError.js';
import { normalizarCnpj, validarCnpj } from '../shared/validators/cnpj.js';

const empresaSchema = z.object({
  razaoSocial: z.string().trim().min(1, 'A razão social é obrigatória.'),
  nomeFantasia: z.string().trim().optional().nullable(),
  cnpj: z.string().trim().min(1, 'O CNPJ é obrigatório.')
});

export class EmpresaService {
  private readonly repository: EmpresaRepository;

  constructor(repository = new EmpresaRepository()) {
    this.repository = repository;
  }

  async listar(usuarioId?: string): Promise<Empresa[]> {
    return this.repository.listar(usuarioId);
  }

  async buscarPorId(id: number, usuarioId?: string): Promise<Empresa> {
    if (Number.isNaN(id) || id <= 0) {
      throw new AppError('ID de empresa inválido.', 400);
    }

    const empresa = await this.repository.buscarPorId(id, usuarioId);
    if (!empresa) {
      throw new NotFoundError('Empresa não encontrada.');
    }

    return empresa;
  }

  async criar(input: unknown, usuarioId?: string): Promise<Empresa> {
    const dados = empresaSchema.parse(input);
    const cnpjNormalizado = normalizarCnpj(dados.cnpj);

    if (!validarCnpj(cnpjNormalizado)) {
      throw new AppError('CNPJ inválido. Verifique os caracteres e os dígitos verificadores.', 422);
    }

    const existente = await this.repository.buscarPorCnpj(cnpjNormalizado);
    if (existente) {
      throw new AppError('Já existe uma empresa cadastrada com este CNPJ.', 422);
    }

    return this.repository.criar({
      razaoSocial: dados.razaoSocial,
      nomeFantasia: dados.nomeFantasia || null,
      cnpj: cnpjNormalizado,
      usuarioId: usuarioId ?? null
    });
  }

  async atualizar(id: number, input: unknown, usuarioId?: string): Promise<Empresa> {
    const empresaAtual = await this.buscarPorId(id, usuarioId);
    const dados = empresaSchema.parse(input);
    const cnpjNormalizado = normalizarCnpj(dados.cnpj);

    if (!validarCnpj(cnpjNormalizado)) {
      throw new AppError('CNPJ inválido. Verifique os caracteres e os dígitos verificadores.', 422);
    }

    if (empresaAtual.cnpj !== cnpjNormalizado) {
      const conflito = await this.repository.buscarPorCnpj(cnpjNormalizado);
      if (conflito && conflito.id !== id) {
        throw new AppError('Já existe outra empresa cadastrada com este CNPJ.', 422);
      }
    }

    return this.repository.atualizar(id, {
      razaoSocial: dados.razaoSocial,
      nomeFantasia: dados.nomeFantasia || null,
      cnpj: cnpjNormalizado
    });
  }

  async excluir(id: number, usuarioId?: string): Promise<void> {
    await this.buscarPorId(id, usuarioId);
    await this.repository.excluir(id);
  }
}