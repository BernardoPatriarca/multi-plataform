<div align="center">

<img src="design/logo/prumo-assinatura.svg" alt="Prumo" height="44" />

# Prumo

**Gestão de estoque e finanças para pequenos negócios.**

Backend em **Spring Boot** + frontend em **Ionic/Angular**, com autenticação JWT segura (cookie `HttpOnly`), papéis de acesso, tema claro/escuro/automático e os módulos **Início**, **Financeiro**, **Estoque**, **Movimentações**, **Relatórios** e **Usuários**.

Funciona no navegador (menu lateral, busca global com Ctrl K) e como app Android/iOS via Capacitor (abas embaixo, leitor de código de barras, câmera, lembretes), a partir do mesmo código.

</div>

## Telas

**Navegador (1440px)**

| Claro | Escuro |
|---|---|
| ![Início no navegador, tema claro](docs/screenshots/web-inicio-claro.jpg) | ![Início no navegador, tema escuro](docs/screenshots/web-inicio-escuro.jpg) |
| ![Estoque no navegador, tema claro](docs/screenshots/web-estoque-claro.jpg) | ![Estoque no navegador, tema escuro](docs/screenshots/web-estoque-escuro.jpg) |

**Celular (390px)**

| Início claro | Início escuro | Financeiro claro | Financeiro escuro |
|---|---|---|---|
| ![Início no celular, claro](docs/screenshots/mobile-inicio-claro.jpg) | ![Início no celular, escuro](docs/screenshots/mobile-inicio-escuro.jpg) | ![Financeiro no celular, claro](docs/screenshots/mobile-financeiro-claro.jpg) | ![Financeiro no celular, escuro](docs/screenshots/mobile-financeiro-escuro.jpg) |

> Capturas com os dados de demonstração (`DEMO_DATA=true`). Os mockups de referência ficam em [`design/`](design/README.md).

## Funcionalidades

| Módulo | O que faz |
|---|---|
| **Login / Cadastro** | Bloqueio após tentativas falhas, senha forte, "Manter conectado", mostrar/esconder senha. O primeiro usuário cadastrado vira administrador |
| **Início** | Saldo do período (7 dias, mês, trimestre, ano) com variação, receitas, despesas, valor em estoque, fluxo de caixa dos últimos 6 meses, "Precisa de atenção" (vencidas, vencem em 7 dias, abaixo do mínimo), ações rápidas, atividade recente e últimos lançamentos |
| **Financeiro** | Navegação por mês, Tudo/Receitas/Despesas, resumo do mês, lista agrupada por data, status (Pago, Pendente, A vencer, Vencido, Cancelado), lançamentos **parcelados** (2 a 48x) e **mensais fixos** (12 meses), editar/excluir "só este / este e os próximos / todos", marcar como pago. Um job diário marca como vencido o pendente com vencimento passado |
| **Estoque** | Busca por nome, código ou código de barras, filtro por categoria e situação, barra de estoque × mínimo, detalhe do produto com foto, margem e histórico |
| **Movimentações** | Entrada, saída e ajuste de inventário (compra, venda, perda, devolução, inventário). A quantidade do produto só muda por movimentação e nunca fica negativa |
| **Leitor de código de barras** | No APK, ML Kit com moldura, lanterna e fechar; no navegador, câmera com `BarcodeDetector` quando existe, senão digitação. Produto encontrado: Entrada ou Abrir produto; não encontrado: Cadastrar produto já com o código |
| **Exportação** | Financeiro (por período) e estoque em CSV (UTF-8 com BOM, `;`) ou PDF com a marca. No navegador baixa o arquivo; no APK abre a tela de compartilhar |
| **Notificações** | Sino com vencidas, a vencer em 7 dias e estoque baixo ("marcar como lida"). No APK, lembrete local às 9h do dia anterior a cada vencimento |
| **Usuários e papéis** | ADMIN e OPERADOR. Operador não gerencia usuários, não exclui lançamento pago e não faz ajuste de inventário (regra no backend e botões escondidos no app) |
| **Sem conexão** | Aviso no topo e Início/produtos com os últimos dados salvos; alterações ficam bloqueadas até a conexão voltar |
| **Mais** | Usuários, Movimentações, Histórico de atividade, Configurações (tema, lembretes), Sobre o app (versão e recursos disponíveis no aparelho) |

## Stack

**Backend:** Java 21 · Spring Boot 3.3 · Spring Security (JWT em cookie `HttpOnly`, `@PreAuthorize` por papel) · Spring Data JPA · PostgreSQL · Flyway · Bean Validation · BCrypt · OpenPDF (PDF) · TwelveMonkeys (leitura de WebP)

**Frontend:** Angular 18 (standalone, signals) · Ionic 8 (`ion-split-pane` + `ion-menu` no web, `ion-tabs` no celular) · Capacitor 6 · gráficos em SVG próprio (sem biblioteca)

