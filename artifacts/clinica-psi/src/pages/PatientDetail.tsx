import { useState, useRef } from "react";
import { Link, useLocation } from "wouter";
import {
  useGetPatient,
  useListAppointments,
  useListRecords,
  useListPayments,
  useListDocuments,
  useUploadDocument,
  useDeleteDocument,
  getGetPatientQueryKey,
  getListAppointmentsQueryKey,
  getListRecordsQueryKey,
  getListPaymentsQueryKey,
  getListDocumentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDate, formatDateTime, formatCPF, formatCurrency } from "@/lib/utils";
import { AppointmentStatusBadge, PaymentStatusBadge, RecordTypeBadge } from "@/components/StatusBadge";
import { ArrowLeft, Edit, Edit2, User, Phone, Mail, MapPin, FileText, Calendar, CreditCard, Upload, Trash2, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const TABS = ["Dados", "Agendamentos", "Prontuários", "Pagamentos", "Documentos"] as const;
type Tab = typeof TABS[number];

export default function PatientDetail({ id }: { id: string }) {
  const patientId = parseInt(id, 10);
  const [activeTab, setActiveTab] = useState<Tab>("Dados");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: patient, isLoading } = useGetPatient(patientId, {
    query: { enabled: !!patientId, queryKey: getGetPatientQueryKey(patientId) },
  });
  const { data: appointments } = useListAppointments(
    { patientId },
    { query: { queryKey: getListAppointmentsQueryKey({ patientId }) } }
  );
  const { data: records } = useListRecords(
    { patientId },
    { query: { queryKey: getListRecordsQueryKey({ patientId }) } }
  );
  const { data: payments } = useListPayments(
    { patientId },
    { query: { queryKey: getListPaymentsQueryKey({ patientId }) } }
  );
  const { data: documents } = useListDocuments(
    { patientId },
    { query: { queryKey: getListDocumentsQueryKey({ patientId }) } }
  );
  const uploadDoc = useUploadDocument();
  const deleteDoc = useDeleteDocument();

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Carregando...</div>;
  }

  if (!patient) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted-foreground">Paciente não encontrado.</p>
        <Link href="/patients" className="text-sm text-primary hover:underline mt-2 inline-block">Voltar</Link>
      </div>
    );
  }

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("patientId", String(patientId));
    formData.append("file", file);
    formData.append("name", file.name);
    uploadDoc.mutate(
      { data: formData as unknown as { patientId: number; file: Blob; name: string } },
      {
        onSuccess: () => {
          toast({ title: "Documento enviado." });
          queryClient.invalidateQueries({ queryKey: getListDocumentsQueryKey({ patientId }) });
        },
        onError: () => toast({ title: "Erro ao enviar documento.", variant: "destructive" }),
      }
    );
    e.target.value = "";
  };

  const handleDeleteDoc = (docId: number, name: string) => {
    if (!confirm(`Remover "${name}"?`)) return;
    deleteDoc.mutate(
      { id: docId },
      {
        onSuccess: () => {
          toast({ title: "Documento removido." });
          queryClient.invalidateQueries({ queryKey: getListDocumentsQueryKey({ patientId }) });
        },
      }
    );
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <Link href="/patients">
            <button className="p-2 hover:bg-accent rounded-lg transition-colors" data-testid="button-back">
              <ArrowLeft className="w-4 h-4" />
            </button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold text-foreground" data-testid="text-patient-name">{patient.name}</h1>
            <p className="text-sm text-muted-foreground">{formatCPF(patient.cpf)}</p>
          </div>
        </div>
        <Link
          href={`/patients/${patientId}/edit`}
          className="inline-flex items-center gap-2 px-3 py-2 border border-input rounded-lg text-sm hover:bg-accent transition-colors"
          data-testid="button-edit-patient"
        >
          <Edit className="w-4 h-4" />
          Editar
        </Link>
      </div>

      {/* Tabs */}
      <div className="border-b border-border">
        <div className="flex gap-1 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`tab-${tab.toLowerCase()}`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      {activeTab === "Dados" && (
        <div className="bg-card border border-card-border rounded-xl p-6 shadow-sm space-y-4">
          <InfoRow icon={<User className="w-4 h-4" />} label="Nome" value={patient.name} />
          <InfoRow icon={<User className="w-4 h-4" />} label="CPF" value={formatCPF(patient.cpf)} />
          <InfoRow icon={<Calendar className="w-4 h-4" />} label="Nascimento" value={formatDate(patient.dateOfBirth)} />
          <InfoRow icon={<Phone className="w-4 h-4" />} label="Telefone" value={patient.phone} />
          {patient.email && <InfoRow icon={<Mail className="w-4 h-4" />} label="E-mail" value={patient.email} />}
          {patient.address && <InfoRow icon={<MapPin className="w-4 h-4" />} label="Endereço" value={patient.address} />}
          {patient.notes && (
            <div className="pt-2 border-t border-border">
              <p className="text-xs text-muted-foreground mb-1">Histórico e observações</p>
              <p className="text-sm text-foreground whitespace-pre-wrap" data-testid="text-patient-notes">{patient.notes}</p>
            </div>
          )}
        </div>
      )}

      {activeTab === "Agendamentos" && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">{appointments?.length ?? 0} consulta{(appointments?.length ?? 0) !== 1 ? "s" : ""}</p>
            <Link href={`/appointments/new?patientId=${patientId}`} className="text-sm text-primary hover:underline flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Agendar
            </Link>
          </div>
          {appointments?.map((a) => (
            <div key={a.id} className="bg-card border border-card-border rounded-xl p-4 flex items-center justify-between shadow-sm" data-testid={`appt-${a.id}`}>
              <div>
                <p className="text-sm font-medium">{formatDateTime(a.scheduledAt)}</p>
                {a.notes && <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-xs">{a.notes}</p>}
              </div>
              <AppointmentStatusBadge status={a.status} />
            </div>
          ))}
          {(!appointments || appointments.length === 0) && (
            <div className="bg-card border border-card-border rounded-xl p-8 text-center text-sm text-muted-foreground shadow-sm">
              Nenhuma consulta registrada.
            </div>
          )}
        </div>
      )}

      {activeTab === "Prontuários" && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">{records?.length ?? 0} registro{(records?.length ?? 0) !== 1 ? "s" : ""}</p>
            <Link href={`/records/new?patientId=${patientId}`} className="text-sm text-primary hover:underline flex items-center gap-1">
              <FileText className="w-3 h-3" /> Novo registro
            </Link>
          </div>
          {records?.map((r) => (
            <Link key={r.id} href={`/records/${r.id}`}>
              <div className="bg-card border border-card-border rounded-xl p-4 hover:shadow-md transition-shadow cursor-pointer shadow-sm" data-testid={`record-${r.id}`}>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium">{formatDate(r.sessionDate)}</p>
                  <RecordTypeBadge type={r.recordType} />
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">{r.content}</p>
              </div>
            </Link>
          ))}
          {(!records || records.length === 0) && (
            <div className="bg-card border border-card-border rounded-xl p-8 text-center text-sm text-muted-foreground shadow-sm">
              Nenhum registro clínico.
            </div>
          )}
        </div>
      )}

      {activeTab === "Pagamentos" && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">{payments?.length ?? 0} pagamento{(payments?.length ?? 0) !== 1 ? "s" : ""}</p>
            <Link href={`/payments/new?patientId=${patientId}`} className="text-sm text-primary hover:underline flex items-center gap-1">
              <CreditCard className="w-3 h-3" /> Registrar
            </Link>
          </div>
          {payments?.map((p) => (
            <div key={p.id} className="bg-card border border-card-border rounded-xl p-4 flex items-center justify-between shadow-sm" data-testid={`payment-${p.id}`}>
              <div>
                <p className="text-sm font-medium">{formatCurrency(p.amount)}</p>
                {p.dueDate && <p className="text-xs text-muted-foreground">Data da sessão: {formatDate(p.dueDate)}</p>}
                {p.paymentDate && <p className="text-xs text-muted-foreground">Pago em: {formatDate(p.paymentDate)}</p>}
              </div>
              <div className="flex items-center gap-2">
                <PaymentStatusBadge status={p.status} />
                <Link
                  href={`/payments/${p.id}/edit`}
                  className="p-1.5 hover:bg-accent rounded text-muted-foreground hover:text-foreground transition-colors"
                  data-testid={`button-edit-payment-${p.id}`}
                >
                  <Edit2 className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
          {(!payments || payments.length === 0) && (
            <div className="bg-card border border-card-border rounded-xl p-8 text-center text-sm text-muted-foreground shadow-sm">
              Nenhum pagamento registrado.
            </div>
          )}
        </div>
      )}

      {activeTab === "Documentos" && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">{documents?.length ?? 0} documento{(documents?.length ?? 0) !== 1 ? "s" : ""}</p>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploadDoc.isPending}
              className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
              data-testid="button-upload-document"
            >
              <Upload className="w-3 h-3" /> {uploadDoc.isPending ? "Enviando..." : "Enviar documento"}
            </button>
            <input type="file" ref={fileRef} className="hidden" onChange={handleUpload} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" data-testid="input-file-upload" />
          </div>
          {documents?.map((doc) => (
            <div key={doc.id} className="bg-card border border-card-border rounded-xl p-4 flex items-center justify-between shadow-sm" data-testid={`document-${doc.id}`}>
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{doc.name}</p>
                  <p className="text-xs text-muted-foreground">{(doc.fileSize / 1024).toFixed(0)} KB &bull; {new Date(doc.createdAt).toLocaleDateString("pt-BR")}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="p-1.5 hover:bg-accent rounded transition-colors text-muted-foreground hover:text-foreground" data-testid={`button-download-doc-${doc.id}`}>
                  <Download className="w-4 h-4" />
                </a>
                <button onClick={() => handleDeleteDoc(doc.id, doc.name)} className="p-1.5 hover:bg-red-50 rounded transition-colors text-muted-foreground hover:text-red-600" data-testid={`button-delete-doc-${doc.id}`}>
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {(!documents || documents.length === 0) && (
            <div className="bg-card border border-card-border rounded-xl p-8 text-center text-sm text-muted-foreground shadow-sm">
              Nenhum documento enviado.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="text-muted-foreground mt-0.5 shrink-0">{icon}</span>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm text-foreground">{value}</p>
      </div>
    </div>
  );
}
