Quero reestruturar o design deste projeto e adicionar novas funcionalidades. É um projeto de estudo de app multiplataforma: o mesmo código Ionic + Angular roda no navegador e vira APK pelo Capacitor; o backend é Spring Boot. O sistema passa a se chamar **Prumo** (gestão de estoque e finanças para pequenos negócios).

Todo o design está em `design/` na raiz do projeto. Antes de começar, leia `design/README.md`, os tokens em `design/tokens/` e abra os mockups em `design/mockups/` (`marca.html`, `web-inicio.html`, `web-estoque.html`, `mobile.html`; capturas em `design/mockups/screenshots/`). O resultado tem que ficar igual aos mockups: visual profissional, azul-marinho + azul de ação + verde só com significado, cores chapadas, sem degradês, sem brilho, sem emojis, sem ícones com degradê.

Trabalhe em fases, na ordem abaixo. Ao final de cada fase: rode o build do frontend (`ionic build`), os testes do backend (`./mvnw test`), abra o app no navegador em 1440 px e em 390 px e compare com os mockups. Depois de cada fase, me mostre um resumo curto do que mudou antes de seguir.

---

## Fase 0 — Marca

1. Nome e app:
   - `capacitor.config.ts`: `appName: 'Prumo'`, `appId: 'com.bernardopatriarca.prumo'`. Se já existir a pasta `android/` ou `ios/`, me avise antes, porque trocar o appId exige recriar a plataforma.
   - `index.html`: título "Prumo", `theme-color` `#0B1F3A`, favicons e manifest de `design/favicon/`, fontes Inter (400–700) e Manrope (700, 800). Remova a Poppins.
   - Troque "Sistema" por "Prumo" em todo texto visível, no README e na chave do localStorage/Preferences (`prumo_theme`).
2. Logos: copie `design/logo/*` e `design/favicon/*` para `frontend/src/assets/brand/` e ajuste os caminhos. Apague o `assets/favicon.svg` antigo.
3. Ícone e splash do APK: instale `@capacitor/assets` como devDependency, copie `design/app-icon/*` para `frontend/assets/` e gere os ícones e splashes com `npx capacitor-assets generate --iconBackgroundColor '#0B1F3A' --splashBackgroundColor '#0B1F3A' --iconBackgroundColorDark '#0B1220' --splashBackgroundColorDark '#0B1220'` (só depois que a plataforma Android existir; se não existir, deixe o comando documentado no README).
4. Tema:
   - Substitua `src/theme/variables.scss` por `design/tokens/variables.scss` e importe `design/tokens/tokens.css` nos estilos globais.
   - Modo escuro passa a ser a classe `.ion-palette-dark` no `<html>` (padrão do Ionic 8): importe `@ionic/angular/css/palettes/dark.class.css` e mude o `ThemeService`, que hoje coloca `.dark` no body. Ofereça três opções: Claro, Escuro e Automático (segue o sistema), salvas com `@capacitor/preferences`.
   - Remova `--app-gradient-*`, os degradês dos cards, botões e hero, e as sombras grandes do `global.scss` e dos `.page.scss`.
   - Use `@capacitor/status-bar` para deixar a barra de status do Android na cor do topo da tela (azul-marinho no Início, branco ou escuro nas outras, conforme o tema).
5. Textos: corrija todos os acentos da interface ("Início", "Usuários", "Relatórios", "Cartão de crédito", "Dúzia", "Transferência" etc.), nos templates e nas constantes dos models.

## Fase 1 — Estrutura multiplataforma (shell)

- **Web e tablet (≥ 992 px)**: `ion-split-pane` com `ion-menu` sempre visível à esquerda, igual a `web-inicio.html`: fundo `#0B1F3A`, assinatura branca no topo, links Início, Financeiro, Estoque, Movimentações, Relatórios, Usuários; seção "Atalhos" (Escanear produto, Exportar relatório); usuário logado com papel no rodapé. Badge no Financeiro com o número de contas vencidas.
- **Celular (< 992 px)**: `ion-tabs` embaixo com Início, Financeiro, Estoque, Relatórios e **Mais**. A aba "Mais" reúne Usuários, Movimentações, Configurações (tema, notificações), Sobre o app e Sair.
- Barra superior no web: busca global (atalho Ctrl K / Cmd K abre um modal de busca que procura produtos por nome/código/código de barras, lançamentos por descrição e usuários por nome), botão de tema, sino de notificações e botão "Novo lançamento".
- Botão voltar do Android com `@capacitor/app`: fecha modal/sheet aberto, senão volta de página, e no Início pede confirmação para sair.
- `@capacitor/keyboard`: o conteúdo não pode ficar escondido atrás do teclado nos formulários.
- Use `Capacitor.isNativePlatform()` / `Capacitor.getPlatform()` num serviço `PlatformService` para decidir o que é nativo e o que é web. Nada de `if` de plataforma espalhado pelos componentes.

