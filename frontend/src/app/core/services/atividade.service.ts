import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/usuario.model';
import { Atividade } from '../models/atividade.model';

@Injectable({ providedIn: 'root' })
export class AtividadeService {

  private readonly apiUrl = `${environment.apiUrl}/atividades`;

  constructor(private http: HttpClient) {}

  search(filtro: { usuarioId?: number; inicio?: string; fim?: string; page?: number; size?: number }): Observable<PageResponse<Atividade>> {
    let params = new HttpParams().set('page', filtro.page ?? 0).set('size', filtro.size ?? 20);
    if (filtro.usuarioId) params = params.set('usuarioId', filtro.usuarioId);
    if (filtro.inicio) params = params.set('inicio', filtro.inicio);
    if (filtro.fim) params = params.set('fim', filtro.fim);
    return this.http.get<PageResponse<Atividade>>(this.apiUrl, { params });
  }
}
