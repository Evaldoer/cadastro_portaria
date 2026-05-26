# Plano de Refatoração e Organização - Portaria San Marino

Este plano estabelece a arquitetura, estrutura de diretórios e o roteiro de desenvolvimento para transformar o projeto **cadastro_portaria_san_marino** em um sistema web de controle de acesso de alto nível para condomínios residenciais. 

Utilizaremos uma variação prática da **Clean Architecture** (ou padrão MVC desacoplado) com **Node.js (Express)** no backend e uma interface robusta de página única (SPA) utilizando **HTML5, CSS3 Customizado e JS ES6+** no frontend, garantindo máxima performance, zero dependências pesadas e facilidade de manutenção.

---

## 1. Arquitetura Proposta e Design Patterns

### 🏛️ Estrutura Arquitetural
Para atender aos requisitos de modularidade e testabilidade, usaremos a seguinte separação:
1. **Camada de Apresentação (Frontend/Views/Public)**: Interface moderna e fluida baseada em SPA que consome a API REST.
2. **Camada de Rotas & Controladores (Express Routes/Controllers)**: Recebe requisições HTTP, valida entradas usando middlewares e delega tarefas.
3. **Camada de Negócio (Services/Repositories)**: Abstrações de banco de dados e regras de domínio estruturadas que desacoplam a lógica de negócio do armazenamento persistente.
4. **Camada de Dados (Database/Models)**: Um sistema robusto baseado em arquivos JSON (padrão repositório assíncrono com salvamento atômico) para garantir 100% de portabilidade e zero problemas de compilação em ambientes Windows (evitando problemas comuns de compilação do SQLite/node-gyp), com possibilidade de migração fácil para SQLite ou PostgreSQL.

```mermaid
graph TD
    Client[SPA Frontend: HTML5/CSS/JS] -->|Requisições HTTP & JWT| Routes[Rotas do Express]
    Routes -->|Validação & Auth Middleware| Controllers[Controladores]
    Controllers -->|Usa| Repositories[Repositórios / Camada de Negócio]
    Repositories -->|Operações de E/S Assíncronas| JSON_DB[(Banco de Dados JSON / Armazenamento Seguro)]
    Controllers -->|Retorna| JSON_Response[Respostas JSON / Status HTTP]
```

---

## 2. Estrutura de Diretórios Recomendada

Criaremos a seguinte estrutura profissional:

```text
cadastro_portaria_san_marino/
├── src/
│   ├── config/             # Configurações de ambiente, JWT e banco de dados
│   │   └── database.js     # Inicialização e utilitários de arquivos de dados
│   ├── controllers/        # Controladores que gerenciam a lógica de requisição/resposta
│   │   ├── authController.js
│   │   ├── residentController.js
│   │   ├── visitorController.js
│   │   ├── packageController.js
│   │   └── dashboardController.js
│   ├── data/               # Armazenamento de dados persistentes em JSON
│   │   ├── users.json      # Operadores de portaria, síndicos e administradores
│   │   ├── residents.json  # Moradores
│   │   ├── visitors.json   # Visitantes e prestadores de serviço
│   │   └── packages.json   # Logística de encomendas
│   ├── middlewares/        # Middlewares globais e de rota
│   │   ├── auth.js         # Validação de JWT e níveis de acesso (Roles)
│   │   ├── validation.js   # Validação robusta de campos (CPF, Email, Tel)
│   │   └── errorHandler.js # Tratamento global de erros da aplicação
│   ├── models/             # Classes de domínio / Entidades estruturadas
│   │   ├── User.js
│   │   ├── Resident.js
│   │   ├── Visitor.js
│   │   └── Package.js
│   ├── repositories/       # Abstração de banco de dados (Repository Pattern)
│   │   ├── baseRepository.js
│   │   ├── userRepository.js
│   │   ├── residentRepository.js
│   │   ├── visitorRepository.js
│   │   └── packageRepository.js
│   ├── routes/             # Definição dos endpoints REST
│   │   ├── index.js        # Roteador central da API
│   │   ├── authRoutes.js
│   │   ├── residentRoutes.js
│   │   ├── visitorRoutes.js
│   │   ├── packageRoutes.js
│   │   └── dashboardRoutes.js
│   ├── public/             # Arquivos estáticos (Frontend SPA Premium)
│   │   ├── css/
│   │   │   └── style.css   # CSS profissional (Vibrant Dark/Light Mode, Glassmorphism)
│   │   ├── js/
│   │   │   ├── api.js      # Cliente de chamadas REST API
│   │   │   ├── webcam.js   # Integração de câmera para fotos de encomendas
│   │   │   └── app.js      # Lógica de renderização SPA, roteamento interno e estado da UI
│   │   ├── assets/         # Ícones e imagens
│   │   └── index.html      # Única página (SPA Dashboard Inteligente)
│   └── server.js           # Inicialização do Express
├── .env                    # Variáveis de ambiente sensíveis
├── .gitignore              # Arquivos ignorados no controle de versão
├── package.json            # Dependências e scripts npm
└── README.md               # Documentação técnica do sistema
```

