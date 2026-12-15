import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Preferences } from '@capacitor/preferences';
import { LocalNotifications } from '@capacitor/local-notifications';
import { environment } from '../../../environments/environment';
import { Notificacao } from '../models/notificacao.model';
import { brl, dataLocal, hojeIso, isoDe } from '../utils/formato';
import { LancamentoService } from './lancamento.service';
import { MudancasService } from './mudancas.service';
import { PlatformService } from './platform.service';

const CHAVE_LIDAS = 'prumo_notificacoes_lidas';
const CHAVE_LEMBRETES = 'prumo_lembretes_vencimento';
/** Até quantos dias à frente agendamos lembretes locais. */
const JANELA_LEMBRETES = 60;

/**
 * Central do sino (vencidas, a vencer em 7 dias, estoque baixo) com "marcar como lida",
 * e no APK lembretes locais às 9h do dia anterior ao vencimento de cada conta pendente.
 */
@Injectable({ providedIn: 'root' })
export class NotificacaoService {
  private http = inject(HttpClient);
  private platform = inject(PlatformService);
  private lancamentoService = inject(LancamentoService);

  private readonly todas = signal<Notificacao[]>([]);
  private readonly lidas = signal<Set<string>>(new Set());
  readonly lembretesAtivos = signal(true);

  readonly itens = computed(() => this.todas().map((n) => ({ ...n, lida: this.lidas().has(n.id) })));
  readonly naoLidas = computed(() => this.itens().filter((n) => !n.lida).length);
  /** Badge do Financeiro: contas vencidas. */
  readonly vencidas = computed(() => this.todas().filter((n) => n.tipo === 'VENCIDO').length);

  constructor() {
    inject(MudancasService).de('lancamentos', 'produtos').subscribe((area) => {
      this.carregar();
      if (area === 'lancamentos') this.reagendarLembretes();
    });
  }

  async init(): Promise<void> {
    const [lidas, lembretes] = await Promise.all([
      Preferences.get({ key: CHAVE_LIDAS }),
      Preferences.get({ key: CHAVE_LEMBRETES })
    ]);
    this.lidas.set(new Set(lidas.value ? (JSON.parse(lidas.value) as string[]) : []));
    this.lembretesAtivos.set(lembretes.value !== 'false');
  }

  carregar(): void {
    this.http.get<Notificacao[]>(`${environment.apiUrl}/notificacoes`).subscribe({
      next: (lista) => {
        this.todas.set(lista);
        // Esquece as lidas que já não existem (conta paga, estoque reposto).
        const ids = new Set(lista.map((n) => n.id));
        const lidas = [...this.lidas()].filter((id) => ids.has(id));
        if (lidas.length !== this.lidas().size) this.salvarLidas(new Set(lidas));
      },
      error: () => undefined
    });
  }

  marcarComoLida(id: string): void {
    const lidas = new Set(this.lidas());
    lidas.add(id);
    this.salvarLidas(lidas);
  }

  marcarTodasComoLidas(): void {
    this.salvarLidas(new Set(this.todas().map((n) => n.id)));
  }

  limpar(): void {
    this.todas.set([]);
  }

  async setLembretes(ativo: boolean): Promise<boolean> {
    if (ativo && this.platform.nativo) {
      const permissao = await LocalNotifications.requestPermissions();
      if (permissao.display !== 'granted') {
        this.lembretesAtivos.set(false);
        await Preferences.set({ key: CHAVE_LEMBRETES, value: 'false' });
        return false;
      }
    }
    this.lembretesAtivos.set(ativo);
    await Preferences.set({ key: CHAVE_LEMBRETES, value: String(ativo) });
    await this.reagendarLembretes();
    return true;
  }

  /** Recria os lembretes locais a partir das contas pendentes (após criar, editar, pagar ou excluir). */
  async reagendarLembretes(): Promise<void> {
    if (!this.platform.nativo) return;
    try {
      const pendentes = await LocalNotifications.getPending();
      if (pendentes.notifications.length) {
        await LocalNotifications.cancel({ notifications: pendentes.notifications.map((n) => ({ id: n.id })) });
      }
      if (!this.lembretesAtivos()) return;

      const permissao = await LocalNotifications.checkPermissions();
      if (permissao.display !== 'granted') {
        const pedido = await LocalNotifications.requestPermissions();
        if (pedido.display !== 'granted') return;
      }

      const fim = new Date();
      fim.setDate(fim.getDate() + JANELA_LEMBRETES);
      const pagina = await firstValueFrom(this.lancamentoService.search({
        status: 'PENDENTE', inicio: hojeIso(), fim: isoDe(fim), size: 200
      }));

      const agora = Date.now();
      const notificacoes = pagina.content
        .filter((l) => !!l.dataVencimento)
        .map((l) => {
          const quando = dataLocal(l.dataVencimento!);
          quando.setDate(quando.getDate() - 1);
          quando.setHours(9, 0, 0, 0);
          const tipo = l.tipo === 'RECEITA' ? 'A receber' : 'A pagar';
          return {
            id: l.id,
            title: `Vence amanhã: ${l.descricao}`,
            body: `${tipo} ${brl(l.valor)}`,
            schedule: { at: quando, allowWhileIdle: true },
            extra: { lancamentoId: l.id }
          };
        })
        .filter((n) => n.schedule.at.getTime() > agora);

      if (notificacoes.length) await LocalNotifications.schedule({ notifications: notificacoes });
    } catch {
      // Sem permissão ou plugin indisponível: o sino continua funcionando.
    }
  }

  private salvarLidas(lidas: Set<string>): void {
    this.lidas.set(lidas);
    Preferences.set({ key: CHAVE_LIDAS, value: JSON.stringify([...lidas]) });
  }
}
