import { useGetRecord, useDeleteRecord, getGetRecordQueryKey, getListRecordsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDate, formatDateTime, getRecordTypeLabel } from "@/lib/utils";
import { RecordTypeBadge } from "@/components/StatusBadge";
import { ArrowLeft, Edit, Trash2, Printer } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function RecordDetail({ id }: { id: string }) {
  const recordId = parseInt(id, 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: record, isLoading } = useGetRecord(recordId, {
    query: { enabled: !!recordId, queryKey: getGetRecordQueryKey(recordId) },
  });
  const deleteRecord = useDeleteRecord();

  const handleDelete = () => {
    if (!confirm("Remover este registro clínico?")) return;
    deleteRecord.mutate(
      { id: recordId },
      {
        onSuccess: () => {
          toast({ title: "Registro removido." });
          queryClient.invalidateQueries({ queryKey: getListRecordsQueryKey() });
          setLocation("/records");
        },
        onError: () => toast({ title: "Erro ao remover.", variant: "destructive" }),
      }
    );
  };

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Carregando...</div>;
  if (!record) return (
    <div className="p-8 text-center">
      <p className="text-muted-foreground">Registro não encontrado.</p>
      <Link href="/records" className="text-sm text-primary hover:underline mt-2 inline-block">Voltar</Link>
    </div>
  );

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      {/* Header - hidden on print */}
      <div className="flex items-start justify-between no-print">
        <div className="flex items-center gap-3">
          <Link href="/records">
            <button className="p-2 hover:bg-accent rounded-lg transition-colors" data-testid="button-back">
              <ArrowLeft className="w-4 h-4" />
            </button>
          </Link>
          <div>
            <h1 className="text-xl font-semibold">{getRecordTypeLabel(record.recordType)}</h1>
            <p className="text-sm text-muted-foreground">{record.patientName} &bull; {formatDate(record.sessionDate)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3 py-2 border border-input rounded-lg text-sm hover:bg-accent transition-colors"
            data-testid="button-print-record"
          >
            <Printer className="w-4 h-4" />
            Exportar PDF
          </button>
          <Link href={`/records/${recordId}/edit`} className="inline-flex items-center gap-2 px-3 py-2 border border-input rounded-lg text-sm hover:bg-accent transition-colors" data-testid="button-edit-record">
            <Edit className="w-4 h-4" />
            Editar
          </Link>
          <button
            onClick={handleDelete}
            className="inline-flex items-center gap-2 px-3 py-2 border border-destructive/30 text-destructive rounded-lg text-sm hover:bg-destructive/5 transition-colors"
            data-testid="button-delete-record"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Printable content */}
      <div className="bg-card border border-card-border rounded-xl shadow-sm overflow-hidden">
        {/* Print header */}
        <div className="hidden print:block p-6 border-b border-border">
          <h1 className="text-xl font-bold">PsiClínica - Registro Clínico</h1>
          <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
            <p><strong>Paciente:</strong> {record.patientName}</p>
            <p><strong>Data da sessão:</strong> {formatDate(record.sessionDate)}</p>
            <p><strong>Tipo:</strong> {getRecordTypeLabel(record.recordType)}</p>
            <p><strong>Criado em:</strong> {formatDateTime(record.createdAt)}</p>
          </div>
        </div>

        {/* Meta */}
        <div className="p-5 border-b border-border no-print">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Paciente</p>
              <Link href={`/patients/${record.patientId}`} className="font-medium text-primary hover:underline">{record.patientName}</Link>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Data da sessão</p>
              <p className="font-medium">{formatDate(record.sessionDate)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Tipo</p>
              <RecordTypeBadge type={record.recordType} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Última edição</p>
              <p className="font-medium text-xs">{formatDateTime(record.updatedAt)}</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed font-mono" data-testid="text-record-content">{record.content}</p>
        </div>
      </div>
    </div>
  );
}
