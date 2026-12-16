import { useLocation, useSearch } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateAppointment, useUpdateAppointment, useGetAppointment, useListPatients, getListAppointmentsQueryKey, getGetAppointmentQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

const schema = z.object({
  patientId: z.coerce.number().min(1, "Paciente obrigatório"),
  scheduledAt: z.string().min(1, "Data e hora obrigatórias"),
  duration: z.coerce.number().min(10, "Duração mínima de 10 minutos").default(50),
  status: z.enum(["scheduled", "completed", "cancelled", "no_show"]).default("scheduled"),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function AppointmentForm({ id }: { id?: string }) {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const searchParams = new URLSearchParams(search);
  const prePatientId = searchParams.get("patientId");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const apptId = id ? parseInt(id, 10) : undefined;
  const isEdit = !!apptId;

  const { data: existing } = useGetAppointment(apptId!, {
    query: { enabled: isEdit, queryKey: getGetAppointmentQueryKey(apptId!) },
  });
  const { data: patientList } = useListPatients({ limit: 200 });

  const toLocal = (dateStr: string) => {
    const d = new Date(dateStr);
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60000);
    return local.toISOString().slice(0, 16);
  };

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      patientId: prePatientId ? parseInt(prePatientId) : 0,
      scheduledAt: "",
      duration: 50,
      status: "scheduled",
      notes: "",
    },
    values: existing
      ? {
          patientId: existing.patientId,
          scheduledAt: toLocal(existing.scheduledAt),
          duration: existing.duration,
          status: existing.status as "scheduled" | "completed" | "cancelled" | "no_show",
          notes: existing.notes ?? "",
        }
      : undefined,
  });

  const createAppt = useCreateAppointment();
  const updateAppt = useUpdateAppointment();

  const onSubmit = (data: FormData) => {
    const scheduledAt = new Date(data.scheduledAt).toISOString();
    if (isEdit) {
      updateAppt.mutate(
        { id: apptId!, data: { ...data, scheduledAt, notes: data.notes || null } },
        {
          onSuccess: () => {
            toast({ title: "Agendamento atualizado." });
            queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
            setLocation("/appointments");
          },
          onError: () => toast({ title: "Erro ao atualizar.", variant: "destructive" }),
        }
      );
    } else {
      createAppt.mutate(
        { data: { ...data, scheduledAt, notes: data.notes || null } },
        {
          onSuccess: () => {
            toast({ title: "Agendamento criado." });
            queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
            setLocation("/appointments");
          },
          onError: () => toast({ title: "Erro ao criar agendamento.", variant: "destructive" }),
        }
      );
    }
  };

  const isPending = createAppt.isPending || updateAppt.isPending;

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/appointments">
          <button className="p-2 hover:bg-accent rounded-lg transition-colors" data-testid="button-back">
            <ArrowLeft className="w-4 h-4" />
          </button>
        </Link>
        <h1 className="text-2xl font-semibold">{isEdit ? "Editar Agendamento" : "Novo Agendamento"}</h1>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="bg-card border border-card-border rounded-xl p-6 space-y-4 shadow-sm">
        <div>
          <label className="block text-sm font-medium mb-1.5">Paciente <span className="text-destructive">*</span></label>
          <select
            {...form.register("patientId", { valueAsNumber: true })}
            className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
            data-testid="select-appointment-patient"
          >
            <option value={0}>Selecionar paciente...</option>
            {patientList?.patients.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          {form.formState.errors.patientId && <p className="text-xs text-destructive mt-1">{form.formState.errors.patientId.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">Data e hora <span className="text-destructive">*</span></label>
          <input
            type="datetime-local"
            {...form.register("scheduledAt")}
            className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
            data-testid="input-appointment-datetime"
          />
          {form.formState.errors.scheduledAt && <p className="text-xs text-destructive mt-1">{form.formState.errors.scheduledAt.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">Duração (min)</label>
            <input
              type="number"
              {...form.register("duration", { valueAsNumber: true })}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              data-testid="input-appointment-duration"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Status</label>
            <select
              {...form.register("status")}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              data-testid="select-appointment-status"
            >
              <option value="scheduled">Agendada</option>
              <option value="completed">Realizada</option>
              <option value="cancelled">Cancelada</option>
              <option value="no_show">Falta</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">Observações</label>
          <textarea
            {...form.register("notes")}
            rows={3}
            className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background resize-none"
            placeholder="Observações sobre esta consulta..."
            data-testid="textarea-appointment-notes"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href="/appointments">
            <button type="button" className="px-4 py-2 text-sm border border-input rounded-lg hover:bg-accent transition-colors" data-testid="button-cancel">
              Cancelar
            </button>
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
            data-testid="button-submit-appointment"
          >
            {isPending ? "Salvando..." : isEdit ? "Salvar" : "Agendar"}
          </button>
        </div>
      </form>
    </div>
  );
}
