import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

const PREFIXO = 'prumo_cache:';

/** Últimas respostas de leitura (Início e lista de produtos) para mostrar sem conexão. */
@Injectable({ providedIn: 'root' })
export class CacheOfflineService {

  async guardar(chave: string, corpo: unknown): Promise<void> {
    try {
      await Preferences.set({ key: PREFIXO + chave, value: JSON.stringify({ em: Date.now(), corpo }) });
    } catch {
      // Armazenamento cheio ou indisponível: segue sem cache.
    }
  }

  async ler<T>(chave: string): Promise<T | null> {
    const { value } = await Preferences.get({ key: PREFIXO + chave });
    if (!value) return null;
    try {
      return (JSON.parse(value) as { corpo: T }).corpo;
    } catch {
      return null;
    }
  }

  /** Ao sair, os dados do usuário anterior não podem ficar no aparelho. */
  async limpar(): Promise<void> {
    const { keys } = await Preferences.keys();
    await Promise.all(keys.filter((k) => k.startsWith(PREFIXO)).map((key) => Preferences.remove({ key })));
  }
}
