import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { ToastController } from '@ionic/angular/standalone';
import { catchError, from, of, switchMap, tap, throwError } from 'rxjs';
import { CacheOfflineService } from '../services/cache-offline.service';
import { NetworkService } from '../services/network.service';
import { GUARDAR_OFFLINE } from '../utils/http-context';

/**
 * Sem conexão o app fica só leitura: alterações são barradas com aviso e as leituras
 * marcadas com GUARDAR_OFFLINE (Início, produtos) respondem com os últimos dados salvos.
 */
export const offlineInterceptor: HttpInterceptorFn = (req, next) => {
  const network = inject(NetworkService);
  const cache = inject(CacheOfflineService);
  const toast = inject(ToastController);

  const leitura = req.method === 'GET';
  if (!leitura && !network.online() && !req.url.includes('/auth/')) {
    toast.create({
      message: 'Sem conexão. Alterações ficam disponíveis quando a internet voltar.',
      duration: 3000, color: 'warning', position: 'top'
    }).then((t) => t.present());
    return throwError(() => new HttpErrorResponse({ status: 0, statusText: 'Offline', url: req.url }));
  }

  if (!leitura || !req.context.get(GUARDAR_OFFLINE)) {
    return next(req);
  }

  const chave = req.urlWithParams;
  return next(req).pipe(
    tap((evento) => {
      if (evento instanceof HttpResponse) cache.guardar(chave, evento.body);
    }),
    catchError((erro: HttpErrorResponse) => {
      if (erro.status !== 0) return throwError(() => erro);
      return from(cache.ler(chave)).pipe(
        switchMap((corpo) => (corpo === null ? throwError(() => erro) : of(new HttpResponse({ body: corpo, status: 200, url: req.url }))))
      );
    })
  );
};
