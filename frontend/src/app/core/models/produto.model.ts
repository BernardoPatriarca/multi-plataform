export type UnidadeMedida = 'UN' | 'KG' | 'G' | 'L' | 'ML' | 'CX' | 'PCT' | 'DZ';

export const UNIDADES_MEDIDA: { value: UnidadeMedida; label: string }[] = [
  { value: 'UN', label: 'Unidade' },
  { value: 'KG', label: 'Quilograma (kg)' },
  { value: 'G', label: 'Grama (g)' },
  { value: 'L', label: 'Litro (L)' },
  { value: 'ML', label: 'Mililitro (mL)' },
  { value: 'CX', label: 'Caixa' },
  { value: 'PCT', label: 'Pacote' },
  { value: 'DZ', label: 'Dúzia' }
];

export interface Produto {
  id: number;
  nome: string;
  codigo: string;
  codigoBarras?: string;
  categoria?: string;
  descricao?: string;
  unidadeMedida: UnidadeMedida;
  precoCusto: number;
  precoVenda: number;
  quantidadeEstoque: number;
  estoqueMinimo: number;
  fornecedor?: string;
  localizacao?: string;
  ativo: boolean;
  estoqueBaixo: boolean;
  temFoto?: boolean;
  fotoAtualizadaEm?: string;
  dataCriacao: string;
  dataAtualizacao?: string;
}

export interface ProdutoRequest {
  nome: string;
  codigo: string;
  codigoBarras?: string;
  categoria?: string;
  descricao?: string;
  unidadeMedida: UnidadeMedida;
  precoCusto: number;
  precoVenda: number;
  /** Só no cadastro: vira a movimentação de entrada "Estoque inicial". */
  quantidadeEstoque?: number;
  estoqueMinimo: number;
  fornecedor?: string;
  localizacao?: string;
  ativo?: boolean;
}

export type SituacaoFiltro = '' | 'ABAIXO_MINIMO' | 'SEM_ESTOQUE' | 'INATIVOS';

export interface ProdutoContagem {
  todos: number;
  abaixoMinimo: number;
  semEstoque: number;
  inativos: number;
}

export type SituacaoProduto = 'NORMAL' | 'ABAIXO_MINIMO' | 'SEM_ESTOQUE' | 'INATIVO';

export function situacaoProduto(p: Pick<Produto, 'ativo' | 'quantidadeEstoque' | 'estoqueMinimo'>): SituacaoProduto {
  if (!p.ativo) return 'INATIVO';
  if (Number(p.quantidadeEstoque) <= 0) return 'SEM_ESTOQUE';
  if (Number(p.quantidadeEstoque) < Number(p.estoqueMinimo)) return 'ABAIXO_MINIMO';
  return 'NORMAL';
}

export function unidadeCurta(u: UnidadeMedida | string | undefined): string {
  return (u || 'UN').toLowerCase();
}
