# 📘 Manual do Usuário — FinanSys
**Sistema Integrado de Gestão Contábil e Empresarial para Ensino Técnico em Administração**

---

## Sumário
1. [Apresentação e Acesso ao Sistema](#1-apresentação-e-acesso-ao-sistema)
2. [Cadastro e Abertura da Empresa (Regras de CNPJ)](#2-cadastro-e-abertura-da-empresa-regras-de-cnpj)
3. [Configuração do Plano de Contas e Balancete Inicial](#3-configuração-do-plano-de-contas-e-balancete-inicial)
4. [Lançamentos no Livro Diário (Partidas Dobradas)](#4-lançamentos-no-livro-diário-partidas-dobradas)
5. [Movimentação de Estoque e Impacto Contábil](#5-movimentação-de-estoque-e-impacto-contábil)
6. [Cadastro de Ativos Imobilizados e Rotina de Depreciação](#6-cadastro-de-ativos-imobilizados-e-rotina-de-depreciação)
7. [Consulta e Interpretação dos Demonstrativos Contábeis](#7-consulta-e-interpretação-dos-demonstrativos-contábeis)
8. [Checklist de Conferência Contábil para Alunos](#8-checklist-de-conferência-contábil-para-alunos)

---

## 1. Apresentação e Acesso ao Sistema

O **FinanSys** foi desenvolvido para apoiar as práticas laboratoriais do curso **Técnico em Administração**, permitindo simular o ciclo contábil completo de uma organização: desde a constituição da empresa até a emissão do Balanço Patrimonial e da Demonstração do Resultado do Exercício (DRE).

### Fluxo Geral de Operação
```text
[1. Acesso] ──▶ [2. Abertura da Empresa] ──▶ [3. Plano de Contas & Saldos Iniciais]
                                                            │
[6. Demonstrativos] ◀── [5. Estoque & Ativos] ◀── [4. Livro Diário (Partidas Dobradas)]
```

### Primeiro Acesso
1. Acesse o link oficial do **FinanSys** em produção.
2. Na tela inicial, clique em **Criar Conta** (ou faça login com seu e-mail e senha institucionais).
3. Informe seu **Nome Completo**, **E-mail** e **Senha** (mínimo de 6 caracteres).
4. Após autenticar, você será direcionado ao painel de seleção de empresas.

---

## 2. Cadastro e Abertura da Empresa (Regras de CNPJ)

Para iniciar a escrituração contábil, é necessário registrar a empresa fictícia ou do projeto integrador da equipe.

### Passo a Passo
1. No menu principal, acesse **Empresas > Nova Empresa**.
2. Preencha os campos:
   * **Razão Social (Obrigatório):** Nome jurídico oficial da empresa (ex.: *Comércio Exemplo Ltda*).
   * **Nome Fantasia (Opcional):** Nome comercial de divulgação (ex.: *Loja Exemplo*).
   * **CNPJ (Obrigatório):** Número de inscrição no Cadastro Nacional da Pessoa Jurídica.
3. Clique em **Salvar Empresa**.

### Regras de Validação de CNPJ (Padrão RFB 2026)
O FinanSys realiza a normalização automática (removendo pontos, barras e traços e convertendo letras para maiúsculas) e valida os dois dígitos verificadores pelo algoritmo oficial da Receita Federal:
* **CNPJ Numérico tradicional (14 dígitos):** Ex.: `11.222.333/0001-81` $\rightarrow$ normalizado para `11222333000181`.
* **CNPJ Alfanumérico (novo padrão RFB 2026):** Aceita letras de `A` a `Z` e números de `0` a `9` nas 12 primeiras posições, seguidos de 2 dígitos verificadores numéricos (ex.: `12.ABC.345/01DE-35` $\rightarrow$ `12ABC34501DE35`).
* **Unicidade:** Não é permitido cadastrar duas empresas com o mesmo CNPJ (o sistema exibirá aviso de duplicidade).

---

## 3. Configuração do Plano de Contas e Balancete Inicial

O **Plano de Contas** é a estrutura hierárquica que classifica todos os bens, direitos, obrigações, receitas e despesas da empresa.

### 3.1. Estrutura das Contas
* **Contas Sintéticas (`SINTETICA`):** Contas totalizadoras de grupo ou subgrupo (ex.: `1 ATIVO`, `1.1 ATIVO CIRCULANTE`). **Não recebem lançamentos diretamente.**
* **Contas Analíticas (`ANALITICA`):** Contas de último nível onde os fatos contábeis são efetivamente registrados (ex.: `1.1.01 Caixa Geral`, `2.1.01 Fornecedores a Pagar`).
* **Natureza:**
  * **Devedora (`DEVEDORA`):** Contas do **Ativo** e de **Custos/Despesas** (aumentam com Débito, diminuem com Crédito).
  * **Credora (`CREDORA`):** Contas do **Passivo**, **Patrimônio Líquido** e **Receitas** (aumentam com Crédito, diminuem com Débito).
  * *Exceção — Contas Redutoras:* Contas como `1.2.03 (-) Depreciação Acumulada` pertencem ao grupo Ativo, mas possuem natureza **Credora**.

### 3.2. Três Formas de Configurar o Plano
1. **Carregar Plano Padrão:** Clique em **Carregar Plano Padrão** para importar automaticamente uma estrutura completa de 26 contas pronta para uso comercial e de serviços.
2. **Importação em Lote:** Utilize **Importar Plano** enviando um arquivo estruturado com códigos únicos.
3. **Cadastro Manual (`Nova Conta`):** Crie contas específicas informando Código, Nome, Grupo, Subgrupo, Tipo (`ANALITICA`/`SINTETICA`) e Natureza.

> **Atenção:** Contas que já possuam lançamentos vinculados no Livro Diário não podem ser excluídas, preservando a integridade histórica da escrituração.

### 3.3. Abertura do Balancete Inicial
Se a empresa já inicia suas atividades com saldos de abertura (ex.: integralização inicial de Capital Social em dinheiro):
1. Acesse **Balancete Inicial** (ou edite a conta analítica).
2. Informe o **Saldo Inicial** das contas patrimoniais correspondentes.
3. **Regra de Ouro:** A soma dos saldos iniciais **Devedores** deve ser rigorosamente igual à soma dos saldos iniciais **Credores**.
   * *Exemplo:* `1.1.01 Caixa Geral (Devedora) = R$ 15.000,00` e `2.3.01 Capital Social Subscrito (Credora) = R$ 15.000,00`.

---

## 4. Lançamentos no Livro Diário (Partidas Dobradas)

O **Livro Diário** registra em ordem cronológica todos os fatos administrativos que alteram o patrimônio da empresa, aplicando o **Método das Partidas Dobradas** (*não há débito sem crédito correspondente*).

### Passo a Passo para Lançar
1. Acesse **Livro Diário > Novo Lançamento**.
2. Informe a **Data**, o **Histórico** (descrição clara do fato contábil) e o **Documento** (ex.: `NF-1042`, `Recibo 05`).
3. Adicione as **Partidas** (mínimo de 2 linhas):
   * Selecione apenas contas **Analíticas**.
   * Escolha o tipo (**Débito** ou **Crédito**) e o **Valor**.
4. Confira o rodapé de conferência: **Total Débitos = Total Créditos** (Diferença `R$ 0,00`).
5. Clique em **Registrar Lançamento**.

### Exemplos Práticos de Fórmulas Contábeis
* **1ª Fórmula (1 Débito e 1 Crédito):** Pagamento de aluguel no valor de R$ 1.200,00 em dinheiro.
  * **D:** `3.2.02 Despesas com Aluguel e Energia` — R$ 1.200,00
  * **C:** `1.1.01 Caixa Geral` — R$ 1.200,00
* **2ª Fórmula (1 Débito e vários Créditos):** Compra de mercadorias por R$ 5.000,00, sendo R$ 2.000,00 à vista e R$ 3.000,00 a prazo.
  * **D:** `1.1.04 Estoque de Mercadorias` — R$ 5.000,00
  * **C:** `1.1.01 Caixa Geral` — R$ 2.000,00
  * **C:** `2.1.01 Fornecedores a Pagar` — R$ 3.000,00

---

## 5. Movimentação de Estoque e Impacto Contábil

O módulo de **Estoque** controla a ficha física e financeira das mercadorias pelo método do **Custo Médio Ponderado Móvel**, gerando automaticamente os lançamentos no Livro Diário.

### 5.1. Cadastro de Produto
1. Acesse **Estoque > Novo Produto**.
2. Informe **Código** (ex.: `PROD-001`), **Nome** e **Unidade** (`UN`, `CX`, `KG`).

### 5.2. Entrada de Mercadorias (Compras)
1. Acesse **Estoque > Registrar Entrada**.
2. Informe o produto, data, quantidade, custo unitário e a conta de contrapartida (`1.1.01 Caixa`, `1.1.02 Bancos` ou `2.1.01 Fornecedores`).
3. **O que o sistema faz automaticamente:**
   * Recalcula o **Custo Médio**:
     $$\text{Custo Médio} = \frac{\text{Valor Total em Estoque} + \text{Valor da Compra}}{\text{Quantidade Atual} + \text{Quantidade Comprada}}$$
   * Gera lançamento no Diário: **D:** `1.1.04 Estoque de Mercadorias` / **C:** `Contrapartida`.

### 5.3. Saída de Mercadorias (Vendas e Baixas)
1. Acesse **Estoque > Registrar Saída**.
2. Informe o produto, data, quantidade e, caso seja uma venda, o **Preço de Venda Unitário**.
3. **Trava de Segurança:** O sistema bloqueia qualquer saída superior ao saldo disponível em estoque.
4. **O que o sistema faz automaticamente:**
   * Apura o **CMV (Custo das Mercadorias Vendidas)** multiplicando a quantidade vendida pelo **Custo Médio** vigente.
   * Gera o lançamento da receita de venda (**D:** `Caixa/Clientes` / **C:** `4.1.01 Receita Bruta de Vendas`) e da baixa do estoque (**D:** `3.1.01 CMV` / **C:** `1.1.04 Estoque de Mercadorias`).

---

## 6. Cadastro de Ativos Imobilizados e Rotina de Depreciação

O módulo de **Ativo Imobilizado** controla os bens duráveis utilizados na operação da empresa (móveis, veículos, computadores, máquinas) e o desgaste econômico pelo uso (depreciação).

### 6.1. Aquisição e Cadastro do Bem
1. Acesse **Ativos Imobilizados > Novo Ativo**.
2. Preencha:
   * **Código e Nome do Bem** (ex.: `IMOB-001 — Servidor Dell`).
   * **Data de Aquisição**, **Valor de Aquisição** (ex.: R$ 6.600,00) e **Valor Residual** estimado ao fim da vida útil (ex.: R$ 600,00).
   * **Vida Útil em Meses** (ex.: `60` meses).
   * **Contas Contábeis:** Conta do Imobilizado (`1.2.02`), Conta Redutora de Depreciação Acumulada (`1.2.03`) e Conta de Despesa com Depreciação (`3.2.03`).
3. Deixe marcada a opção **Gerar lançamento contábil de aquisição** e escolha a forma de pagamento (`Caixa`, `Bancos` ou `Fornecedores`).

### 6.2. Apuração da Depreciação Mensal (Método Linear)
1. Ao final de cada mês, acesse **Ativos Imobilizados > Apurar Depreciação**.
2. Informe a **Data** e a **Competência** (ex.: `11/2026`).
3. O sistema calcula automaticamente a quota mensal para todos os bens ativos elegíveis:
   $$\text{Quota Mensal} = \frac{\text{Valor de Aquisição} - \text{Valor Residual}}{\text{Vida Útil (em meses)}}$$
   * *Exemplo:* $\frac{6.600,00 - 600,00}{60} = \text{R\$ } 100,00/\text{mês}$.
4. Gera automaticamente no Livro Diário:
   * **D:** `3.2.03 Despesa com Depreciação`
   * **C:** `1.2.03 (-) Depreciação Acumulada`
5. **Proteção Contábil:** Bens já baixados ou que já atingiram 100% do valor depreciável não sofrem novas depreciações.

### 6.3. Baixa Patrimonial
Quando um bem é inutilizado, doado ou alienado, utilize **Baixar Ativo** para alterar seu status para `BAIXADO` e registrar o estorno contábil da depreciação acumulada e do valor de aquisição.

---

## 7. Consulta e Interpretação dos Demonstrativos Contábeis

Todos os relatórios em **Relatórios Contábeis** são atualizados em tempo real a partir dos saldos iniciais e lançamentos do Livro Diário.

### 7.1. Livro Razão (`/livro-razao`)
* **O que mostra:** A movimentação individual de cada conta analítica, exibindo o saldo anterior, cada débito, cada crédito e a evolução do **saldo progressivo** linha a linha.
* **Como interpretar:** Ideal para auditar ou conferir o extrato detalhado de uma conta específica (ex.: conferir todas as entradas e saídas do `Caixa Geral`).

### 7.2. Balancete de Verificação (`/balancete`)
* **O que mostra:** Lista todas as contas sintéticas e analíticas com Saldo Anterior, Movimento do Período (Débitos e Créditos) e Saldo Atual.
* **Como interpretar:** Verifique sempre o indicador **Equilibrado**. A soma das colunas Devedoras deve ser rigorosamente igual à soma das colunas Credoras.

### 7.3. Demonstração do Resultado do Exercício — DRE (`/dre`)
* **O que mostra:** Confronta as **Receitas** (contas credoras) contra os **Custos (CMV)** e **Despesas Operacionais** (contas devedoras) no período selecionado.
* **Estrutura de Apuração:**
  $$\text{Receita Bruta} - \text{Custos (CMV)} = \text{Lucro Bruto}$$
  $$\text{Lucro Bruto} - \text{Despesas Operacionais} = \text{Resultado Líquido (Lucro ou Prejuízo)}$$

### 7.4. Balanço Patrimonial (`/balanco-patrimonial`)
* **O que mostra:** A fotografia estática da situação patrimonial e financeira da empresa na data-base:
  * **Ativo:** Circulante (disponibilidades, clientes, estoques) e Não Circulante (imobilizado líquido da depreciação acumulada).
  * **Passivo e Patrimônio Líquido:** Passivo Circulante, Passivo Não Circulante e Patrimônio Líquido (Capital Social + **Resultado Apurado na DRE**).
* **Como interpretar:** Confirme se o status **Balanço Fechado** está ativo, comprovando a equação fundamental da Contabilidade:
  $$\text{Total do Ativo} = \text{Total do Passivo} + \text{Patrimônio Líquido}$$

---

## 8. Checklist de Conferência Contábil para Alunos

Antes de entregar sua atividade prática ou projeto integrador, verifique:
- [ ] A empresa foi cadastrada com Razão Social completa e CNPJ válido?
- [ ] O Balancete Inicial possui saldos devedores iguais aos saldos credores?
- [ ] Todos os fatos contábeis foram registrados em contas **Analíticas**?
- [ ] As compras e vendas de mercadorias foram lançadas pelo módulo de **Estoque** (para atualizar custo médio e CMV)?
- [ ] A **Depreciação Mensal** dos bens imobilizados foi apurada antes do fechamento do período?
- [ ] O **Balancete de Verificação** apresenta totais devedores e credores idênticos?
- [ ] O **Balanço Patrimonial** fecha com `Total Ativo = Total Passivo + Patrimônio Líquido`?