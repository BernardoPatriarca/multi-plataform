import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, RegisterRequest } from '../models/auth.model';
import { Usuario } from '../models/usuario.model';
import { CacheOfflineService } from './cache-offline.service';

/**
 * O token JWT nunca fica acessivel via JavaScript: ele viaja em um cookie
 * HttpOnly definido pelo backend (imune a roubo via XSS). Aqui guardamos
 * apenas uma flag de sessao e os dados nao sensiveis do usuario para exibicao.
 *
 * "Manter conectado" desmarcado guarda a flag no sessionStorage: ao fechar o navegador
 * (ou o app) a tela de login volta, mesmo que o cookie ainda não tenha expirado.
 */
const SESSION_KEY = 'prumo_sessao_ativa';
const USER_KEY = 'prumo_usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly apiUrl = `${environment.apiUrl}/auth`;

  currentUser = signal<Usuario | null>(this.readStoredUser());
  isAdmin = computed(() => this.currentUser()?.papel === 'ADMIN');

  constructor(private http: HttpClient) {}

  login(request: LoginRequest, manterConectado = true): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, request).pipe(
      tap((response) => this.setSession(response.usuario, manterConectado))
    );
  }

  register(request: RegisterRequest): Observable<Usuario> {
    return this.http.post<Usuario>(`${this.apiUrl}/register`, request);
  }

  private cache = inject(CacheOfflineService);

  logout(): void {
    this.clearSession();
    this.cache.limpar();
    this.http.post(`${this.apiUrl}/logout`, {}).subscribe({ error: () => undefined });
  }

  isAuthenticated(): boolean {
    return this.storage().getItem(SESSION_KEY) === '1';
  }

  /** Atualiza nome/papel a partir do backend (ex.: sessão salva antes de existir o campo papel). */
  atualizarUsuario(): void {
    if (!this.isAuthenticated()) return;
    this.http.get<Usuario>(`${environment.apiUrl}/usuarios/me`).subscribe({
      next: (usuario) => this.updateStoredUser(usuario),
      error: () => undefined
    });
  }

  updateStoredUser(usuario: Usuario): void {
    this.storage().setItem(USER_KEY, JSON.stringify(usuario));
    this.currentUser.set(usuario);
  }

  private storage(): Storage {
    return sessionStorage.getItem(SESSION_KEY) === '1' ? sessionStorage : localStorage;
  }

  private setSession(usuario: Usuario, manterConectado: boolean): void {
    this.clearSession();
    const storage = manterConectado ? localStorage : sessionStorage;
    storage.setItem(SESSION_KEY, '1');
    storage.setItem(USER_KEY, JSON.stringify(usuario));
    this.currentUser.set(usuario);
  }

  private clearSession(): void {
    for (const storage of [localStorage, sessionStorage]) {
      storage.removeItem(SESSION_KEY);
      storage.removeItem(USER_KEY);
    }
    this.currentUser.set(null);
  }

  private readStoredUser(): Usuario | null {
    const raw = this.storage().getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as Usuario) : null;
  }
}
