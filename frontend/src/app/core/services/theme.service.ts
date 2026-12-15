import { Injectable, inject, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { StatusBar, Style } from '@capacitor/status-bar';
import { PlatformService } from './platform.service';

export type ModoTema = 'light' | 'dark' | 'system';

/** Superfície que fica atrás da barra de status: azul-marinho (Início) ou a barra comum. */
export type TopoTela = 'marca' | 'superficie';

const THEME_KEY = 'prumo_theme';
const DARK_CLASS = 'ion-palette-dark';

const COR_MARINHO = '#0B1F3A';
const COR_SUPERFICIE_CLARA = '#FFFFFF';
const COR_SUPERFICIE_ESCURA = '#111A2B';

export const OPCOES_TEMA: { value: ModoTema; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
  { value: 'system', label: 'Automático' }
];

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private platform = inject(PlatformService);
  private media = window.matchMedia?.('(prefers-color-scheme: dark)');
  private topo: TopoTela = 'superficie';

  modo = signal<ModoTema>('system');
  isDark = signal<boolean>(false);

  async init(): Promise<void> {
    // Aplica o tema do sistema já no início para evitar um clarão até ler a preferência salva.
    this.aplicar();
    this.media?.addEventListener('change', () => {
      if (this.modo() === 'system') {
        this.aplicar();
      }
    });

    const { value } = await Preferences.get({ key: THEME_KEY });
    if (value === 'light' || value === 'dark' || value === 'system') {
      this.modo.set(value);
      this.aplicar();
    }
  }

  async setModo(modo: ModoTema): Promise<void> {
    this.modo.set(modo);
    this.aplicar();
    await Preferences.set({ key: THEME_KEY, value: modo });
  }

  /** Alterna entre claro e escuro (atalho do botão da barra superior). */
  toggle(): Promise<void> {
    return this.setModo(this.isDark() ? 'light' : 'dark');
  }

  /** Informa qual topo a tela atual usa, para pintar a barra de status do Android. */
  setTopo(topo: TopoTela): void {
    this.topo = topo;
    this.atualizarBarraStatus();
  }

  private aplicar(): void {
    const modo = this.modo();
    const dark = modo === 'dark' || (modo === 'system' && (this.media?.matches ?? false));
    this.isDark.set(dark);
    document.documentElement.classList.toggle(DARK_CLASS, dark);
    this.atualizarBarraStatus();
  }

  private atualizarBarraStatus(): void {
    const cor = this.topo === 'marca'
      ? COR_MARINHO
      : this.isDark() ? COR_SUPERFICIE_ESCURA : COR_SUPERFICIE_CLARA;
    const textoClaro = this.topo === 'marca' || this.isDark();

    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', cor);

    if (!this.platform.nativo || !this.platform.pluginDisponivel('StatusBar')) {
      return;
    }
    // Style.Dark = ícones claros (para fundo escuro); Style.Light = ícones escuros.
    StatusBar.setStyle({ style: textoClaro ? Style.Dark : Style.Light }).catch(() => undefined);
    if (this.platform.android) {
      StatusBar.setBackgroundColor({ color: cor }).catch(() => undefined);
    }
  }
}
