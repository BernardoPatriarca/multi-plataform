import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

const page = {
  home: () => import('./pages/home/home.page').then((m) => m.HomePage),
  atividade: () => import('./pages/atividade/atividade.page').then((m) => m.AtividadePage),
  movimentacoes: () => import('./pages/movimentacoes/movimentacoes.page').then((m) => m.MovimentacoesPage)
};

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage)
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register/register.page').then((m) => m.RegisterPage)
  },
  {
    // Shell: menu lateral (≥992px) + abas embaixo (celular). Cada aba tem a própria pilha de telas.
    path: 'tabs',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/tabs/tabs.page').then((m) => m.TabsPage),
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', loadComponent: page.home },
      { path: 'home/atividade', loadComponent: page.atividade },
      {
        path: 'financeiro',
        loadComponent: () => import('./pages/financeiro/financeiro.page').then((m) => m.FinanceiroPage)
      },
      {
        path: 'estoque',
        loadComponent: () => import('./pages/estoque/estoque.page').then((m) => m.EstoquePage)
      },
      {
        path: 'estoque/produto/:id',
        loadComponent: () => import('./pages/produto-detalhe/produto-detalhe.page').then((m) => m.ProdutoDetalhePage)
      },
      {
        path: 'relatorios',
        loadComponent: () => import('./pages/relatorios/relatorios.page').then((m) => m.RelatoriosPage)
      },
      {
        path: 'mais',
        loadComponent: () => import('./pages/mais/mais.page').then((m) => m.MaisPage)
      },
      {
        path: 'mais/usuarios',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/usuarios/usuarios.page').then((m) => m.UsuariosPage)
      },
      { path: 'mais/movimentacoes', loadComponent: page.movimentacoes },
      { path: 'mais/atividade', loadComponent: page.atividade },
      {
        path: 'mais/configuracoes',
        loadComponent: () => import('./pages/configuracoes/configuracoes.page').then((m) => m.ConfiguracoesPage)
      },
      {
        path: 'mais/sobre',
        loadComponent: () => import('./pages/sobre/sobre.page').then((m) => m.SobrePage)
      },
      // Endereços antigos
      { path: 'usuarios', redirectTo: 'mais/usuarios', pathMatch: 'full' }
    ]
  },
  { path: '**', redirectTo: 'login' }
];