## Fase 2 — Telas redesenhadas

Siga os mockups. Componentes iguais no web e no celular; muda só a disposição.

- **Login e cadastro** (`mobile.html`, primeira tela): assinatura no topo, título "Estoque e finanças do seu negócio no prumo.", campos com ícone, mostrar/ocultar senha, "Manter conectado", "Esqueci a senha" (por enquanto só abre uma mensagem explicando que o administrador redefine a senha), botão azul cheio. No web, o formulário fica num card centralizado de 420 px, com a mesma identidade.
- **Início** (`web-inicio.html` e `mobile.html`):
  - Seletor de período: 7 dias, Este mês, Trimestre, Ano.
  - Saldo do período em destaque (card azul-marinho no web; topo azul-marinho no celular) com variação em relação ao período anterior.
  - Receitas, despesas e valor em estoque.
  - "Fluxo de caixa": barras de receitas (verde) e despesas (azul) dos últimos 6 meses, em SVG, como os gráficos atuais (sem biblioteca nova).
  - "Precisa de atenção": contas vencidas, contas que vencem em 7 dias, produtos abaixo do mínimo; cada item leva para a lista já filtrada.
  - Ações rápidas: Lançamento, Entrada de estoque, Escanear, Exportar.
  - Atividade recente (Fase 3, item 6) e últimos lançamentos (tabela no web, lista no celular).
  - Remova o avatar grande, o "Olá ✨" e os cards de menu com ícone em degradê.
- **Financeiro**: navegação por mês (‹ Dezembro 2026 ›), segmento Tudo/Receitas/Despesas, resumo Entradas/Saídas/Saldo, lista agrupada por data ("Hoje", "Amanhã", data). Cada item: ícone de entrada/saída, descrição, categoria e forma de pagamento, valor e chip de status (Pago verde, Pendente azul, A vencer laranja, Vencido vermelho, Cancelado cinza). No web, tabela com filtros em linha. Deslizar o item no celular (`ion-item-sliding`) mostra "Marcar como pago" e "Excluir". Botão flutuante "+" no celular.
- **Estoque** (`web-estoque.html`): busca por nome/código/código de barras, filtro de categoria, segmento Todos / Abaixo do mínimo / Sem estoque / Inativos, barra de estoque em relação ao mínimo, chip de situação. No celular, lista com os mesmos dados.
- **Produto (detalhe)** (`mobile.html`, quarta tela): foto, chip de situação, código e código de barras, categoria e localização, cards de estoque e preço com margem calculada, botões Entrada e Saída, histórico de movimentações.
- **Relatórios**: mantenha os gráficos que já existem, no novo visual e com a paleta de gráficos do README; adicione o seletor de período e os botões de exportar (Fase 3, item 5).
- **Usuários**: lista com avatar de iniciais, papel e status; no celular fica dentro de "Mais".
- Estados vazios com texto útil e uma ação ("Nenhum produto ainda. Cadastre o primeiro ou escaneie um código de barras.") e skeletons no carregamento.
- Valores em `R$` com `Intl.NumberFormat('pt-BR')` e números tabulares.

## Fase 3 — Novas funcionalidades

Cada item com migration Flyway nova (nunca altere V1 a V3), DTOs, validação, testes de service no backend e tela no frontend. Siga a arquitetura atual (controller → service → repository).

1. **Movimentações de estoque**
   - Tabela `movimentacao_estoque` (produto, tipo ENTRADA/SAIDA/AJUSTE, quantidade, motivo — compra, venda, perda, devolução, inventário —, observação, usuário, data).
   - A quantidade do produto passa a mudar só por movimentação (no cadastro, a quantidade inicial gera uma movimentação de ENTRADA). Saída não pode deixar o estoque negativo.
   - Tela "Movimentações" (lista geral com filtros) e bottom sheet de Entrada/Saída a partir do produto, do leitor e das ações rápidas.
2. **Leitor de código de barras**
   - APK: `@capacitor-mlkit/barcode-scanning` (versão compatível com Capacitor 6), com pedido de permissão de câmera e tela igual ao mockup (moldura, lanterna, fechar).
   - Web: use a `BarcodeDetector` API quando o navegador tiver; senão, campo para digitar o código.
   - Resultado: se o produto existe, abre uma folha com nome, estoque e os botões "Entrada" e "Abrir produto"; se não existe, oferece "Cadastrar produto" com o código preenchido.
