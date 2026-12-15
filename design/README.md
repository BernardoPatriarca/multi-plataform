# Design — Prumo

Nova identidade do sistema de gestão (Ionic + Angular + Capacitor no frontend, Spring Boot no backend). O app passa a se chamar **Prumo**: gestão de estoque e finanças para pequenos negócios, no navegador e no celular.

Prumo é o fio com peso que o pedreiro usa para deixar a parede reta. A marca diz “seu negócio no prumo”: em ordem, conferido, equilibrado. O nome segue a mesma família dos outros projetos pessoais (Lastro, Trilho, Fôlego).

Abra `mockups/marca.html` no navegador para ver o guia. As telas ficam em `mockups/` e as capturas em `mockups/screenshots/`. O pedido completo para o Claude Code está em `prompt-claude-code.md`.

## Estrutura

```
design/
├── README.md
├── prompt-claude-code.md     pedido completo (design + novas funcionalidades)
├── logo/
│   ├── prumo-assinatura.svg          ícone + nome (principal)
│   ├── prumo-assinatura-branca.svg   para fundo azul-marinho
│   ├── prumo-wordmark.svg / -branco  só o nome
│   ├── prumo-icone.svg               ícone com fundo azul-marinho
│   ├── prumo-icone-azul.svg          variação com fundo azul
│   └── prumo-simbolo.svg / -branco   símbolo sem fundo
├── favicon/                  favicon.ico, favicon.svg, PNGs 16/32/192/512, apple-touch-icon, site.webmanifest
├── app-icon/                 fontes para o @capacitor/assets (ícone Android/iOS e splash)
│   ├── icon-only.png         1024, fundo cheio
│   ├── icon-foreground.png   1024, símbolo na área segura (ícone adaptativo)
│   ├── icon-background.png   1024, azul-marinho
│   ├── splash.png            2732, claro
│   └── splash-dark.png       2732, escuro
├── tokens/
│   ├── variables.scss        tema do Ionic (claro + .ion-palette-dark)
│   └── tokens.css            tokens da interface (cores, tipografia, espaço, raio)
└── mockups/
    ├── marca.html            guia da marca
    ├── web-inicio.html       web: menu lateral + painel
    ├── web-estoque.html      web: lista de produtos
    ├── mobile.html           celular: login, início, financeiro, produto, leitor, tema escuro
    ├── mockup.css
    └── screenshots/
```

## Logo

- **Símbolo**: um “P” firme com o fio de prumo descendo do arco até um peso verde. O peso é o único verde da marca.
- **Assinatura**: símbolo + “prumo” em Manrope 800, minúsculo. As letras estão em contorno no SVG.
- No menu lateral (web) e no topo do Início (celular) vai a assinatura branca sobre azul-marinho. Na aba do navegador, no ícone do app e na splash vai o símbolo.
- Mínimo: assinatura com 24 px de altura; ícone com 16 px.
- Não usar degradê, sombra, brilho, contorno, inclinação, nem separar o fio do “P”.

## Paleta

| Papel | Claro | Escuro |
|---|---|---|
| Azul-marinho (marca, menu, saldo) | `#0B1F3A` | `#0B1F3A` |
| Azul Prumo (ação principal) | `#1E5BD8` | `#4C86F0` |
| Azul claro (fundos de destaque) | `#E6EEFC` | `#16274A` |
| Verde prumo (peso do logo, gráficos) | `#12A877` | `#2DC28E` |
| Receita / pago | `#0B8A61` | `#39D29C` |
| Despesa (ícone) | `#C2410C` | `#F28B57` |
| Atenção (a vencer, estoque baixo) | `#B45309` | `#F2B04B` |
| Erro (vencido, excluir) | `#C62828` | `#F26B6B` |
| Fundo | `#F5F7FA` | `#0B1220` |
| Superfície | `#FFFFFF` | `#111A2B` |
| Borda | `#E2E8F0` | `#22304A` |
| Texto | `#0F1A2B` | `#EEF3FA` |
| Texto de apoio | `#64748B` | `#93A3BC` |

Regras:
- Um único azul de ação por tela.
- Verde e laranja só com significado (entrada e saída). Valor de despesa fica em texto escuro; vermelho é só para atraso ou erro.
- Gráficos: receitas em verde, despesas em azul, depois `#0B1F3A`, `#6E93E8`, `#7FD1B4`, `#94A3B8`.

## Tipografia

- **Manrope 800**: logo, título de página e valores em destaque (saldo, KPIs).
- **Inter 400–700**: todo o resto. Valores com `font-variant-numeric: tabular-nums`.
- Remover a Poppins.

## Layout

- **Web (≥ 992 px)**: menu lateral azul-marinho fixo (Início, Financeiro, Estoque, Movimentações, Relatórios, Usuários + atalhos), barra superior com busca global (Ctrl K), tema, notificações e “Novo lançamento”.
- **Celular**: abas embaixo (Início, Financeiro, Estoque, Relatórios, Mais). Usuários e configurações vão para “Mais”. Botão flutuante para criar nas listas.
- **Início**: saldo do mês em destaque, receitas, despesas, valor em estoque, fluxo de caixa, “Precisa de atenção”, ações rápidas e atividade recente.
- Mesmos componentes nos dois tamanhos; muda só a disposição.

## O que sai

- Degradês roxo/azul/ciano (`--app-gradient-*`), ícones com degradê nos cards, o brilho do favicon e o “✨” da saudação.
- Textos sem acento (“Inicio”, “Usuarios”, “Relatorios”, “Cartao de credito”).
- O nome genérico “Sistema”.
