export type TipoNotificacao = 'VENCIDO' | 'A_VENCER' | 'ESTOQUE_BAIXO';

export interface Notificacao {
  /** Estável entre consultas (ex.: "vencido-12"), usado para marcar como lida. */
  id: string;
  tipo: TipoNotificacao;
  titulo: string;
  descricao: string;
  entidadeId?: number;
  data?: string;
  lida?: boolean;
}
