import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse, Usuario, UsuarioRequest } from '../models/usuario.model';
import { MudancasService } from './mudancas.service';

@Injectable({ providedIn: 'root' })
export class UsuarioService {

  private readonly apiUrl = `${environment.apiUrl}/usuarios`;

  constructor(private http: HttpClient, private mudancas: MudancasService) {}

  search(nome: string, login: string, page: number, size: number): Observable<PageResponse<Usuario>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);

    if (nome) {
      params = params.set('nome', nome);
    }
    if (login) {
      params = params.set('login', login);
    }

    return this.http.get<PageResponse<Usuario>>(this.apiUrl, { params });
  }

  findById(id: number): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/${id}`);
  }

  me(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/me`);
  }

  create(request: UsuarioRequest): Observable<Usuario> {
    return this.http.post<Usuario>(this.apiUrl, request).pipe(tap(() => this.mudancas.avisar('usuarios')));
  }

  update(id: number, request: UsuarioRequest): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.apiUrl}/${id}`, request).pipe(tap(() => this.mudancas.avisar('usuarios')));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(tap(() => this.mudancas.avisar('usuarios')));
  }
}
