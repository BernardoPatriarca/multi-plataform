import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular/standalone';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { SEM_TOAST_DE_ERRO } from '../utils/http-context';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authService = inject(AuthService);
  const toastController = inject(ToastController);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !req.url.includes('/auth/login')) {
        authService.logout();
        router.navigate(['/login']);
      } else if (error.status !== 0 && !req.context.get(SEM_TOAST_DE_ERRO)) {
        mensagem(error).then((message) =>
          toastController.create({ message, duration: 3500, color: 'danger', position: 'top' })
            .then((toast) => toast.present()));
      }

      return throwError(() => error);
    })
  );
};

/** Respostas em blob (exportação, foto) trazem o JSON de erro dentro do Blob. */
async function mensagem(error: HttpErrorResponse): Promise<string> {
  const padrao = 'Ocorreu um erro inesperado. Tente novamente.';
  if (error.error instanceof Blob) {
    try {
      return JSON.parse(await error.error.text()).message || padrao;
    } catch {
      return padrao;
    }
  }
  return error.error?.message || padrao;
}