**Plugins do Capacitor (todos na linha 6):**

| Plugin | Uso |
|---|---|
| `@capacitor/app` | Botão voltar do Android, versão do app |
| `@capacitor/camera` | Foto do produto (câmera ou galeria) |
| `@capacitor-mlkit/barcode-scanning` | Leitor de código de barras |
| `@capacitor/filesystem` + `@capacitor/share` | Salvar e compartilhar CSV/PDF |
| `@capacitor/local-notifications` | Lembretes de vencimento |
| `@capacitor/network` | Aviso de sem conexão |
| `@capacitor/preferences` | Tema, lembretes, notificações lidas e cache offline |
| `@capacitor/haptics` | Vibração leve ao salvar, ler código e marcar como pago |
| `@capacitor/keyboard` | Teclado não cobre o campo; abas somem com o teclado aberto |
| `@capacitor/status-bar` | Barra de status azul-marinho no Início e clara/escura nas demais |
| `@capacitor/assets` (dev) | Gera ícone e splash |

**Identidade visual:** todo o design (logo, tokens, mockups) fica em [`design/`](design/README.md). Fontes Inter (interface) e Manrope (logo, títulos e valores).

## Segurança

- Token JWT em cookie `HttpOnly` + `SameSite=Strict` — nunca acessível via JavaScript no navegador.
- Bloqueio de login após 5 tentativas falhas (15 min).
- Senha forte obrigatória (8+ caracteres, letra e número).
- BCrypt fator de custo 12, headers HTTP de segurança (HSTS, `X-Frame-Options`, etc.), CORS restrito a origens explícitas.

## Estrutura de pastas

```
meu-projeto/
├── backend/                         # Spring Boot (Java)
│   └── src/main/
│       ├── java/com/empresa/sistema/
│       │   ├── controller/ service/ repository/ entity/
│       │   ├── dto/ security/ config/ exception/
│       └── resources/
│           ├── application.yml
│           └── db/migration/        # Scripts Flyway
│
└── frontend/                        # Ionic + Angular
    └── src/app/
        ├── core/                    # services, guards, interceptors, models
        ├── shared/                  # leitor, busca global, exportar, notificações, folha de movimentação
        └── pages/
            ├── login/ register/
            ├── tabs/                # shell: menu lateral (web) + abas (celular)
            ├── home/ financeiro/ estoque/ produto-detalhe/ relatorios/
            └── mais/ usuarios/ movimentacoes/ atividade/ configuracoes/ sobre/
```

## Pré-requisitos

- **Java 21** (JDK) + **PostgreSQL** 14+ (banco já criado — o projeto só cria as tabelas)
- **Node.js** 18+ e **npm**
- `npm install -g @angular/cli @ionic/cli`
- Para build mobile: **Android Studio** (Android) ou **Xcode**, só macOS (iOS)

> Maven não precisa ser instalado — o projeto já inclui o wrapper (`./mvnw`).

## Configuração

Variáveis de ambiente do backend (`backend/src/main/resources/application.yml`), todas com valor padrão para desenvolvimento local:

| Variável | Padrão (dev) |
|---|---|
| `DB_HOST` / `DB_PORT` / `DB_NAME` | `localhost` / `5432` / `sistema_db` |
| `DB_USER` / `DB_PASSWORD` | `postgres` / `postgres` |
| `SERVER_PORT` | `8080` |
| `JWT_EXPIRATION_MS` | `7200000` (2h) |
| `COOKIE_SECURE` | `false` (defina `true` em produção com HTTPS) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:4200,http://localhost:8100,capacitor://localhost,ionic://localhost` |
| `UPLOAD_DIR` | `./uploads` (fotos dos produtos; servidas só para usuário logado) |
| `DEMO_DATA` | `false` (veja "Dados de demonstração") |
| `VENCIDOS_CRON` | `0 5 0 * * *` (job que marca contas vencidas, todo dia 00:05) |

As migrações do Flyway rodam **automaticamente** ao subir o backend — não precisa de comando manual.

No frontend, a URL da API fica em `frontend/src/environments/environment.ts` (`apiUrl`).

---

## Como rodar

### 1. Backend

```bash
cd backend
./mvnw spring-boot:run
```
API em `http://localhost:8080`.

#### Dados de demonstração

Para o app já abrir com produtos, lançamentos dos últimos 6 meses (incluindo um parcelado em 3x, uma conta mensal fixa e contas vencidas), movimentações e atividade recente:

```bash
cd backend
DEMO_DATA=true ./mvnw spring-boot:run
```

A carga só roda se **ainda não houver nenhum produto** no banco, não cria usuários (os registros ficam no nome do primeiro usuário cadastrado) e usa datas relativas a hoje. Para recarregar do zero, apague os produtos e lançamentos e suba de novo com `DEMO_DATA=true`.