3. **Foto do produto**
   - `@capacitor/camera` (tirar foto ou escolher da galeria; no web usa o seletor de arquivo).
   - Backend: upload multipart em `POST /api/produtos/{id}/foto`, só JPEG/PNG/WebP, até 2 MB, redimensionado para no máximo 800 px, salvo em disco numa pasta configurável por variável de ambiente (`UPLOAD_DIR`), servido por endpoint autenticado.
4. **Lançamentos parcelados e recorrentes**
   - No formulário: "Repetir" com as opções Não repete, Parcelado (2 a 48 vezes, divide o valor e gera as datas mês a mês) e Mensal fixo (gera os próximos 12 meses).
   - Colunas `grupo_id`, `parcela_numero` e `parcela_total`; a lista mostra "Parcela 2 de 3". Ao editar ou excluir um item do grupo, perguntar: só este, este e os próximos, ou todos.
   - Job diário (`@Scheduled`) que marca como VENCIDO o lançamento PENDENTE com vencimento anterior a hoje, se isso ainda não for feito em outro lugar.
5. **Exportar e compartilhar**
   - Backend: `GET /api/relatorios/export?formato=csv|pdf&tipo=financeiro|estoque&inicio=&fim=` (CSV em UTF-8 com BOM e `;` para abrir certo no Excel; PDF simples com a assinatura do Prumo no topo, usando OpenPDF).
   - Web: download do arquivo. APK: salvar com `@capacitor/filesystem` e abrir a folha de compartilhar com `@capacitor/share`.
6. **Atividade recente (auditoria leve)**
   - Tabela `atividade` (usuário, ação, entidade, id, descrição curta, data), gravada pelos services em criar/editar/excluir/marcar como pago/movimentar.
   - Card "Atividade recente" no Início e página de histórico com filtro por usuário e período.
7. **Papéis de usuário**
   - Campo `papel` (ADMIN, OPERADOR); o primeiro usuário cadastrado vira ADMIN.
   - OPERADOR não gerencia usuários, não exclui lançamentos pagos e não faz ajuste de inventário. Proteja no backend (Spring Security) e esconda as ações no frontend.
8. **Notificações**
   - Sino no topo com a central de avisos (contas vencidas, a vencer em 7 dias, estoque baixo), com "marcar como lida".
   - APK: `@capacitor/local-notifications` agenda um aviso às 9h do dia anterior ao vencimento de cada conta pendente; reagendar ao criar, editar, pagar ou excluir. Opção para ligar/desligar em Configurações.
   - Web: só a central no sino (sem push).
9. **Conexão e cache**
   - `@capacitor/network`: faixa "Sem conexão. Mostrando os últimos dados salvos." quando cair a internet.
   - Guarde com `@capacitor/preferences` o último resumo do Início e a última lista de produtos, para abrir o app mesmo sem rede (só leitura; criar e editar ficam bloqueados offline com aviso).
10. **Sobre o app** (é um projeto de estudo, então vale mostrar):
    - Tela em "Mais" com a versão do app, a plataforma atual (web, android, ios), se está rodando nativo e a lista de recursos usados (câmera, leitor, notificações, compartilhar, arquivos, rede, preferências), cada um com "disponível nesta plataforma" ou "não disponível".
11. **Toques finais nativos**: `@capacitor/haptics` (já instalado) com vibração leve ao salvar, ao ler um código e ao marcar como pago; puxar para atualizar (`ion-refresher`) nas listas.

## Regras

- Plugins do Capacitor na versão 6, compatíveis com o que já está no `package.json`. Depois de instalar, rode `npx cap sync` e registre no README as permissões novas do Android (câmera, notificações).
- Não mude regras de negócio existentes além do que está descrito aqui. Mantenha a segurança atual (JWT em cookie HttpOnly, CORS, bloqueio de login).
- Tudo em português com acentos. Código seguindo o padrão atual do projeto.
- Acessibilidade: alvos de toque de 44 px, foco visível, `aria-label` nos botões só de ícone, contraste AA nos dois temas.
- Atualize o README com o novo nome, a nova stack de plugins, como gerar ícones e splash e novas capturas de tela (web e celular, claro e escuro) em `docs/screenshots/`.
- Se algo no código atual contradisser este pedido, me pergunte antes de decidir.
- No final, me entregue: o que mudou em cada fase, as migrations criadas, os plugins instalados, o que funciona só no APK e como testar cada funcionalidade no navegador e no celular.
