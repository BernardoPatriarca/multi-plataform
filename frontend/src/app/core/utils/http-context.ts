import { HttpContextToken } from '@angular/common/http';

/** Quando true, o errorInterceptor não mostra toast (a tela trata o erro, ex.: 404 da leitura do código). */
export const SEM_TOAST_DE_ERRO = new HttpContextToken<boolean>(() => false);

/** Quando true, a resposta GET é guardada para uso sem conexão (Preferences). */
export const GUARDAR_OFFLINE = new HttpContextToken<boolean>(() => false);
