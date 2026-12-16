import { useState } from "react";
import { Link } from "wouter";
import { useListPatients, useDeletePatient, getListPatientsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDate, formatCPF } from "@/lib/utils";
import { Search, Plus, Trash2, Eye, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Patients() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useListPatients({ search: search || undefined, page, limit: 20 });
  const deletePatient = useDeletePatient();

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Deseja remover o paciente "${name}"? Esta ação não pode ser desfeita.`)) return;
    deletePatient.mutate(
      { id },
      {
        onSuccess: () => {
          toast({ title: "Paciente removido com sucesso." });
          queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey() });
        },
        onError: () => toast({ title: "Erro ao remover paciente.", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Pacientes</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {data?.total ?? 0} paciente{(data?.total ?? 0) !== 1 ? "s" : ""} cadastrado{(data?.total ?? 0) !== 1 ? "s" : ""}
          </p>
        </div>
        <Link
          href="/patients/new"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          data-testid="button-new-patient"
        >
          <Plus className="w-4 h-4" />
          Novo Paciente
        </Link>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="search"
          placeholder="Buscar por nome..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="w-full pl-9 pr-4 py-2 bg-card border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          data-testid="input-search-patients"
        />
      </div>

      {/* Table */}
      <div className="bg-card border border-card-border rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Carregando...</div>
        ) : !data?.patients || data.patients.length === 0 ? (
          <div className="p-12 text-center">
            <User className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Nenhum paciente encontrado.</p>
            <Link href="/patients/new" className="text-sm text-primary hover:underline mt-2 inline-block">
              Cadastrar primeiro paciente
            </Link>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Nome</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider hidden md:table-cell">CPF</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider hidden md:table-cell">Nascimento</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Telefone</th>
                <th className="text-right px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.patients.map((p) => (
                <tr key={p.id} className="hover:bg-muted/30 transition-colors" data-testid={`row-patient-${p.id}`}>
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-foreground">{p.name}</p>
                      <p className="text-xs text-muted-foreground md:hidden">{formatCPF(p.cpf)}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{formatCPF(p.cpf)}</td>
                  <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{formatDate(p.dateOfBirth)}</td>
                  <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">{p.phone}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/patients/${p.id}`}
                        className="p-1.5 hover:bg-accent rounded text-muted-foreground hover:text-foreground transition-colors"
                        data-testid={`button-view-patient-${p.id}`}
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleDelete(p.id, p.name)}
                        className="p-1.5 hover:bg-red-50 rounded text-muted-foreground hover:text-red-600 transition-colors"
                        data-testid={`button-delete-patient-${p.id}`}
                      >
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

      {/* Pagination */}
      {data && data.total > data.limit && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Mostrando {((page - 1) * data.limit) + 1}–{Math.min(page * data.limit, data.total)} de {data.total}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1 text-sm border border-input rounded-lg hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="button-prev-page"
            >
              Anterior
            </button>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={page * data.limit >= data.total}
              className="px-3 py-1 text-sm border border-input rounded-lg hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="button-next-page"
            >
              Próxima
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
