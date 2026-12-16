import { useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { useCreatePayment, useUpdatePayment, useListPatients, getListPaymentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

const schema = z.object({
  patientId: z.coerce.number().min(1, "Paciente obrigatório"),
  amount: z.coerce.number().min(0, "Valor inválido"),
  status: z.enum(["paid", "pending", "exempt"]).default("pending"),
  dueDate: z.string().optional(),
  paymentDate: z.string().optional(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

type PaymentData = {
  id: number;
  patientId: number;
  patientName: string;
  amount: number;
  status: string;
  dueDate: string;
  paymentDate: string | null;
  notes: string | null;
};

function useGetPayment(id: number) {
  return useQuery<PaymentData>({
    queryKey: ["payments", id],
    queryFn: async () => {
      const res = await fetch(`/api/payments/${id}`);
      if (!res.ok) throw new Error("Pagamento não encontrado");
      return res.json();
    },
    enabled: !!id,
  });
}

export default function PaymentForm({ id }: { id?: string }) {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const searchParams = new URLSearchParams(search);
  const prePatientId = searchParams.get("patientId");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const paymentId = id ? parseInt(id, 10) : undefined;
  const isEdit = !!paymentId;

  const { data: existing, isLoading: loadingExisting } = useGetPayment(paymentId!);
  const { data: patientList } = useListPatients({ limit: 200 });

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      patientId: prePatientId ? parseInt(prePatientId) : 0,
      amount: 180,
      status: "pending",
      dueDate: new Date().toISOString().split("T")[0],
      paymentDate: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (existing) {
      form.reset({
        patientId: existing.patientId,
        amount: existing.amount,
        status: existing.status as "paid" | "pending" | "exempt",
        dueDate: existing.dueDate,
        paymentDate: existing.paymentDate ?? "",
        notes: existing.notes ?? "",
      });
    }
  }, [existing, form]);

  useEffect(() => {
    const subscription = form.watch((values, { name }) => {
      if (name === "paymentDate" && values.paymentDate) {
        form.setValue("status", "paid");
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  const createPayment = useCreatePayment();
  const updatePayment = useUpdatePayment();

  const onSubmit = (data: FormData) => {
    const payload = {
      patientId: data.patientId,
      amount: data.amount,
      status: data.status,
      dueDate: data.dueDate || new Date().toISOString().slice(0, 10),
      paymentDate: data.paymentDate || null,
      notes: data.notes || null,
    };

    if (isEdit) {
      updatePayment.mutate(
        { id: paymentId!, data: payload },
        {
          onSuccess: () => {
            toast({ title: "Pagamento atualizado." });
            queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
            queryClient.invalidateQueries({ queryKey: ["payments", paymentId] });
            setLocation("/payments");
          },
          onError: () => toast({ title: "Erro ao atualizar.", variant: "destructive" }),
        }
      );
    } else {
      createPayment.mutate(
        { data: payload },
        {
          onSuccess: () => {
            toast({ title: "Pagamento registrado." });
            queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
            setLocation("/payments");
          },
          onError: () => toast({ title: "Erro ao registrar pagamento.", variant: "destructive" }),
        }
      );
    }
  };

  const isPending = createPayment.isPending || updatePayment.isPending;

  if (isEdit && loadingExisting) {
    return <div className="p-8 text-center text-muted-foreground">Carregando...</div>;
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/payments">
          <button className="p-2 hover:bg-accent rounded-lg transition-colors" data-testid="button-back">
            <ArrowLeft className="w-4 h-4" />
          </button>
        </Link>
        <h1 className="text-2xl font-semibold">
          {isEdit ? "Editar Pagamento" : "Registrar Pagamento"}
        </h1>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="bg-card border border-card-border rounded-xl p-6 space-y-4 shadow-sm">
        <div>
          <label className="block text-sm font-medium mb-1.5">Paciente <span className="text-destructive">*</span></label>
          <select
            {...form.register("patientId", { valueAsNumber: true })}
            disabled={isEdit}
            className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background disabled:opacity-60"
            data-testid="select-payment-patient"
          >
            <option value={0}>Selecionar paciente...</option>
            {patientList?.patients.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          {isEdit && existing && (
            <p className="text-xs text-muted-foreground mt-1">{existing.patientName}</p>
          )}
          {form.formState.errors.patientId && (
            <p className="text-xs text-destructive mt-1">{form.formState.errors.patientId.message}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">Valor (R$) <span className="text-destructive">*</span></label>
            <input
              type="number"
              step="0.01"
              {...form.register("amount", { valueAsNumber: true })}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              data-testid="input-payment-amount"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Status</label>
            <select
              {...form.register("status")}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              data-testid="select-payment-status"
            >
              <option value="pending">Pendente</option>
              <option value="paid">Pago</option>
              <option value="exempt">Isento</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">Data da sessão</label>
            <input
              type="date"
              {...form.register("dueDate")}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              data-testid="input-payment-due-date"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Data do pagamento</label>
            <input
              type="date"
              {...form.register("paymentDate")}
              className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              data-testid="input-payment-date"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">Observações</label>
          <textarea
            {...form.register("notes")}
            rows={3}
            className="w-full px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background resize-none"
            placeholder="Observações sobre este pagamento..."
            data-testid="textarea-payment-notes"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href="/payments">
            <button type="button" className="px-4 py-2 text-sm border border-input rounded-lg hover:bg-accent transition-colors" data-testid="button-cancel">
              Cancelar
            </button>
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
            data-testid="button-submit-payment"
          >
            {isPending ? "Salvando..." : isEdit ? "Salvar alterações" : "Registrar pagamento"}
          </button>
        </div>
      </form>
    </div>
  );
}
