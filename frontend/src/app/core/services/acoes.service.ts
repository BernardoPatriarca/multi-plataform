import { Injectable, inject } from '@angular/core';
import { AlertController, ModalController, ToastController } from '@ionic/angular/standalone';
import { Lancamento, EscopoGrupo } from '../models/lancamento.model';
import { Produto } from '../models/produto.model';
import { TipoMovimentacao } from '../models/movimentacao.model';
import { HapticsService } from './haptics.service';

/** Telas de largura de celular abrem as janelas como folha (bottom sheet). */
const ehCelular = () => window.matchMedia('(max-width: 767.98px)').matches;

/**
 * Ações que aparecem em vários lugares (topo da web, menu, atalhos do Início, leitor de código)
 * abrem sempre pela mesma porta. Os componentes são carregados sob demanda.
 */
@Injectable({ providedIn: 'root' })
export class AcoesService {
  private modal = inject(ModalController);
  private alert = inject(AlertController);
  private toast = inject(ToastController);
  private haptics = inject(HapticsService);

  async novoLancamento(lancamento: Lancamento | null = null, escopo: EscopoGrupo = 'ESTE'): Promise<Lancamento | null> {
    const { LancamentoFormComponent } = await import('../../pages/financeiro/lancamento-form/lancamento-form.component');
    const m = await this.modal.create({ component: LancamentoFormComponent, componentProps: { lancamento, escopo } });
    await m.present();
    const { data, role } = await m.onWillDismiss();
    if (role === 'saved') {
      this.haptics.sucesso();
      this.aviso(lancamento ? 'Lançamento atualizado.' : 'Lançamento salvo.');
      return data as Lancamento;
    }
    return null;
  }

  async movimentar(produto: Produto | null = null, tipo: TipoMovimentacao = 'ENTRADA'): Promise<boolean> {
    const { MovimentacaoSheetComponent } = await import('../../shared/components/movimentacao-sheet/movimentacao-sheet.component');
    const m = await this.modal.create({
      component: MovimentacaoSheetComponent,
      componentProps: { produto, tipo },
      ...(ehCelular() ? { breakpoints: [0, 1], initialBreakpoint: 1, cssClass: 'folha-auto' } : { cssClass: 'janela-auto' })
    });
    await m.present();
    const { role } = await m.onWillDismiss();
    if (role === 'saved') {
      this.haptics.sucesso();
      this.aviso('Movimentação registrada.');
      return true;
    }
    return false;
  }

  async novoProduto(codigoBarras?: string): Promise<Produto | null> {
    const { ProdutoFormComponent } = await import('../../pages/estoque/produto-form/produto-form.component');
    const m = await this.modal.create({ component: ProdutoFormComponent, componentProps: { produto: null, codigoBarras } });
    await m.present();
    const { data, role } = await m.onWillDismiss();
    if (role === 'saved') {
      this.haptics.sucesso();
      this.aviso('Produto cadastrado.');
      return data as Produto;
    }
    return null;
  }

  async escanear(): Promise<void> {
    const { LeitorComponent } = await import('../../shared/components/leitor/leitor.component');
    const m = await this.modal.create({ component: LeitorComponent, cssClass: 'modal-leitor' });
    await m.present();
  }

  async exportar(tipo: 'financeiro' | 'estoque' = 'financeiro'): Promise<void> {
    const { ExportarComponent } = await import('../../shared/components/exportar/exportar.component');
    const m = await this.modal.create({
      component: ExportarComponent,
      componentProps: { tipo },
      ...(ehCelular() ? { breakpoints: [0, 1], initialBreakpoint: 1, cssClass: 'folha-auto' } : { cssClass: 'janela-auto' })
    });
    await m.present();
  }

  async buscar(): Promise<void> {
    if (await this.modal.getTop()) return;
    const { BuscaGlobalComponent } = await import('../../shared/components/busca-global/busca-global.component');
    const m = await this.modal.create({ component: BuscaGlobalComponent, cssClass: 'modal-busca' });
    await m.present();
  }

  async notificacoes(): Promise<void> {
    const { NotificacoesComponent } = await import('../../shared/components/notificacoes/notificacoes.component');
    const m = await this.modal.create({
      component: NotificacoesComponent,
      ...(ehCelular() ? { breakpoints: [0, 0.75, 1], initialBreakpoint: 0.75 } : { cssClass: 'janela-lateral' })
    });
    await m.present();
  }

  /** Pergunta o alcance da ação num lançamento parcelado/recorrente. null = cancelou. */
  async escolherEscopo(acao: 'editar' | 'excluir', l: Lancamento): Promise<EscopoGrupo | null> {
    if (!l.grupoId) {
      if (acao === 'editar') return 'ESTE';
      return (await this.confirmar('Excluir lançamento?', `"${l.descricao}" será excluído.`, 'Excluir')) ? 'ESTE' : null;
    }
    const verbo = acao === 'editar' ? 'Editar' : 'Excluir';
    const alerta = await this.alert.create({
      header: `${verbo} ${l.recorrencia === 'MENSAL' ? 'lançamento recorrente' : 'parcela'}`,
      message: l.parcelaTotal ? `Parcela ${l.parcelaNumero} de ${l.parcelaTotal} · ${l.descricao}` : l.descricao,
      inputs: [
        { type: 'radio', label: 'Só este', value: 'ESTE', checked: true },
        { type: 'radio', label: 'Este e os próximos', value: 'PROXIMOS' },
        { type: 'radio', label: 'Todos', value: 'TODOS' }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: verbo, role: 'confirm', cssClass: acao === 'excluir' ? 'botao-perigo' : '' }
      ]
    });
    await alerta.present();
    const { data, role } = await alerta.onDidDismiss();
    return role === 'confirm' ? (data?.values as EscopoGrupo) ?? 'ESTE' : null;
  }

  async confirmar(titulo: string, mensagem: string, botao: string): Promise<boolean> {
    const alerta = await this.alert.create({
      header: titulo,
      message: mensagem,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: botao, role: 'confirm', cssClass: 'botao-perigo' }
      ]
    });
    await alerta.present();
    const { role } = await alerta.onDidDismiss();
    return role === 'confirm';
  }

  async aviso(mensagem: string, cor: 'success' | 'danger' | 'warning' | 'dark' = 'dark'): Promise<void> {
    const t = await this.toast.create({ message: mensagem, duration: 2200, position: 'bottom', color: cor });
    await t.present();
  }
}
