import { Injectable } from '@angular/core';
import { HttpClient, HttpContext, HttpParams, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DashboardData, PeriodoDashboard } from '../models/relatorio.model';
import { GUARDAR_OFFLINE } from '../utils/http-context';

export type FormatoExportacao = 'csv' | 'pdf';
export type TipoExportacao = 'financeiro' | 'estoque';

@Injectable({ providedIn: 'root' })
export class RelatorioService {

  private readonly apiUrl = `${environment.apiUrl}/relatorios`;

  constructor(private http: HttpClient) {}

  dashboard(periodo: PeriodoDashboard = 'MES'): Observable<DashboardData> {
    return this.http.get<DashboardData>(`${this.apiUrl}/dashboard`, {
      params: { periodo }, context: new HttpContext().set(GUARDAR_OFFLINE, true)
    });
  }

  exportar(formato: FormatoExportacao, tipo: TipoExportacao, inicio?: string, fim?: string): Observable<HttpResponse<Blob>> {
    let params = new HttpParams().set('formato', formato).set('tipo', tipo);
    if (inicio) params = params.set('inicio', inicio);
    if (fim) params = params.set('fim', fim);
    return this.http.get(`${this.apiUrl}/export`, { params, responseType: 'blob', observe: 'response' });
  }
}
