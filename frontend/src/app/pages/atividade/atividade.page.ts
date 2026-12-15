import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, IonIcon, IonContent,
  IonRefresher, IonRefresherContent, IonSkeletonText, IonSelect, IonSelectOption
} from '@ionic/angular/standalone';
import { Atividade } from '../../core/models/atividade.model';
import { Usuario } from '../../core/models/usuario.model';
import { AtividadeService } from '../../core/services/atividade.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { AuthService } from '../../core/services/auth.service';
import { dataLocal, diaMes, diaRelativo, isoDe } from '../../core/utils/formato';

interface GrupoAtividade {
  rotulo: string;
  itens: Atividade[];
}

/** Histórico do que foi criado, editado, excluído, pago ou movimentado, filtrável por usuário e período. */
@Component({
  selector: 'app-atividade',
  standalone: true,
  templateUrl: './atividade.page.html',
  styleUrls: ['./atividade.page.scss'],
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, IonIcon, IonContent,
    IonRefresher, IonRefresherContent, IonSkeletonText, IonSelect, IonSelectOption
  ]
})
export class AtividadePage implements OnInit {
  private atividadeService = inject(AtividadeService);
  private usuarioService = inject(UsuarioService);
  auth = inject(AuthService);

  itens = signal<Atividade[]>([]);
  usuarios = signal<Usuario[]>([]);
  carregando = signal(true);
  usuarioId = 0;
  inicio = '';
  fim = '';
  pagina = 0;
  ultimaPagina = true;

  ngOnInit(): void {
    if (this.auth.isAdmin()) {
      this.usuarioService.search('', '', 0, 100).subscribe({ next: (p) => this.usuarios.set(p.content), error: () => undefined });
    }
  }

  ionViewWillEnter(): void {
    this.carregar();
  }

  get grupos(): GrupoAtividade[] {
    const mapa = new Map<string, Atividade[]>();
    for (const a of this.itens()) {
      const dia = isoDe(new Date(a.data));
      if (!mapa.has(dia)) mapa.set(dia, []);
      mapa.get(dia)!.push(a);
    }
    return [...mapa.entries()].map(([dia, itens]) => {
      const rel = diaRelativo(dia);
      return { rotulo: rel === diaMes(dia) ? `${rel} ${dataLocal(dia).getFullYear()}` : `${rel}, ${diaMes(dia)}`, itens };
    });
  }

  hora(a: Atividade): string {
    const d = new Date(a.data);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  icone(a: Atividade): { nome: string; classe: string } {
    switch (a.acao) {
      case 'PAGAR': return { nome: 'checkmark-outline', classe: 'info' };
      case 'EXCLUIR': return { nome: 'trash-outline', classe: 'perigo' };
      case 'CRIAR': return { nome: 'add-outline', classe: 'neutro' };
      case 'EDITAR': return { nome: 'create-outline', classe: 'neutro' };
      default:
        return a.descricao.startsWith('Entrada') ? { nome: 'prumo-entrada', classe: 'entrada' }
          : a.descricao.startsWith('Saída') ? { nome: 'prumo-saida', classe: 'saida' } : { nome: 'prumo-movimentar', classe: 'neutro' };
    }
  }

  carregar(evento?: CustomEvent, mais = false): void {
    if (!mais) {
      this.pagina = 0;
      if (!evento) this.carregando.set(true);
    }
    this.atividadeService.search({
      usuarioId: this.usuarioId || undefined, inicio: this.inicio || undefined, fim: this.fim || undefined,
      page: this.pagina, size: 40
    }).subscribe({
      next: (p) => {
        this.itens.set(mais ? [...this.itens(), ...p.content] : p.content);
        this.ultimaPagina = p.last;
        this.carregando.set(false);
        (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: () => {
        this.carregando.set(false);
        (evento?.target as HTMLIonRefresherElement | undefined)?.complete();
      }
    });
  }

  carregarMais(): void {
    this.pagina++;
    this.carregar(undefined, true);
  }
}
