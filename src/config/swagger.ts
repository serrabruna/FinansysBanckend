
export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'FinanSys API — Sistema Contábil Educacional',
    version: '1.0.0',
    description:
      'API RESTful em Node.js, Express, TypeScript e Supabase para gestão contábil de empresas simuladas do curso Técnico em Administração. Suporta Plano de Contas, Partidas Dobradas (Livro Diário), Relatórios Contábeis (Razão, Balancete, DRE e Balanço Patrimonial), Estoque (Custo Médio Ponderado) e Ativo Imobilizado (Depreciação Linear).'
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Servidor Local (Desenvolvimento)'
    }
  ],
  tags: [
    { name: 'Status', description: 'Monitoramento e disponibilidade da API' },
    { name: 'Autenticação', description: 'Cadastro, login e perfil via Supabase Auth' },
    { name: 'Empresas', description: 'Gestão de empresas simuladas e validação de CNPJ' },
    { name: 'Plano de Contas', description: 'Estrutura hierárquica de contas e saldos iniciais' },
    { name: 'Livro Diário', description: 'Lançamentos contábeis pelo método das partidas dobradas' },
    { name: 'Relatórios', description: 'Livro Razão, Balancete, DRE e Balanço Patrimonial' },
    { name: 'Estoque', description: 'Controle de produtos, custo médio e integração contábil' },
    { name: 'Ativos Imobilizados', description: 'Gestão patrimonial, depreciação linear e baixa' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Insira o access_token retornado no endpoint POST /api/auth/login'
      }
    },
    schemas: {
      ErroPadrao: {
        type: 'object',
        properties: {
          erro: { type: 'string', example: 'Mensagem descritiva do erro.' },
          detalhes: { type: 'array', items: { type: 'object' } }
        }
      },
      EmpresaInput: {
        type: 'object',
        required: ['razaoSocial', 'cnpj'],
        properties: {
          razaoSocial: { type: 'string', example: 'Comercial Horizonte Ltda' },
          nomeFantasia: { type: 'string', nullable: true, example: 'Horizonte Tech' },
          cnpj: { type: 'string', example: '12.345.678/0001-95' }
        }
      },
      ContaInput: {
        type: 'object',
        required: ['codigo', 'nome', 'grupo', 'tipo', 'natureza'],
        properties: {
          codigo: { type: 'string', example: '1.1.01' },
          nome: { type: 'string', example: 'Caixa Geral' },
          grupo: {
            type: 'string',
            enum: ['ATIVO', 'PASSIVO', 'PATRIMONIO_LIQUIDO', 'RECEITA', 'DESPESA']
          },
          subgrupo: { type: 'string', nullable: true, example: 'Disponibilidades' },
          tipo: { type: 'string', enum: ['SINTETICA', 'ANALITICA'] },
          natureza: { type: 'string', enum: ['DEVEDORA', 'CREDORA'] },
          saldoInicial: { type: 'number', example: 15000.0 }
        }
      },
      PartidaInput: {
        type: 'object',
        required: ['tipo', 'valor'],
        properties: {
          contaCodigo: { type: 'string', example: '1.1.01' },
          contaId: { type: 'integer', example: 3 },
          tipo: { type: 'string', enum: ['DEBITO', 'CREDITO'] },
          valor: { type: 'number', example: 2000.0 }
        }
      },
      LancamentoInput: {
        type: 'object',
        required: ['data', 'historico', 'partidas'],
        properties: {
          data: { type: 'string', format: 'date', example: '2026-11-30' },
          historico: { type: 'string', example: 'Integralização de capital social em dinheiro' },
          documento: { type: 'string', nullable: true, example: 'REC-001' },
          partidas: {
            type: 'array',
            minItems: 2,
            items: { $ref: '#/components/schemas/PartidaInput' }
          }
        }
      },
      ProdutoEstoqueInput: {
        type: 'object',
        required: ['codigo', 'nome'],
        properties: {
          codigo: { type: 'string', example: 'PROD-001' },
          nome: { type: 'string', example: 'Notebook Corporativo i5' },
          unidade: { type: 'string', default: 'UN', example: 'UN' },
          quantidadeInicial: { type: 'number', default: 0 },
          custoInicial: { type: 'number', default: 0 }
        }
      },
      EntradaEstoqueInput: {
        type: 'object',
        required: ['data', 'quantidade', 'custoUnitario'],
        properties: {
          produtoCodigo: { type: 'string', example: 'PROD-001' },
          produtoId: { type: 'integer', example: 1 },
          data: { type: 'string', format: 'date', example: '2026-11-30' },
          quantidade: { type: 'number', example: 10 },
          custoUnitario: { type: 'number', example: 2500.0 },
          contaEstoqueCodigo: { type: 'string', default: '1.1.04' },
          contaContrapartidaCodigo: { type: 'string', default: '1.1.01', example: '2.1.01' },
          documento: { type: 'string', nullable: true, example: 'NF-3001' },
          observacao: { type: 'string', nullable: true }
        }
      },
      SaidaEstoqueInput: {
        type: 'object',
        required: ['data', 'quantidade'],
        properties: {
          produtoCodigo: { type: 'string', example: 'PROD-001' },
          produtoId: { type: 'integer', example: 1 },
          data: { type: 'string', format: 'date', example: '2026-11-30' },
          quantidade: { type: 'number', example: 4 },
          precoVendaUnitario: { type: 'number', nullable: true, example: 4200.0 },
          contaEstoqueCodigo: { type: 'string', default: '1.1.04' },
          contaCmvCodigo: { type: 'string', default: '3.1.01' },
          contaRecebimentoCodigo: { type: 'string', default: '1.1.01' },
          contaReceitaCodigo: { type: 'string', default: '4.1.01' },
          documento: { type: 'string', nullable: true, example: 'NF-4001' },
          observacao: { type: 'string', nullable: true }
        }
      },
      AtivoInput: {
        type: 'object',
        required: ['codigo', 'nome', 'dataAquisicao', 'valorAquisicao', 'vidaUtilMeses'],
        properties: {
          codigo: { type: 'string', example: 'IMOB-001' },
          nome: { type: 'string', example: 'Servidor Dell PowerEdge' },
          descricao: { type: 'string', nullable: true },
          dataAquisicao: { type: 'string', format: 'date', example: '2026-11-01' },
          valorAquisicao: { type: 'number', example: 6600.0 },
          valorResidual: { type: 'number', default: 0, example: 600.0 },
          vidaUtilMeses: { type: 'integer', example: 60 },
          contaImobilizadoCodigo: { type: 'string', default: '1.2.02' },
          contaDepreciacaoAcumuladaCodigo: { type: 'string', default: '1.2.03' },
          contaDespesaDepreciacaoCodigo: { type: 'string', default: '3.2.03' },
          gerarLancamentoAquisicao: { type: 'boolean', default: true },
          contaContrapartidaCodigo: { type: 'string', default: '1.1.02', example: '2.1.01' },
          documento: { type: 'string', nullable: true, example: 'NF-5001' }
        }
      }
    }
  },
  paths: {
    '/api/status': {
      get: {
        tags: ['Status'],
        summary: 'Health check da API',
        responses: {
          200: { description: 'Serviço operacional' }
        }
      }
    },
    '/api/auth/registro': {
      post: {
        tags: ['Autenticação'],
        summary: 'Cadastrar novo usuário (aluno/professor)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nome', 'email', 'senha'],
                properties: {
                  nome: { type: 'string', example: 'Ana Silva' },
                  email: { type: 'string', format: 'email', example: 'ana@escola.edu.br' },
                  senha: { type: 'string', minLength: 6, example: 'Senha@123' }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Usuário registrado com sucesso' },
          422: { description: 'E-mail já cadastrado ou dados inválidos' }
        }
      }
    },
    '/api/auth/login': {
      post: {
        tags: ['Autenticação'],
        summary: 'Autenticar usuário e obter token JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'senha'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'ana@escola.edu.br' },
                  senha: { type: 'string', example: 'Senha@123' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Login realizado (retorna access_token)' },
          401: { description: 'Credenciais inválidas' }
        }
      }
    },
    '/api/auth/me': {
      get: {
        tags: ['Autenticação'],
        summary: 'Obter dados do usuário autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Perfil do usuário logado' },
          401: { description: 'Token ausente ou inválido' }
        }
      }
    },
    '/api/empresas': {
      get: {
        tags: ['Empresas'],
        summary: 'Listar todas as empresas cadastradas',
        responses: { 200: { description: 'Lista de empresas' } }
      },
      post: {
        tags: ['Empresas'],
        summary: 'Cadastrar nova empresa (valida dígitos verificadores do CNPJ)',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/EmpresaInput' } }
          }
        },
        responses: {
          201: { description: 'Empresa criada' },
          422: { description: 'CNPJ inválido ou duplicado' }
        }
      }
    },
    '/api/empresas/{id}': {
      get: {
        tags: ['Empresas'],
        summary: 'Buscar empresa por ID',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Dados da empresa' },
          404: { description: 'Empresa não encontrada' }
        }
      },
      put: {
        tags: ['Empresas'],
        summary: 'Atualizar dados da empresa',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/EmpresaInput' } }
          }
        },
        responses: { 200: { description: 'Empresa atualizada' } }
      },
      delete: {
        tags: ['Empresas'],
        summary: 'Excluir empresa',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 204: { description: 'Empresa removida' } }
      }
    },
    '/api/empresas/{empresaId}/plano-contas': {
      get: {
        tags: ['Plano de Contas'],
        summary: 'Listar contas contábeis da empresa',
        parameters: [{ name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Plano de contas ordenado por código' } }
      },
      post: {
        tags: ['Plano de Contas'],
        summary: 'Criar nova conta contábil',
        parameters: [{ name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ContaInput' } }
          }
        },
        responses: {
          201: { description: 'Conta criada' },
          422: { description: 'Código já existente na empresa' }
        }
      }
    },
    '/api/empresas/{empresaId}/plano-contas/padrao': {
      post: {
        tags: ['Plano de Contas'],
        summary: 'Carregar plano de contas padrão brasileiro na empresa',
        parameters: [{ name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 201: { description: 'Contas padrão carregadas' } }
      }
    },
    '/api/empresas/{empresaId}/plano-contas/{codigo}': {
      put: {
        tags: ['Plano de Contas'],
        summary: 'Atualizar conta contábil e saldo inicial de abertura',
        parameters: [
          { name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'codigo', in: 'path', required: true, schema: { type: 'string', example: '1.1.01' } }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ContaInput' } }
          }
        },
        responses: { 200: { description: 'Conta atualizada' } }
      },
      delete: {
        tags: ['Plano de Contas'],
        summary: 'Remover conta contábil sem movimentação',
        parameters: [
          { name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'codigo', in: 'path', required: true, schema: { type: 'string' } }
        ],
        responses: { 204: { description: 'Conta removida' } }
      }
    },
    '/api/empresas/{empresaId}/lancamentos': {
      get: {
        tags: ['Livro Diário'],
        summary: 'Listar lançamentos do Livro Diário com partidas',
        parameters: [
          { name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'dataInicio', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'dataFim', in: 'query', schema: { type: 'string', format: 'date' } }
        ],
        responses: { 200: { description: 'Lista de lançamentos contábeis' } }
      },
      post: {
        tags: ['Livro Diário'],
        summary: 'Registrar lançamento contábil (Partidas Dobradas: Total Débito = Total Crédito)',
        parameters: [{ name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/LancamentoInput' } }
          }
        },
        responses: {
          201: { description: 'Lançamento registrado atomicamente' },
          422: { description: 'Débitos ≠ Créditos, menos de 2 partidas ou conta sintética' }
        }
      }
    },
    '/api/empresas/{empresaId}/relatorios/livro-razao': {
      get: {
        tags: ['Relatórios'],
        summary: 'Gerar Livro Razão analítico com saldo progressivo',
        parameters: [
          { name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'contaCodigo', in: 'query', schema: { type: 'string', example: '1.1.01' } },
          { name: 'dataInicio', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'dataFim', in: 'query', schema: { type: 'string', format: 'date' } }
        ],
        responses: { 200: { description: 'Livro Razão apurado' } }
      }
    },
    '/api/empresas/{empresaId}/relatorios/balancete': {
      get: {
        tags: ['Relatórios'],
        summary: 'Gerar Balancete de Verificação (6 colunas)',
        parameters: [
          { name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'dataInicio', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'dataFim', in: 'query', schema: { type: 'string', format: 'date' } }
        ],
        responses: { 200: { description: 'Balancete de Verificação gerado' } }
      }
    },
    '/api/empresas/{empresaId}/relatorios/dre': {
      get: {
        tags: ['Relatórios'],
        summary: 'Gerar Demonstração do Resultado do Exercício (DRE)',
        parameters: [
          { name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'dataInicio', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'dataFim', in: 'query', schema: { type: 'string', format: 'date' } }
        ],
        responses: { 200: { description: 'DRE apurada (Lucro ou Prejuízo Líquido)' } }
      }
    },
    '/api/empresas/{empresaId}/relatorios/balanco-patrimonial': {
      get: {
        tags: ['Relatórios'],
        summary: 'Gerar Balanço Patrimonial (Ativo = Passivo + Patrimônio Líquido)',
        parameters: [
          { name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'dataBase', in: 'query', schema: { type: 'string', format: 'date' } }
        ],
        responses: { 200: { description: 'Balanço Patrimonial fechado' } }
      }
    },
    '/api/empresas/{empresaId}/estoque/produtos': {
      get: {
        tags: ['Estoque'],
        summary: 'Listar produtos e saldos em estoque',
        parameters: [{ name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Catálogo de produtos e custo médio' } }
      },
      post: {
        tags: ['Estoque'],
        summary: 'Cadastrar novo produto no estoque',
        parameters: [{ name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ProdutoEstoqueInput' } }
          }
        },
        responses: { 201: { description: 'Produto cadastrado' } }
      }
    },
    '/api/empresas/{empresaId}/estoque/movimentacoes': {
      get: {
        tags: ['Estoque'],
        summary: 'Listar histórico de entradas e saídas de estoque',
        parameters: [{ name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Movimentações vinculadas ao Livro Diário' } }
      }
    },
    '/api/empresas/{empresaId}/estoque/entradas': {
      post: {
        tags: ['Estoque'],
        summary: 'Registrar entrada de mercadorias (recalcula Custo Médio Ponderado e gera lançamento contábil)',
        parameters: [{ name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/EntradaEstoqueInput' } }
          }
        },
        responses: { 201: { description: 'Entrada registrada e contabilizada' } }
      }
    },
    '/api/empresas/{empresaId}/estoque/saidas': {
      post: {
        tags: ['Estoque'],
        summary: 'Registrar saída/venda de mercadorias (apuração de CMV e receita)',
        parameters: [{ name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/SaidaEstoqueInput' } }
          }
        },
        responses: {
          201: { description: 'Saída registrada e contabilizada' },
          422: { description: 'Saldo insuficiente em estoque' }
        }
      }
    },
    '/api/empresas/{empresaId}/ativos': {
      get: {
        tags: ['Ativos Imobilizados'],
        summary: 'Listar bens do Ativo Imobilizado',
        parameters: [{ name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Lista de ativos patrimoniais' } }
      },
      post: {
        tags: ['Ativos Imobilizados'],
        summary: 'Cadastrar e contabilizar aquisição de bem patrimonial',
        parameters: [{ name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/AtivoInput' } }
          }
        },
        responses: { 201: { description: 'Ativo cadastrado' } }
      }
    },
    '/api/empresas/{empresaId}/ativos/depreciar': {
      post: {
        tags: ['Ativos Imobilizados'],
        summary: 'Apurar depreciação mensal linear de todos os ativos elegíveis',
        parameters: [{ name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['data'],
                properties: {
                  data: { type: 'string', format: 'date', example: '2026-11-30' },
                  competencia: { type: 'string', example: '11/2026' },
                  historico: { type: 'string', nullable: true }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Depreciação contabilizada no Livro Diário' },
          422: { description: 'Nenhum ativo elegível para depreciação' }
        }
      }
    },
    '/api/empresas/{empresaId}/ativos/{id}/baixar': {
      post: {
        tags: ['Ativos Imobilizados'],
        summary: 'Baixar ativo imobilizado e estornar depreciação acumulada',
        parameters: [
          { name: 'empresaId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['dataBaixa'],
                properties: {
                  dataBaixa: { type: 'string', format: 'date', example: '2026-11-30' },
                  contaContrapartidaBaixaCodigo: { type: 'string', default: '3.2.03' },
                  historico: { type: 'string', nullable: true }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Ativo baixado e contabilizado' },
          422: { description: 'Ativo já baixado' }
        }
      }
    }
  }
};