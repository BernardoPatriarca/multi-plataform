import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Garante o envio do cookie HttpOnly de autenticacao em toda chamada a API,
 * necessario porque frontend e backend rodam em origens diferentes.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authReq = req.clone({ withCredentials: true });
  return next(authReq);
};
