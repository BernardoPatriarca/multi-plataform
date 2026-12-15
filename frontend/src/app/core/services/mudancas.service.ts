import { Injectable } from '@angular/core';
import { Subject, filter } from 'rxjs';

export type AreaAlterada = 'lancamentos' | 'produtos' | 'usuarios';

/**
 * Avisa as telas abertas de que algo mudou (ex.: lançamento criado pelo botão do topo
 * enquanto o Financeiro está aberto), para recarregarem sem depender de navegação.
 */
@Injectable({ providedIn: 'root' })
export class MudancasService {
  private readonly eventos = new Subject<AreaAlterada>();

  avisar(area: AreaAlterada): void {
    this.eventos.next(area);
  }

  de(...areas: AreaAlterada[]) {
    return this.eventos.pipe(filter((a) => areas.includes(a)));
  }
}
