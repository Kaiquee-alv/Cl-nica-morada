import { useState } from "react";
import { Link } from "wouter";
import { useListPayments, useUpdatePayment, useDeletePayment, useGetMonthlyRevenue, getListPaymentsQueryKey, getGetMonthlyRevenueQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDate, formatCurrency } from "@/lib/utils";
import { PaymentStatusBadge } from "@/components/StatusBadge";
import { Plus, Trash2, CreditCard, Edit2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

type PaymentStatus = "paid" | "pending" | "exempt";

const STATUS_OPTIONS: { value: PaymentStatus | ""; label: string }[] = [
  { value: "", label: "Todos" },
  { value: "paid", label: "Pago" },
  { value: "pending", label: "Pendente" },
  { value: "exempt", label: "Isento" },
];

export default function Payments() {
  const [status, setStatus] = useState<PaymentStatus | "">("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const params = {
    status: status || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  };

  const { data: payments, isLoading } = useListPayments(params, {
    query: { queryKey: getListPaymentsQueryKey(params) },
  });
  const { data: monthlyRevenue } = useGetMonthlyRevenue(
    { year: new Date().getFullYear() },
    { query: { queryKey: getGetMonthlyRevenueQueryKey({ year: new Date().getFullYear() }) } }
  );
  const updatePayment = useUpdatePayment();
  const deletePayment = useDeletePayment();

  const totalPaid = payments?.filter(p => p.status === "paid").reduce((s, p) => s + Number(p.amount), 0) ?? 0;
  const totalPending = payments?.filter(p => p.status === "pending").reduce((s, p) => s + Number(p.amount), 0) ?? 0;

  const handleStatusChange = (id: number, newStatus: string) => {
    const paymentDate = newStatus === "paid" ? new Date().toISOString().split("T")[0] : null;
    updatePayment.mutate(
      { id, data: { status: newStatus as "paid" | "pending" | "exempt", paymentDate } },
      {
        onSuccess: () => {
          toast({ title: "Pagamento atualizado." });
          queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
        },
        onError: () => toast({ title: "Erro ao atualizar.", variant: "destructive" }),
      }
    );
  };

  const handleDelete = (id: number) => {
    if (!confirm("Remover este pagamento?")) return;
    deletePayment.mutate(
      { id },
      {
        onSuccess: () => {
          toast({ title: "Pagamento removido." });
          queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
        },
        onError: () => toast({ title: "Erro ao remover.", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Financeiro</h1>
          <p className="text-sm text-muted-foreground mt-1">{payments?.length ?? 0} registro{(payments?.length ?? 0) !== 1 ? "s" : ""}</p>
        </div>
        <Link
          href="/payments/new"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          data-testid="button-new-payment"
        >
          <Plus className="w-4 h-4" />
          Novo pagamento
        </Link>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <p className="text-xs text-muted-foreground">Total recebido (filtro atual)</p>
          <p className="text-2xl font-bold text-green-600 mt-1" data-testid="text-total-paid">{formatCurrency(totalPaid)}</p>
        </div>
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <p className="text-xs text-muted-foreground">Total pendente (filtro atual)</p>
          <p className="text-2xl font-bold text-yellow-600 mt-1" data-testid="text-total-pending">{formatCurrency(totalPending)}</p>
        </div>
      </div>

      {/* Revenue chart */}
      {monthlyRevenue && monthlyRevenue.length > 0 && (
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <h2 className="font-semibold text-foreground mb-4">Faturamento por mês — {new Date().getFullYear()}</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={monthlyRevenue} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(160 15% 88%)" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => [formatCurrency(v), "Faturamento"]} />
              <Bar dataKey="revenue" fill="hsl(160 45% 35%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Filters */}
      <div className="bg-card border border-card-border rounded-xl p-4 shadow-sm flex flex-wrap gap-3">
        {STATUS_OPTIONS.map((o) => (
          <button
            key={o.value}
            onClick={() => setStatus(o.value)}
            className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
              status === o.value ? "bg-primary text-primary-foreground border-primary" : "border-input hover:bg-accent"
            }`}
            data-testid={`filter-status-${o.value || "all"}`}
          >
            {o.label}
          </button>
        ))}
        <div className="flex items-center gap-2 ml-auto">
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-1.5 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring" data-testid="input-payments-date-from" />
          <span className="text-xs text-muted-foreground">até</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-1.5 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring" data-testid="input-payments-date-to" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border border-card-border rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Carregando...</div>
        ) : !payments || payments.length === 0 ? (
          <div className="p-12 text-center">
            <CreditCard className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Nenhum pagamento encontrado.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Paciente</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider hidden md:table-cell">Valor</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider hidden md:table-cell">Data da Sessão</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Pagamento</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="text-right px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-muted/30 transition-colors" data-testid={`row-payment-${p.id}`}>
                  <td className="px-4 py-3">
                    <Link href={`/patients/${p.patientId}`}>
                      <span className="font-medium text-foreground hover:text-primary cursor-pointer">{p.patientName}</span>
                    </Link>
                    <p className="text-xs text-muted-foreground md:hidden">{formatCurrency(p.amount)}</p>
                  </td>
                  <td className="px-4 py-3 font-medium hidden md:table-cell" data-testid={`text-payment-amount-${p.id}`}>{formatCurrency(p.amount)}</td>
                  <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{p.dueDate ? formatDate(p.dueDate) : "-"}</td>
                  <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">{p.paymentDate ? formatDate(p.paymentDate) : "-"}</td>
                  <td className="px-4 py-3">
                    <select
                      value={p.status}
                      onChange={(e) => handleStatusChange(p.id, e.target.value)}
                      className="text-xs border-0 bg-transparent p-0 focus:outline-none cursor-pointer"
                      data-testid={`select-payment-status-${p.id}`}
                    >
                      <option value="paid">Pago</option>
                      <option value="pending">Pendente</option>
                      <option value="exempt">Isento</option>
                    </select>
                    <PaymentStatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/payments/${p.id}/edit`} className="p-1.5 hover:bg-accent rounded text-muted-foreground hover:text-foreground transition-colors" data-testid={`button-edit-payment-${p.id}`}>
                        <Edit2 className="w-4 h-4" />
                      </Link>
                      <button onClick={() => handleDelete(p.id)} className="p-1.5 hover:bg-red-50 rounded text-muted-foreground hover:text-red-600 transition-colors" data-testid={`button-delete-payment-${p.id}`}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
