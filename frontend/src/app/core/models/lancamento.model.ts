export type TipoLancamento = 'RECEITA' | 'DESPESA';
export type FormaPagamento = 'DINHEIRO' | 'CARTAO_CREDITO' | 'CARTAO_DEBITO' | 'PIX' | 'BOLETO' | 'TRANSFERENCIA';
export type StatusLancamento = 'PENDENTE' | 'PAGO' | 'CANCELADO' | 'VENCIDO';

export type Repeticao = 'NAO_REPETE' | 'PARCELADO' | 'MENSAL';
export type EscopoGrupo = 'ESTE' | 'PROXIMOS' | 'TODOS';
export type Recorrencia = 'PARCELADO' | 'MENSAL';

export const FORMAS_PAGAMENTO: { value: FormaPagamento; label: string }[] = [
  { value: 'DINHEIRO', label: 'Dinheiro' },
  { value: 'CARTAO_CREDITO', label: 'Cartão de crédito' },
  { value: 'CARTAO_DEBITO', label: 'Cartão de débito' },
  { value: 'PIX', label: 'Pix' },
  { value: 'BOLETO', label: 'Boleto' },
  { value: 'TRANSFERENCIA', label: 'Transferência' }
];

export const STATUS_LANCAMENTO: { value: StatusLancamento; label: string }[] = [
  { value: 'PENDENTE', label: 'Pendente' },
  { value: 'PAGO', label: 'Pago' },
  { value: 'CANCELADO', label: 'Cancelado' },
  { value: 'VENCIDO', label: 'Vencido' }
];

export interface Lancamento {
  id: number;
  descricao: string;
  tipo: TipoLancamento;
  categoria?: string;
  valor: number;
  formaPagamento?: FormaPagamento;
  status: StatusLancamento;
  dataVencimento?: string;
  dataPagamento?: string;
  observacoes?: string;
  grupoId?: string;
  parcelaNumero?: number;
  parcelaTotal?: number;
  recorrencia?: Recorrencia;
  dataCriacao: string;
  dataAtualizacao?: string;
}

export interface LancamentoRequest {
  descricao: string;
  tipo: TipoLancamento;
  categoria?: string;
  valor: number;
  formaPagamento?: FormaPagamento;
  status?: StatusLancamento;
  dataVencimento?: string;
  dataPagamento?: string;
  observacoes?: string;
  repeticao?: Repeticao;
  parcelas?: number;
}

export interface ResumoFinanceiro {
  totalReceitas: number;
  totalDespesas: number;
  saldo: number;
}
