import { Lancamento } from './lancamento.model';

export type PeriodoDashboard = '7D' | 'MES' | 'TRIMESTRE' | 'ANO';

export const PERIODOS: { value: PeriodoDashboard; label: string }[] = [
  { value: '7D', label: '7 dias' },
  { value: 'MES', label: 'Este mês' },
  { value: 'TRIMESTRE', label: 'Trimestre' },
  { value: 'ANO', label: 'Ano' }
];

export interface FinanceiroMensal {
  mes: string;
  mesLabel: string;
  receitas: number;
  despesas: number;
  saldo: number;
}

export interface CategoriaValor {
  categoria: string;
  valor: number;
  quantidade?: number;
}

export interface ProdutoEstoqueBaixo {
  id: number;
  nome: string;
  codigo: string;
  categoria?: string;
  unidadeMedida: string;
  quantidadeEstoque: number;
  estoqueMinimo: number;
}

export interface DashboardData {
  totalUsuarios: number;
  totalProdutos: number;
  totalProdutosEstoqueBaixo: number;
  valorTotalEstoque: number;

  totalReceitas: number;
  totalDespesas: number;
  saldo: number;

  lancamentosPendentes: number;
  lancamentosVencidos: number;
  lancamentosAVencer: number;

  financeiroMensal: FinanceiroMensal[];
  despesasPorCategoria: CategoriaValor[];
  receitasPorCategoria: CategoriaValor[];
  estoquePorCategoria: CategoriaValor[];
  produtosEstoqueBaixo: ProdutoEstoqueBaixo[];

  periodo: string;
  periodoInicio: string;
  periodoFim: string;
  receitasPeriodo: number;
  despesasPeriodo: number;
  saldoPeriodo: number;
  qtdReceitasPeriodo: number;
  qtdDespesasPeriodo: number;
  receitasAnterior: number;
  despesasAnterior: number;
  saldoAnterior: number;
  valorCustoEstoque: number;
  contasVencidas: Lancamento[];
  totalVencido: number;
  contasAVencer: Lancamento[];
  totalAVencer: number;
  ultimosLancamentos: Lancamento[];
}
