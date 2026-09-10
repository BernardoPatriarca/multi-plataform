<div align="center">

# Sistema de Gestão

Sistema de gestão empresarial **multiplataforma** — web, Android e iOS a partir de um único código-fonte.

Backend em **Spring Boot** e frontend em **Ionic + Angular**, com autenticação JWT em cookie `HttpOnly`,
tema claro/escuro e quatro módulos: Usuários, Estoque, Financeiro e Relatórios.

</div>

---

## Objetivo

Centralizar em uma só aplicação o controle de **cadastro de usuários**, **estoque de produtos** e
**movimentação financeira** de uma pequena empresa, com indicadores e gráficos que dão visão rápida
da operação — acessível tanto pelo navegador quanto por um app instalado no celular.

## Funcionalidades

| Módulo | O que faz |
|---|---|
| **Login / Cadastro** | Autenticação com bloqueio após tentativas falhas e política de senha forte |
| **Início** | Dashboard com indicadores, alertas de estoque baixo e contas a vencer, e atalhos para os módulos |
| **Usuários** | CRUD com busca por nome/login, paginação e status ativo/inativo |
| **Estoque** | Produtos com código, categoria, unidade, preços, quantidade e alerta de estoque mínimo |
| **Financeiro** | Lançamentos de receita/despesa com forma de pagamento, status, vencimento e resumo de saldo |
| **Relatórios** | KPIs, gráfico financeiro mensal, distribuição por categoria e lista de produtos em falta |
| **Interface** | Navegação por abas, tema claro/escuro salvo por dispositivo e layout responsivo |

## Tecnologias

**Backend** — Java 21 · Spring Boot 3.3 · Spring Security (JWT em cookie `HttpOnly`) · Spring Data JPA · PostgreSQL · Flyway · Bean Validation · BCrypt

**Frontend** — Angular 18 (standalone) · Ionic 8 · Capacitor 6 · Reactive Forms · AuthGuard + HTTP Interceptors · gráficos em SVG nativo (sem bibliotecas externas)

## Capturas de tela

### Início
Indicadores gerais, alertas acionáveis e acesso aos módulos.

![Dashboard](docs/screenshots/dashboard.png)

### Relatórios
KPIs consolidados, evolução financeira dos últimos 6 meses e distribuição por categoria.

![Relatórios](docs/screenshots/relatorios.png)

### Financeiro
Receitas, despesas e saldo, com filtro por tipo e busca por descrição ou categoria.

![Financeiro](docs/screenshots/financeiro.png)

### Estoque
Produtos com preços, quantidade e destaque para itens abaixo do estoque mínimo.

![Estoque](docs/screenshots/estoque.png)

### Usuários
Listagem com busca, edição e exclusão.

![Usuários](docs/screenshots/usuarios.png)

### Login e tema escuro
Autenticação e o mesmo sistema em tema escuro, alternável a qualquer momento.

| Login | Tema escuro |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Tema escuro](docs/screenshots/tema-escuro.png) |

## Como executar

### Pré-requisitos

- **Java 21** (JDK) e **PostgreSQL 14+** (com o banco já criado — a aplicação cria as tabelas)
- **Node.js 18+** e **npm**
- Para build mobile: **Android Studio** ou **Xcode** (iOS, apenas macOS)

> Maven não precisa ser instalado: o projeto inclui o wrapper (`./mvnw`).

### 1. Backend

```bash
cd backend
./mvnw spring-boot:run
```

API em `http://localhost:8080`. As migrações do Flyway rodam automaticamente na subida.

Configuração via variáveis de ambiente (todas com padrão para desenvolvimento local):

| Variável | Padrão |
|---|---|
| `DB_HOST` / `DB_PORT` / `DB_NAME` | `localhost` / `5432` / `sistema_db` |
| `DB_USER` / `DB_PASSWORD` | `postgres` / `postgres` |
| `SERVER_PORT` | `8080` |
| `JWT_EXPIRATION_MS` | `7200000` (2h) |
| `COOKIE_SECURE` | `false` (use `true` em produção com HTTPS) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:4200,http://localhost:8100,capacitor://localhost,ionic://localhost` |

### 2. Frontend (navegador)

```bash
cd frontend
npm install
npm start
```

Abre em `http://localhost:4200`. A URL da API fica em `frontend/src/environments/environment.ts`.

### 3. App nativo (Android/iOS)

```bash
cd frontend
npm run build
npx cap add android     # ou "ios" — apenas na primeira vez
npx cap sync
npx cap open android    # abre no Android Studio ("open ios" no Xcode)
```

A cada alteração no código, repita `npm run build && npx cap sync`.

## Estrutura do projeto

```
.
├── backend/                         # API REST (Spring Boot)
│   └── src/main/
│       ├── java/com/empresa/sistema/
│       │   ├── controller/          # Endpoints REST
│       │   ├── service/             # Regras de negócio
│       │   ├── repository/          # Acesso a dados (JPA)
│       │   ├── entity/ dto/         # Modelo de domínio e contratos da API
│       │   ├── security/ config/    # JWT, filtros e configuração do Spring Security
│       │   └── exception/           # Tratamento centralizado de erros
│       └── resources/
│           ├── application.yml
│           └── db/migration/        # Scripts Flyway
│
├── frontend/                        # App Ionic + Angular
│   └── src/
│       ├── app/
│       │   ├── core/                # Services, guards, interceptors e models
│       │   └── pages/               # Login, cadastro e os módulos do sistema
│       ├── theme/variables.scss     # Design tokens (cores, espaçamentos, sombras)
│       └── global.scss              # Componentes e utilitários compartilhados
│
└── docs/screenshots/                # Imagens usadas nesta documentação
```

## Segurança

- Token JWT em cookie `HttpOnly` + `SameSite=Strict` — inacessível via JavaScript no navegador.
- Bloqueio de login após 5 tentativas falhas (15 minutos).
- Senha forte obrigatória (mínimo de 8 caracteres, com letras e números).
- BCrypt com fator de custo 12, headers de segurança (HSTS, `X-Frame-Options`) e CORS restrito a origens explícitas.