---

## 3. Dependências e Tecnologias

No `package.json`, usaremos as seguintes bibliotecas leves e robustas (sem compilação C++ local):
*   **express**: Servidor web e rotas.
*   **jsonwebtoken**: Geração e validação de tokens JWT de autenticação.
*   **bcryptjs**: Criptografia de senhas (versão 100% JS puro, ideal para evitar problemas com node-gyp no Windows).
*   **dotenv**: Leitura de variáveis de ambiente.
*   **cors**: Permissão de compartilhamento de recursos entre origens.
*   **morgan**: Log visual de requisições no terminal para desenvolvimento.
*   **nodemon** (devDependencies): Recarregamento automático durante desenvolvimento.

---

## 4. Plano de Ação Passo a Passo

### Fase 1: Fundação & Ambiente (Configurações Iniciais)
- [ ] Inicializar o `package.json` com scripts estruturados (`npm run dev`, `npm start`).
- [ ] Criar arquivo `.env` para gerenciar segredos (`PORT=3000`, `JWT_SECRET`, `NODE_ENV`).
- [ ] Desenvolver o `src/config/database.js` com suporte a leitura/escrita assíncrona, backups automáticos de segurança e arquivos de sementes (seed) padrão para login inicial de Administrador e Porteiro.
- [ ] Configurar o tratamento global de erros em `src/middlewares/errorHandler.js` e inicialização do servidor em `src/server.js`.

### Fase 2: Domínio & Persistência (Models & Repositories)
- [ ] Criar entidades (`models/`) que validam regras estruturais internas de cada recurso (ex: CPF válido, formato de placa de veículo).
- [ ] Implementar os Repositórios (`repositories/`) com operações CRUD genéricas e específicas (como filtros de bloco para moradores ou buscas rápidas de visitantes ativos).

### Fase 3: Segurança & Controladores (Auth & Business Logic)
- [ ] Implementar o sistema de Autenticação com JWT, incluindo níveis de acesso (`ADMIN`, `PORTEIRO`, `SINDICO`).
- [ ] Criar os controladores das entidades com validação de dados rígida:
  - `residentController.js` (Filtros por bloco/apartamento, veículos).
  - `visitorController.js` (Entrada/saída com timestamp automático, registro de RG/CPF).
  - `packageController.js` (Encomendas pendentes, recebimento, controle de retirada, integração para capturar fotos).
- [ ] Criar o `dashboardController.js` para compilar estatísticas em tempo real com facilidade para o operador.

### Fase 4: Endpoints & Rotas (API)
- [ ] Mapear as rotas da API em endpoints semânticos RESTful (ex: `POST /api/auth/login`, `GET /api/residents`, `POST /api/packages/:id/deliver`).
- [ ] Testar localmente a consistência de cada endpoint.

### Fase 5: Experiência do Usuário (Frontend Premium SPA)
- [ ] Desenvolver a interface visual moderna em `src/public/index.html` e `src/public/css/style.css` (Glassmorphism, transições fluidas, Dark/Light Mode adaptativo).
- [ ] Implementar a lógica client-side em `src/public/js/app.js` (Gerenciador de rotas de tela, gerenciamento de estado local como token JWT, renderizador dinâmico de listas e cards).
- [ ] Desenvolver a integração do módulo de Webcam (`src/public/js/webcam.js`) para capturar fotos de etiquetas de encomendas via navegador do operador.
- [ ] Polir com feedbacks visuais ricos (mensagens flutuantes Toast, botões com loaders e atalhos rápidos de navegação).

---

## 5. Plano de Verificação e Testes

### 🧪 Testes de API
*   Criaremos um script utilitário de teste em `src/scratch/test-api.js` para simular chamadas de API, garantindo que a criação de usuários, login, cadastro de moradores, registro de visitantes e retiradas de encomendas funcionem perfeitamente.
*   Pode ser rodado diretamente com `node src/scratch/test-api.js`.

### 🖥️ Validação de UI/UX
*   Verificar responsividade da interface em resoluções de desktop comuns em portarias e telas menores (tablets).
*   Testar o fluxo completo de câmera usando simulador de feed de vídeo ou permitindo a webcam do navegador.
*   Garantir navegação ergonômica com foco automático nos formulários principais.

---

## 💬 Perguntas Abertas e Decisões

> [!NOTE]
> 1. **Banco de Dados**: Você prefere manter a abordagem de banco de dados baseado em arquivos JSON estruturados (que garante 100% de portabilidade e zero problemas de dependências locais de compiladores no Windows) ou gostaria de utilizar o **SQLite** nativo direto (o qual requer a biblioteca `sqlite3` ou `better-sqlite3`, que compilam nativamente e podem exigir ferramentas de compilação adicionais no seu Windows)? O padrão JSON estruturado com Repository Pattern simula perfeitamente uma base SQLite e permite troca fácil.
> 2. **Seed de Dados Iniciais**: Podemos gerar automaticamente registros simulados (moradores, visitantes recentes e encomendas) para facilitar seus testes e apresentação imediata do sistema?
