import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/usuario.model';
import { Movimentacao, MovimentacaoRequest } from '../models/movimentacao.model';
import { MudancasService } from './mudancas.service';

export interface FiltroMovimentacoes {
  produtoId?: number;
  tipo?: string;
  termo?: string;
  inicio?: string;
  fim?: string;
  page?: number;
  size?: number;
}

@Injectable({ providedIn: 'root' })
export class MovimentacaoService {

  private readonly apiUrl = `${environment.apiUrl}/movimentacoes`;

  constructor(private http: HttpClient, private mudancas: MudancasService) {}

  search(filtro: FiltroMovimentacoes): Observable<PageResponse<Movimentacao>> {
    let params = new HttpParams().set('page', filtro.page ?? 0).set('size', filtro.size ?? 20);
    if (filtro.produtoId) params = params.set('produtoId', filtro.produtoId);
    for (const chave of ['tipo', 'termo', 'inicio', 'fim'] as const) {
      const valor = filtro[chave];
      if (valor) params = params.set(chave, valor);
    }
    return this.http.get<PageResponse<Movimentacao>>(this.apiUrl, { params });
  }

  registrar(request: MovimentacaoRequest): Observable<Movimentacao> {
    return this.http.post<Movimentacao>(this.apiUrl, request).pipe(tap(() => this.mudancas.avisar('produtos')));
  }
}