### 2. Frontend no navegador

```bash
cd frontend
npm install
ionic serve
```
Abre em `http://localhost:8100` (ou `ng serve` → `http://localhost:4200`).

### 3. Testar no celular (rápido, pelo navegador)

1. Descubra o IP do seu PC na rede local (`ipconfig`, algo como `192.168.x.x`).
2. Suba o frontend aceitando conexões externas: `npx ng serve --host 0.0.0.0`
3. No `environment.ts`, troque `apiUrl` para `http://SEU_IP:8080`.
4. No celular, na mesma rede Wi-Fi, acesse `http://SEU_IP:4200` pelo navegador.

### 4. Build nativo Android/iOS (via Capacitor)

```bash
cd frontend
ionic build             # ou: npx ng build (o build sai em www/browser)
npx cap add android     # ou ios —> só na primeira vez
npx cap sync
npx cap open android    # abre no Android Studio (ou "open ios" no Xcode)
```
Rode pela IDE em um emulador ou aparelho físico. Após qualquer mudança no código, repita `ionic build && npx cap sync`.

O app nativo se chama **Prumo** e usa o `appId` `com.bernardopatriarca.prumo` (`frontend/capacitor.config.ts`).

### 5. Ícone e splash do APK

As imagens-fonte ficam em `frontend/assets/` (copiadas de `design/app-icon/`). Depois de criar a plataforma (`npx cap add android`), gere os ícones e as telas de abertura:

```bash
cd frontend
npx capacitor-assets generate --iconBackgroundColor '#0B1F3A' --splashBackgroundColor '#0B1F3A' --iconBackgroundColorDark '#0B1220' --splashBackgroundColorDark '#0B1220'
npx cap sync
```

> O `@capacitor/assets` usa a biblioteca `sharp`. Se o npm bloquear o script de instalação dela, libere com `npm install-scripts approve sharp` e rode `npm rebuild sharp`.

### 6. Permissões do Android

Depois do `npx cap add android`, acrescente em `android/app/src/main/AndroidManifest.xml`, antes de `<application>`:

```xml
<!-- Câmera: foto do produto e leitor de código de barras -->
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.FLASHLIGHT" />
<!-- Galeria em Android 12 ou anterior -->
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />
<!-- Lembretes de vencimento (Android 13+ pede permissão para notificar) -->
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
```

Dentro de `<application>` (modelo do ML Kit para o leitor):

```xml
<meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" android:value="barcode_ui" />
```

E em `android/app/build.gradle`, dentro de `android { }`:

```gradle
buildFeatures {
    dataBinding true
}
```

As permissões de câmera e notificação são pedidas na primeira vez que o recurso é usado. Se a pessoa negar, o leitor cai para a digitação do código e os lembretes ficam desligados em Configurações.

## Como testar cada recurso

| Recurso | No navegador | No celular (APK) |
|---|---|---|
| Menu lateral / abas | Janela com 992px ou mais mostra o menu; menor mostra as abas | Abas embaixo |
| Busca global | Ctrl K (⌘ K no Mac) ou clique na busca do topo | — |
| Período do Início | Segmento 7 dias / Este mês / Trimestre / Ano | Segmento abaixo do saldo |
| Parcelado / mensal | Novo lançamento → Repetir → Parcelado (3) → veja "Parcela 2 de 3" no Financeiro | Igual |
| Editar/excluir grupo | Clique numa parcela → escolha "só este / este e os próximos / todos" | Toque ou deslize o item |
| Marcar como pago | Botão ✓ na linha da tabela | Deslize o lançamento para a esquerda |
| Movimentação | Estoque → produto → Entrada/Saída; tente uma saída maior que o estoque | Igual |
| Ajuste de inventário | Só com usuário ADMIN (botão Ajuste) | Igual |
| Leitor de código | Chrome no Android/macOS lê pela câmera; nos demais, digite `7891234567895` | Menu Escanear: câmera com moldura e lanterna |
| Foto do produto | Detalhe do produto → Adicionar foto (JPEG/PNG/WebP até 2 MB) | Tirar foto ou escolher da galeria |
| Exportar | Relatórios → Exportar financeiro/estoque → CSV ou PDF baixa | Abre a tela de compartilhar |
| Notificações | Sino no topo; "Marcar como lida" | Sino + lembrete às 9h do dia anterior (Configurações → Lembrete de vencimento) |
| Papéis | Entre com um OPERADOR: Usuários some do menu e o excluir some dos lançamentos pagos | Igual |
| Sem conexão | DevTools → Network → Offline: aparece o aviso e o Início mostra os últimos dados | Modo avião |
| Sobre o app | Mais → Sobre o app: recursos aparecem como "não disponível" na web | Recursos nativos "disponível nesta plataforma" |
| Botão voltar | — | Fecha a janela aberta, volta uma tela e, no Início, pergunta se quer sair |

