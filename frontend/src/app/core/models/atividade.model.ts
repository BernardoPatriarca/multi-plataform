export type AcaoAtividade = 'CRIAR' | 'EDITAR' | 'EXCLUIR' | 'PAGAR' | 'MOVIMENTAR';

export interface Atividade {
  id: number;
  usuarioId?: number;
  usuarioNome: string;
  acao: AcaoAtividade;
  entidade: string;
  entidadeId?: number;
  descricao: string;
  data: string;
}
