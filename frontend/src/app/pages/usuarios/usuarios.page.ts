import { Component, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, IonIcon, IonContent, IonSearchbar,
  IonFab, IonFabButton, IonRefresher, IonRefresherContent, IonSkeletonText, ModalController
} from '@ionic/angular/standalone';
import { Usuario } from '../../core/models/usuario.model';
import { UsuarioService } from '../../core/services/usuario.service';
import { AuthService } from '../../core/services/auth.service';
import { AcoesService } from '../../core/services/acoes.service';
import { MudancasService } from '../../core/services/mudancas.service';
import { HapticsService } from '../../core/services/haptics.service';
import { diaMes, iniciais, isoDe } from '../../core/utils/formato';
import { UsuarioFormComponent } from './usuario-form/usuario-form.component';

/** Usuários (só administrador): avatar com iniciais, papel e status. */
@Component({
  selector: 'app-usuarios',
  standalone: true,
  templateUrl: './usuarios.page.html',
  styleUrls: ['./usuarios.page.scss'],
  imports: [
    CommonModule,
    IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, IonIcon, IonContent, IonSearchbar,
    IonFab, IonFabButton, IonRefresher, IonRefresherContent, IonSkeletonText
  ]
})
export class UsuariosPage implements OnDestroy {
  private usuarioService = inject(UsuarioService);
  private modal = inject(ModalController);
  private route = inject(ActivatedRoute);
  private haptics = inject(HapticsService);
  auth = inject(AuthService);
  acoes = inject(AcoesService);

  readonly iniciais = iniciais;

  usuarios = signal<Usuario[]>([]);
  carregando = signal(true);
  termo = '';
  pagina = 0;
  ultimaPagina = true;

  private termos = new Subject<string>();
  private subs = new Subscription();

  constructor() {
    this.subs.add(this.route.queryParamMap.subscribe((q) => {
      this.termo = q.get('busca') ?? '';
      this.carregar();
    }));
    this.subs.add(this.termos.pipe(debounceTime(300), distinctUntilChanged()).subscribe((t) => {
      this.termo = t;
      this.carregar();
    }));
    this.subs.add(inject(MudancasService).de('usuarios').subscribe(() => this.carregar()));
  }

  carregar(evento?: CustomEvent, mais = false): void {
    if (!mais) {
      this.pagina = 0;
      if (!evento) this.carregando.set(true);
    }
    // O backend busca por nome OU login com o mesmo termo.
    this.usuarioService.search(this.termo, this.termo, this.pagina, 30).subscribe({
      next: (p) => {
        this.usuarios.set(mais ? [...this.usuarios(), ...p.content] : p.content);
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

  buscar(t: string | null | undefined): void {
    this.termos.next((t ?? '').trim());
  }

  desde(u: Usuario): string {
    return diaMes(isoDe(new Date(u.dataCriacao))) + ' ' + new Date(u.dataCriacao).getFullYear();
  }

  async abrir(usuario: Usuario | null = null): Promise<void> {
    const m = await this.modal.create({ component: UsuarioFormComponent, componentProps: { usuario } });
    await m.present();
    const { data, role } = await m.onWillDismiss();
    if (role === 'saved') {
      this.haptics.sucesso();
      this.acoes.aviso(usuario ? 'Usuário atualizado.' : 'Usuário criado.');
      if (data && (data as Usuario).id === this.auth.currentUser()?.id) this.auth.updateStoredUser(data as Usuario);
    }
  }

  async excluir(u: Usuario, evento: Event): Promise<void> {
    evento.stopPropagation();
    if (!(await this.acoes.confirmar('Excluir usuário?', `${u.nome} perde o acesso ao Prumo. O histórico de atividade continua com o nome dele.`, 'Excluir'))) return;
    this.usuarioService.delete(u.id).subscribe(() => this.acoes.aviso('Usuário excluído.'));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }
}
