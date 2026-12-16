import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreatePatient, useGetPatient, useUpdatePatient, getListPatientsQueryKey, getGetPatientQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

const schema = z.object({
  name: z.string().min(2, "Nome obrigatório"),
  cpf: z.string().min(11, "CPF inválido"),
  dateOfBirth: z.string().min(1, "Data de nascimento obrigatória"),
  phone: z.string().min(10, "Telefone obrigatório"),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  address: z.string().optional(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function PatientForm({ id }: { id?: string }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const patientId = id ? parseInt(id, 10) : undefined;
  const isEdit = !!patientId;

  const { data: existing } = useGetPatient(patientId!, {
    query: { enabled: isEdit, queryKey: getGetPatientQueryKey(patientId!) },
  });

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      cpf: "",
      dateOfBirth: "",
      phone: "",
      email: "",
      address: "",
      notes: "",
    },
    values: existing
      ? {
          name: existing.name,
          cpf: existing.cpf,
          dateOfBirth: existing.dateOfBirth,
          phone: existing.phone,
          email: existing.email ?? "",
          address: existing.address ?? "",
          notes: existing.notes ?? "",
        }
      : undefined,
  });

  const createPatient = useCreatePatient();
  const updatePatient = useUpdatePatient();

  const onSubmit = (data: FormData) => {
    const payload = {
      name: data.name,
      cpf: data.cpf,
      dateOfBirth: data.dateOfBirth,
      phone: data.phone,
      email: data.email || null,
      address: data.address || null,
      notes: data.notes || null,
    };

    if (isEdit) {
      updatePatient.mutate(
        { id: patientId!, data: payload },
        {
          onSuccess: (p) => {
            toast({ title: "Paciente atualizado com sucesso." });
            queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPatientQueryKey(p.id) });
            setLocation(`/patients/${p.id}`);
          },
          onError: () => toast({ title: "Erro ao atualizar paciente.", variant: "destructive" }),
        }
      );
    } else {
      createPatient.mutate(
        { data: payload },
        {
          onSuccess: (p) => {
            toast({ title: "Paciente cadastrado com sucesso." });
            queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey() });
            setLocation(`/patients/${p.id}`);
          },
          onError: () => toast({ title: "Erro ao cadastrar paciente.", variant: "destructive" }),
        }
      );
    }
  };

  const isPending = createPatient.isPending || updatePatient.isPending;

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href={isEdit ? `/patients/${patientId}` : "/patients"}>
          <button className="p-2 hover:bg-accent rounded-lg transition-colors" data-testid="button-back">
            <ArrowLeft className="w-4 h-4" />
          </button>
        </Link>
        <h1 className="text-2xl font-semibold">{isEdit ? "Editar Paciente" : "Novo Paciente"}</h1>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="bg-card border border-card-border rounded-xl p-6 space-y-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1.5">Nome completo <span className="text-destructive">*</span></label>
            <input
              {...form.register("name")}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              placeholder="Nome do paciente"
              data-testid="input-patient-name"
            />
            {form.formState.errors.name && <p className="text-xs text-destructive mt-1">{form.formState.errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">CPF <span className="text-destructive">*</span></label>
            <input
              {...form.register("cpf")}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              placeholder="000.000.000-00"
              data-testid="input-patient-cpf"
            />
            {form.formState.errors.cpf && <p className="text-xs text-destructive mt-1">{form.formState.errors.cpf.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Data de nascimento <span className="text-destructive">*</span></label>
            <input
              type="date"
              {...form.register("dateOfBirth")}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              data-testid="input-patient-dob"
            />
            {form.formState.errors.dateOfBirth && <p className="text-xs text-destructive mt-1">{form.formState.errors.dateOfBirth.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Telefone <span className="text-destructive">*</span></label>
            <input
              {...form.register("phone")}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              placeholder="(11) 99999-9999"
              data-testid="input-patient-phone"
            />
            {form.formState.errors.phone && <p className="text-xs text-destructive mt-1">{form.formState.errors.phone.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">E-mail</label>
            <input
              type="email"
              {...form.register("email")}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              placeholder="email@exemplo.com"
              data-testid="input-patient-email"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1.5">Endereço</label>
            <input
              {...form.register("address")}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              placeholder="Rua, número, cidade, estado"
              data-testid="input-patient-address"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1.5">Histórico e observações</label>
            <textarea
              {...form.register("notes")}
              rows={4}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background resize-none"
              placeholder="Informações relevantes sobre o paciente..."
              data-testid="textarea-patient-notes"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href={isEdit ? `/patients/${patientId}` : "/patients"}>
            <button type="button" className="px-4 py-2 text-sm border border-input rounded-lg hover:bg-accent transition-colors" data-testid="button-cancel">
              Cancelar
            </button>
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
            data-testid="button-submit-patient"
          >
            {isPending ? "Salvando..." : isEdit ? "Salvar alterações" : "Cadastrar paciente"}
          </button>
        </div>
      </form>
    </div>
  );
}
