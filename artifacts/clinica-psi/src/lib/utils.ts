import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("pt-BR");
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCurrency(value: number | string | null | undefined): string {
  if (value == null || value === "") return "R$ 0,00";
  const num = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(num);
}

export function formatCPF(cpf: string): string {
  const digits = cpf.replace(/\D/g, "");
  if (digits.length !== 11) return cpf;
  return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

export function getAppointmentStatusLabel(status: string): string {
  const map: Record<string, string> = {
    scheduled: "Agendada",
    completed: "Realizada",
    cancelled: "Cancelada",
    no_show: "Falta",
  };
  return map[status] ?? status;
}

export function getPaymentStatusLabel(status: string): string {
  const map: Record<string, string> = {
    paid: "Pago",
    pending: "Pendente",
    exempt: "Isento",
  };
  return map[status] ?? status;
}

export function getRecordTypeLabel(type: string): string {
  const map: Record<string, string> = {
    evolution: "Evolução",
    report: "Laudo",
    initial_assessment: "Avaliação Inicial",
    other: "Outro",
  };
  return map[type] ?? type;
}
