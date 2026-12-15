import { Lancamento } from '../models/lancamento.model';

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const NUMERO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
const COMPACTO = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
const PERCENTUAL = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export const brl = (valor: number | null | undefined): string => BRL.format(Number(valor ?? 0));
export const numero = (valor: number | null | undefined): string => NUMERO.format(Number(valor ?? 0));
/** 42.910 → "42,9 mil" (resumos do mobile). */
export const compacto = (valor: number | null | undefined): string => COMPACTO.format(Number(valor ?? 0));
export const percentual = (valor: number): string => PERCENTUAL.format(valor) + '%';

/** "2026-12-15" → Date local (sem cair no fuso UTC). */
export function dataLocal(iso: string): Date {
  const [a, m, d] = iso.substring(0, 10).split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function hojeIso(): string {
  return isoDe(new Date());
}

export function isoDe(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dia}`;
}

export function diasAte(iso: string): number {
  const hoje = dataLocal(hojeIso());
  return Math.round((dataLocal(iso).getTime() - hoje.getTime()) / 86_400_000);
}

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto',
  'setembro', 'outubro', 'novembro', 'dezembro'];

/** "15 dez" */
export function diaMes(iso?: string): string {
  if (!iso) return '—';
  const d = dataLocal(iso);
  return `${String(d.getDate()).padStart(2, '0')} ${MESES_CURTOS[d.getMonth()]}`;
}

/** "Hoje", "Amanhã", "Ontem" ou "15 dez". */
export function diaRelativo(iso?: string): string {
  if (!iso) return 'Sem data';
  const dias = diasAte(iso);
  if (dias === 0) return 'Hoje';
  if (dias === 1) return 'Amanhã';
  if (dias === -1) return 'Ontem';
  return diaMes(iso);
}

/** "há 12 min", "há 3 h", "ontem", "02 dez". */
export function tempoRelativo(dataHora: string): string {
  const d = new Date(dataHora);
  const min = Math.floor((Date.now() - d.getTime()) / 60_000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  if (h < 48) return 'ontem';
  return diaMes(isoDe(d));
}

export function iniciais(nome?: string | null): string {
  const partes = (nome || '?').trim().split(/\s+/);
  const primeira = partes[0]?.[0] ?? '?';
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primeira + ultima).toUpperCase();
}

export function variacaoPercentual(atual: number, anterior: number): number | null {
  if (!anterior) return null;
  return ((atual - anterior) / Math.abs(anterior)) * 100;
}

// ---------------------------------------------------------------- status do lançamento

export type ChipStatus = 'PAGO' | 'PENDENTE' | 'A_VENCER' | 'VENCIDO' | 'CANCELADO';

/**
 * Situação exibida: pendente com vencimento passado já aparece como vencido (o job do
 * backend só roda de madrugada) e pendente que vence nos próximos 7 dias, como "a vencer".
 */
export function chipStatus(l: Pick<Lancamento, 'status' | 'dataVencimento'>): ChipStatus {
  if (l.status !== 'PENDENTE') return l.status;
  if (!l.dataVencimento) return 'PENDENTE';
  const dias = diasAte(l.dataVencimento);
  if (dias < 0) return 'VENCIDO';
  if (dias <= 7) return 'A_VENCER';
  return 'PENDENTE';
}

export function rotuloChip(l: Pick<Lancamento, 'status' | 'dataVencimento'>): string {
  const chip = chipStatus(l);
  switch (chip) {
    case 'PAGO': return 'Pago';
    case 'CANCELADO': return 'Cancelado';
    case 'VENCIDO': return 'Vencido';
    case 'PENDENTE': return 'Pendente';
    case 'A_VENCER': {
      const dias = diasAte(l.dataVencimento!);
      return dias === 0 ? 'Vence hoje' : dias === 1 ? 'Vence amanhã' : 'A vencer';
    }
  }
}

/** Classe CSS global do chip (ver theme/prumo-ui.scss). */
export function classeChip(l: Pick<Lancamento, 'status' | 'dataVencimento'>): string {
  const chip = chipStatus(l);
  return {
    PAGO: 'chip-success', PENDENTE: 'chip-info', A_VENCER: 'chip-warning', VENCIDO: 'chip-danger',
    CANCELADO: 'chip-neutral'
  }[chip];
}
