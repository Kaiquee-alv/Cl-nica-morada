import { useState } from "react";
import { Link } from "wouter";
import { useListRecords, getListRecordsQueryKey } from "@workspace/api-client-react";
import { formatDate } from "@/lib/utils";
import { RecordTypeBadge } from "@/components/StatusBadge";
import { Plus, FileText } from "lucide-react";

export default function Records() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const params = {
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  };

  const { data: records, isLoading } = useListRecords(params, {
    query: { queryKey: getListRecordsQueryKey(params) },
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Prontuários</h1>
          <p className="text-sm text-muted-foreground mt-1">{records?.length ?? 0} registro{(records?.length ?? 0) !== 1 ? "s" : ""}</p>
        </div>
        <Link
          href="/records/new"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          data-testid="button-new-record"
        >
          <Plus className="w-4 h-4" />
          Novo registro
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-card border border-card-border rounded-xl p-4 shadow-sm flex flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground">De:</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-3 py-2 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            data-testid="input-records-date-from"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground">Até:</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="px-3 py-2 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            data-testid="input-records-date-to"
          />
        </div>
        {(dateFrom || dateTo) && (
          <button onClick={() => { setDateFrom(""); setDateTo(""); }} className="text-xs text-muted-foreground hover:text-foreground underline" data-testid="button-clear-date-filters">
            Limpar
          </button>
        )}
      </div>

      {/* Records list */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Carregando...</div>
        ) : !records || records.length === 0 ? (
          <div className="bg-card border border-card-border rounded-xl p-12 text-center">
            <FileText className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Nenhum registro encontrado.</p>
          </div>
        ) : (
          records.map((r) => (
            <Link key={r.id} href={`/records/${r.id}`}>
              <div className="bg-card border border-card-border rounded-xl p-4 hover:shadow-md transition-shadow cursor-pointer shadow-sm" data-testid={`record-card-${r.id}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-foreground text-sm">{r.patientName}</span>
                      <span className="text-muted-foreground text-xs">•</span>
                      <span className="text-xs text-muted-foreground">{formatDate(r.sessionDate)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{r.content}</p>
                  </div>
                  <RecordTypeBadge type={r.recordType} />
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
