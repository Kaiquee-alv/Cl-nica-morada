import { useState } from "react";
import { Link } from "wouter";
import { useListAppointments, useDeleteAppointment, useUpdateAppointment, getListAppointmentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDateTime } from "@/lib/utils";
import { AppointmentStatusBadge } from "@/components/StatusBadge";
import { Plus, Trash2, Edit2, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type AppointmentStatus = "scheduled" | "completed" | "cancelled" | "no_show";

const STATUS_OPTIONS: { value: AppointmentStatus | ""; label: string }[] = [
  { value: "", label: "Todos os status" },
  { value: "scheduled", label: "Agendada" },
  { value: "completed", label: "Realizada" },
  { value: "cancelled", label: "Cancelada" },
  { value: "no_show", label: "Falta" },
];

export default function Appointments() {
  const [status, setStatus] = useState<AppointmentStatus | "">("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const params = {
    status: status || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  };

  const { data: appointments, isLoading } = useListAppointments(params, {
    query: { queryKey: getListAppointmentsQueryKey(params) },
  });
  const deleteAppt = useDeleteAppointment();
  const updateAppt = useUpdateAppointment();

  const handleDelete = (id: number) => {
    if (!confirm("Remover este agendamento?")) return;
    deleteAppt.mutate(
      { id },
      {
        onSuccess: () => {
          toast({ title: "Agendamento removido." });
          queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
        },
        onError: () => toast({ title: "Erro ao remover.", variant: "destructive" }),
      }
    );
  };

  const handleStatusChange = (id: number, newStatus: string) => {
    updateAppt.mutate(
      { id, data: { status: newStatus as "scheduled" | "completed" | "cancelled" | "no_show" } },
      {
        onSuccess: () => {
          toast({ title: "Status atualizado." });
          queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
        },
        onError: () => toast({ title: "Erro ao atualizar.", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Agendamentos</h1>
          <p className="text-sm text-muted-foreground mt-1">{appointments?.length ?? 0} consulta{(appointments?.length ?? 0) !== 1 ? "s" : ""}</p>
        </div>
        <Link
          href="/appointments/new"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          data-testid="button-new-appointment"
        >
          <Plus className="w-4 h-4" />
          Novo agendamento
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-card border border-card-border rounded-xl p-4 shadow-sm flex flex-wrap gap-3">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as AppointmentStatus | "")}
          className="px-3 py-2 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          data-testid="select-status-filter"
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground">De:</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-3 py-2 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            data-testid="input-date-from"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground">Até:</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="px-3 py-2 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            data-testid="input-date-to"
          />
        </div>
        {(status || dateFrom || dateTo) && (
          <button
            onClick={() => { setStatus(""); setDateFrom(""); setDateTo(""); }}
            className="text-xs text-muted-foreground hover:text-foreground underline"
            data-testid="button-clear-filters"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {/* List */}
      <div className="bg-card border border-card-border rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Carregando...</div>
        ) : !appointments || appointments.length === 0 ? (
          <div className="p-12 text-center">
            <Calendar className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Nenhuma consulta encontrada.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Paciente</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider hidden md:table-cell">Data e Hora</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Duração</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="text-right px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {appointments.map((a) => (
                <tr key={a.id} className="hover:bg-muted/30 transition-colors" data-testid={`row-appt-${a.id}`}>
                  <td className="px-4 py-3">
                    <Link href={`/patients/${a.patientId}`}>
                      <span className="font-medium text-foreground hover:text-primary cursor-pointer">{a.patientName}</span>
                    </Link>
                    <p className="text-xs text-muted-foreground md:hidden">{formatDateTime(a.scheduledAt)}</p>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{formatDateTime(a.scheduledAt)}</td>
                  <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{a.duration} min</td>
                  <td className="px-4 py-3">
                    <select
                      value={a.status}
                      onChange={(e) => handleStatusChange(a.id, e.target.value)}
                      className="text-xs border-0 bg-transparent p-0 focus:outline-none cursor-pointer"
                      data-testid={`select-appt-status-${a.id}`}
                    >
                      <option value="scheduled">Agendada</option>
                      <option value="completed">Realizada</option>
                      <option value="cancelled">Cancelada</option>
                      <option value="no_show">Falta</option>
                    </select>
                    <AppointmentStatusBadge status={a.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/appointments/${a.id}/edit`} className="p-1.5 hover:bg-accent rounded text-muted-foreground hover:text-foreground transition-colors" data-testid={`button-edit-appt-${a.id}`}>
                        <Edit2 className="w-4 h-4" />
                      </Link>
                      <button onClick={() => handleDelete(a.id)} className="p-1.5 hover:bg-red-50 rounded text-muted-foreground hover:text-red-600 transition-colors" data-testid={`button-delete-appt-${a.id}`}>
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
