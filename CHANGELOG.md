# Nexo — Notas de Lançamento

Uma nova etapa do Nexo chega com uma experiência mais completa, novos recursos e uma arquitetura de armazenamento aprimorada. A atualização expande as ferramentas disponíveis no aplicativo e refina a interface para oferecer uma experiência mais consistente tanto no Android quanto na versão web.

## 1. Novidades

### Medicamentos
- Novo módulo para cadastro e gerenciamento de medicamentos e produtos farmacêuticos.
- Cadastro de nome comercial, laboratório e classificação como genérico, referência ou similar.
- Suporte a múltiplos princípios ativos, com concentrações e unidades individuais.
- Suporte a múltiplas formas farmacêuticas, incluindo informações específicas de cada apresentação.
- Registro de vias de administração, concentrações, embalagens e validade.
- Campo de observações para informações complementares.
- Identificação da origem dos registros, com controle de edição para itens importados.
- Pesquisa de medicamentos por nome, laboratório ou princípio ativo.

### Armazenamento multiplataforma
- Integração do módulo de medicamentos com SQLite no Android.
- Suporte a IndexedDB na versão web, incluindo GitHub Pages e ambiente local.
- Identificação dos registros por UUID e controle de datas de criação e atualização.

---

## 2. Melhorias

### Interface e experiência visual
- Reestruturação do sistema visual compartilhado entre as páginas.
- Aprimoramento dos temas claro e escuro.
- Personalização da cor de destaque da interface.
- Aplicação antecipada das preferências visuais para evitar alterações indesejadas durante o carregamento.
- Padronização de componentes, cores, espaçamentos e elementos de interface.

### Escalas de funcionários
- Refinamento da apresentação das escalas e dos cartões de funcionários.
- Melhor organização dos estilos e componentes visuais.
- Aprimoramento da edição de períodos e dos dias associados aos funcionários.
- Melhorias na geração e no compartilhamento de escalas como imagem.

### Navegação e organização
- Centralização da configuração do menu de navegação.
- Integração do novo módulo de medicamentos à navegação principal.
- Ajustes de apresentação em páginas como Início, Funcionários, Histórico, Configurações e Sobre.

---

## 3. Correções

- Aprimoramento das validações dos dados de medicamentos, incluindo concentrações, unidades e datas de validade.
- Alinhamento das regras de validação entre o armazenamento Android e o armazenamento web.
- Implementação de migrações incrementais do banco SQLite para acomodar a nova estrutura de medicamentos.
- Tratamento de registros não encontrados, dados inválidos e falhas de armazenamento.
- Proteção dos campos internos dos registros contra alterações indevidas durante operações de cadastro e edição.
- Ajustes na estrutura dos estilos para reduzir conflitos entre as páginas e manter maior consistência visual.

---

##### Build / Versão

**Versão:** v1.5.0  
**Banco de dados:** v5