import { useLocation, useSearch } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateRecord, useUpdateRecord, useGetRecord, useListPatients, getListRecordsQueryKey, getGetRecordQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

const schema = z.object({
  patientId: z.coerce.number().min(1, "Paciente obrigatório"),
  sessionDate: z.string().min(1, "Data obrigatória"),
  recordType: z.enum(["evolution", "report", "initial_assessment", "other"]).default("evolution"),
  content: z.string().min(1, "Conteúdo obrigatório"),
});

type FormData = z.infer<typeof schema>;

export default function RecordForm({ id }: { id?: string }) {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const searchParams = new URLSearchParams(search);
  const prePatientId = searchParams.get("patientId");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const recordId = id ? parseInt(id, 10) : undefined;
  const isEdit = !!recordId;

  const { data: existing } = useGetRecord(recordId!, {
    query: { enabled: isEdit, queryKey: getGetRecordQueryKey(recordId!) },
  });
  const { data: patientList } = useListPatients({ limit: 200 });

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      patientId: prePatientId ? parseInt(prePatientId) : 0,
      sessionDate: new Date().toISOString().split("T")[0],
      recordType: "evolution",
      content: "",
    },
    values: existing
      ? {
          patientId: existing.patientId,
          sessionDate: existing.sessionDate,
          recordType: existing.recordType as "evolution" | "report" | "initial_assessment" | "other",
          content: existing.content,
        }
      : undefined,
  });

  const createRecord = useCreateRecord();
  const updateRecord = useUpdateRecord();

  const onSubmit = (data: FormData) => {
    if (isEdit) {
      updateRecord.mutate(
        { id: recordId!, data: { sessionDate: data.sessionDate, content: data.content, recordType: data.recordType } },
        {
          onSuccess: (r) => {
            toast({ title: "Registro atualizado." });
            queryClient.invalidateQueries({ queryKey: getListRecordsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetRecordQueryKey(r.id) });
            setLocation(`/records/${r.id}`);
          },
          onError: () => toast({ title: "Erro ao atualizar.", variant: "destructive" }),
        }
      );
    } else {
      createRecord.mutate(
        { data },
        {
          onSuccess: (r) => {
            toast({ title: "Registro criado." });
            queryClient.invalidateQueries({ queryKey: getListRecordsQueryKey() });
            setLocation(`/records/${r.id}`);
          },
          onError: () => toast({ title: "Erro ao criar registro.", variant: "destructive" }),
        }
      );
    }
  };

  const isPending = createRecord.isPending || updateRecord.isPending;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href={isEdit ? `/records/${recordId}` : "/records"}>
          <button className="p-2 hover:bg-accent rounded-lg transition-colors" data-testid="button-back">
            <ArrowLeft className="w-4 h-4" />
          </button>
        </Link>
        <h1 className="text-2xl font-semibold">{isEdit ? "Editar Registro" : "Novo Registro Clínico"}</h1>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="bg-card border border-card-border rounded-xl p-6 space-y-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-1">
            <label className="block text-sm font-medium mb-1.5">Paciente <span className="text-destructive">*</span></label>
            <select
              {...form.register("patientId", { valueAsNumber: true })}
              disabled={isEdit}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background disabled:opacity-60"
              data-testid="select-record-patient"
            >
              <option value={0}>Selecionar...</option>
              {patientList?.patients.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            {form.formState.errors.patientId && <p className="text-xs text-destructive mt-1">{form.formState.errors.patientId.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Data da sessão <span className="text-destructive">*</span></label>
            <input
              type="date"
              {...form.register("sessionDate")}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              data-testid="input-record-date"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Tipo de registro</label>
            <select
              {...form.register("recordType")}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              data-testid="select-record-type"
            >
              <option value="evolution">Evolução</option>
              <option value="report">Laudo</option>
              <option value="initial_assessment">Avaliação Inicial</option>
              <option value="other">Outro</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">Conteúdo do registro <span className="text-destructive">*</span></label>
          <textarea
            {...form.register("content")}
            rows={16}
            className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background resize-y font-mono leading-relaxed"
            placeholder="Escreva a evolução, laudo ou anotações clínicas aqui..."
            data-testid="textarea-record-content"
          />
          {form.formState.errors.content && <p className="text-xs text-destructive mt-1">{form.formState.errors.content.message}</p>}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href={isEdit ? `/records/${recordId}` : "/records"}>
            <button type="button" className="px-4 py-2 text-sm border border-input rounded-lg hover:bg-accent transition-colors" data-testid="button-cancel">
              Cancelar
            </button>
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
            data-testid="button-submit-record"
          >
            {isPending ? "Salvando..." : isEdit ? "Salvar" : "Criar registro"}
          </button>
        </div>
      </form>
    </div>
  );
}
