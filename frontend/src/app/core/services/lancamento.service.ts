import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/usuario.model';
import { EscopoGrupo, Lancamento, LancamentoRequest, ResumoFinanceiro } from '../models/lancamento.model';
import { MudancasService } from './mudancas.service';

export interface FiltroLancamentos {
  termo?: string;
  tipo?: string;
  status?: string;
  inicio?: string;
  fim?: string;
  page?: number;
  size?: number;
  sort?: string;
}

@Injectable({ providedIn: 'root' })
export class LancamentoService {

  private readonly apiUrl = `${environment.apiUrl}/financeiro`;

  constructor(private http: HttpClient, private mudancas: MudancasService) {}

  search(filtro: FiltroLancamentos): Observable<PageResponse<Lancamento>> {
    let params = new HttpParams()
      .set('page', filtro.page ?? 0)
      .set('size', filtro.size ?? 20)
      .set('sort', filtro.sort ?? 'dataVencimento,asc');
    for (const chave of ['termo', 'tipo', 'status', 'inicio', 'fim'] as const) {
      const valor = filtro[chave];
      if (valor) params = params.set(chave, valor);
    }
    return this.http.get<PageResponse<Lancamento>>(`${this.apiUrl}/lancamentos`, { params });
  }

  resumo(inicio?: string, fim?: string): Observable<ResumoFinanceiro> {
    let params = new HttpParams();
    if (inicio) params = params.set('inicio', inicio);
    if (fim) params = params.set('fim', fim);
    return this.http.get<ResumoFinanceiro>(`${this.apiUrl}/resumo`, { params });
  }

  findById(id: number): Observable<Lancamento> {
    return this.http.get<Lancamento>(`${this.apiUrl}/lancamentos/${id}`);
  }

  create(request: LancamentoRequest): Observable<Lancamento> {
    return this.http.post<Lancamento>(`${this.apiUrl}/lancamentos`, request).pipe(tap(() => this.mudancas.avisar('lancamentos')));
  }

  update(id: number, request: LancamentoRequest, escopo: EscopoGrupo = 'ESTE'): Observable<Lancamento> {
    return this.http.put<Lancamento>(`${this.apiUrl}/lancamentos/${id}`, request, { params: { escopo } })
      .pipe(tap(() => this.mudancas.avisar('lancamentos')));
  }

  pagar(id: number): Observable<Lancamento> {
    return this.http.patch<Lancamento>(`${this.apiUrl}/lancamentos/${id}/pagar`, {})
      .pipe(tap(() => this.mudancas.avisar('lancamentos')));
  }

  delete(id: number, escopo: EscopoGrupo = 'ESTE'): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/lancamentos/${id}`, { params: { escopo } })
      .pipe(tap(() => this.mudancas.avisar('lancamentos')));
  }
}
