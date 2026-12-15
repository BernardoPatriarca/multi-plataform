import { UnidadeMedida } from './produto.model';

export type TipoMovimentacao = 'ENTRADA' | 'SAIDA' | 'AJUSTE';
export type MotivoMovimentacao = 'COMPRA' | 'VENDA' | 'PERDA' | 'DEVOLUCAO' | 'INVENTARIO';

export const TIPOS_MOVIMENTACAO: { value: TipoMovimentacao; label: string }[] = [
  { value: 'ENTRADA', label: 'Entrada' },
  { value: 'SAIDA', label: 'Saída' },
  { value: 'AJUSTE', label: 'Ajuste de inventário' }
];

export const MOTIVOS_MOVIMENTACAO: { value: MotivoMovimentacao; label: string; tipos: TipoMovimentacao[] }[] = [
  { value: 'COMPRA', label: 'Compra', tipos: ['ENTRADA'] },
  { value: 'DEVOLUCAO', label: 'Devolução', tipos: ['ENTRADA', 'SAIDA'] },
  { value: 'VENDA', label: 'Venda', tipos: ['SAIDA'] },
  { value: 'PERDA', label: 'Perda', tipos: ['SAIDA'] },
  { value: 'INVENTARIO', label: 'Inventário', tipos: ['ENTRADA', 'SAIDA', 'AJUSTE'] }
];

export function rotuloMotivo(m: MotivoMovimentacao): string {
  return MOTIVOS_MOVIMENTACAO.find((x) => x.value === m)?.label ?? m;
}

export function rotuloTipoMovimentacao(t: TipoMovimentacao): string {
  return t === 'ENTRADA' ? 'Entrada' : t === 'SAIDA' ? 'Saída' : 'Ajuste de inventário';
}

export interface Movimentacao {
  id: number;
  produtoId: number;
  produtoNome: string;
  produtoCodigo: string;
  unidadeMedida: UnidadeMedida;
  tipo: TipoMovimentacao;
  quantidade: number;
  /** Positiva na entrada, negativa na saída; no ajuste, a diferença. */
  variacao: number;
  saldoAnterior: number;
  saldoPosterior: number;
  motivo: MotivoMovimentacao;
  observacao?: string;
  usuarioNome?: string;
  data: string;
}

export interface MovimentacaoRequest {
  produtoId: number;
  tipo: TipoMovimentacao;
  /** No ajuste, é o total contado. */
  quantidade: number;
  motivo: MotivoMovimentacao;
  observacao?: string;
}
