export type Papel = 'ADMIN' | 'OPERADOR';

export const PAPEIS: { value: Papel; label: string }[] = [
  { value: 'ADMIN', label: 'Administrador' },
  { value: 'OPERADOR', label: 'Operador' }
];

export interface Usuario {
  id: number;
  nome: string;
  login: string;
  email?: string;
  ativo: boolean;
  papel: Papel;
  dataCriacao: string;
  dataAtualizacao?: string;
}

export interface UsuarioRequest {
  nome: string;
  login: string;
  password?: string;
  email?: string;
  ativo?: boolean;
  papel?: Papel;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}
