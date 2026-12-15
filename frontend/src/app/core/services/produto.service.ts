import { Injectable } from '@angular/core';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/usuario.model';
import { Produto, ProdutoContagem, ProdutoRequest, SituacaoFiltro } from '../models/produto.model';
import { GUARDAR_OFFLINE, SEM_TOAST_DE_ERRO } from '../utils/http-context';
import { MudancasService } from './mudancas.service';

@Injectable({ providedIn: 'root' })
export class ProdutoService {

  private readonly apiUrl = `${environment.apiUrl}/produtos`;

  constructor(private http: HttpClient, private mudancas: MudancasService) {}

  search(termo: string, categoria: string, situacao: SituacaoFiltro, page: number, size: number): Observable<PageResponse<Produto>> {
    let params = new HttpParams().set('page', page).set('size', size).set('sort', 'nome');
    if (termo) params = params.set('termo', termo);
    if (categoria) params = params.set('categoria', categoria);
    if (situacao) params = params.set('situacao', situacao);
    // A primeira página sem filtros fica guardada para consulta sem conexão.
    const guardar = !termo && !categoria && !situacao && page === 0;
    return this.http.get<PageResponse<Produto>>(this.apiUrl, {
      params, context: new HttpContext().set(GUARDAR_OFFLINE, guardar)
    });
  }

  contagem(): Observable<ProdutoContagem> {
    return this.http.get<ProdutoContagem>(`${this.apiUrl}/contagem`, { context: new HttpContext().set(GUARDAR_OFFLINE, true) });
  }

  categorias(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/categorias`, { context: new HttpContext().set(GUARDAR_OFFLINE, true) });
  }

  /** Busca pelo código lido no leitor (código de barras ou código interno). 404 = não cadastrado. */
  leitura(codigo: string): Observable<Produto> {
    return this.http.get<Produto>(`${this.apiUrl}/leitura`, {
      params: { codigo }, context: new HttpContext().set(SEM_TOAST_DE_ERRO, true)
    });
  }

  findById(id: number): Observable<Produto> {
    return this.http.get<Produto>(`${this.apiUrl}/${id}`);
  }

  create(request: ProdutoRequest): Observable<Produto> {
    return this.http.post<Produto>(this.apiUrl, request).pipe(tap(() => this.mudancas.avisar('produtos')));
  }

  update(id: number, request: ProdutoRequest): Observable<Produto> {
    return this.http.put<Produto>(`${this.apiUrl}/${id}`, request).pipe(tap(() => this.mudancas.avisar('produtos')));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(tap(() => this.mudancas.avisar('produtos')));
  }

  /** A foto é servida só para usuário autenticado (cookie), então vem como blob e vira object URL. */
  foto(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/foto`, {
      responseType: 'blob', context: new HttpContext().set(SEM_TOAST_DE_ERRO, true)
    });
  }

  enviarFoto(id: number, arquivo: Blob, nome: string): Observable<string> {
    const form = new FormData();
    form.append('arquivo', arquivo, nome);
    return this.http.post<{ fotoAtualizadaEm: string }>(`${this.apiUrl}/${id}/foto`, form).pipe(
      map((r) => r.fotoAtualizadaEm),
      tap(() => this.mudancas.avisar('produtos'))
    );
  }

  removerFoto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/foto`).pipe(tap(() => this.mudancas.avisar('produtos')));
  }
}
