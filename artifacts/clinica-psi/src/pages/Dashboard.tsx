import { useGetDashboardSummary, useGetUpcomingAppointments, useGetMonthlyRevenue } from "@workspace/api-client-react";
import { formatCurrency, formatDateTime, getAppointmentStatusLabel } from "@/lib/utils";
import { AppointmentStatusBadge } from "@/components/StatusBadge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { CalendarClock, Users, DollarSign, AlertCircle, CheckCircle, Calendar } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: upcoming, isLoading: upcomingLoading } = useGetUpcomingAppointments({ limit: 5 });
  const { data: monthlyRevenue } = useGetMonthlyRevenue({ year: new Date().getFullYear() });

  return (
    <div className="p-5 sm:p-7 lg:p-8 max-w-7xl mx-auto space-y-7">
      <div className="relative overflow-hidden rounded-[1.5rem] bg-[linear-gradient(115deg,#123d39_0%,#17685a_56%,#31836e_100%)] px-6 py-7 sm:px-8 sm:py-8 text-white shadow-xl shadow-emerald-950/10">
        <div className="pointer-events-none absolute -right-8 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-1 -top-16 h-56 w-56 rounded-full border border-white/10" />
        <p className="mb-2 text-[10px] font-semibold tracking-[0.2em] text-emerald-100/70">VISÃO GERAL DO CONSULTÓRIO</p>
        <h1 className="text-2xl sm:text-[30px] font-semibold tracking-tight text-white">Seu consultório, em um olhar</h1>
        <p className="relative z-10 text-sm text-emerald-50/75 mt-2 capitalize">
          {new Date().toLocaleDateString("pt-BR", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Calendar className="w-5 h-5 text-blue-600" />}
          label="Consultas hoje"
          value={summaryLoading ? "..." : String(summary?.todayAppointments ?? 0)}
          bg="bg-blue-50"
          data-testid="stat-today-appointments"
        />
        <StatCard
          icon={<Users className="w-5 h-5 text-teal-600" />}
          label="Pacientes no mês"
          value={summaryLoading ? "..." : String(summary?.monthlyPatients ?? 0)}
          bg="bg-teal-50"
          data-testid="stat-monthly-patients"
        />
        <StatCard
          icon={<DollarSign className="w-5 h-5 text-green-600" />}
          label="Faturamento no mês"
          value={summaryLoading ? "..." : formatCurrency(summary?.monthlyRevenue ?? 0)}
          bg="bg-green-50"
          data-testid="stat-monthly-revenue"
        />
        <StatCard
          icon={<AlertCircle className="w-5 h-5 text-yellow-600" />}
          label="Pagamentos pendentes"
          value={summaryLoading ? "..." : String(summary?.pendingPayments ?? 0)}
          bg="bg-yellow-50"
          data-testid="stat-pending-payments"
        />
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={<Users className="w-5 h-5 text-primary" />}
          label="Total de pacientes"
          value={summaryLoading ? "..." : String(summary?.totalPatients ?? 0)}
          bg="bg-accent"
          data-testid="stat-total-patients"
        />
        <StatCard
          icon={<CheckCircle className="w-5 h-5 text-green-600" />}
          label="Realizadas no mês"
          value={summaryLoading ? "..." : String(summary?.completedThisMonth ?? 0)}
          bg="bg-green-50"
          data-testid="stat-completed-month"
        />
        <StatCard
          icon={<AlertCircle className="w-5 h-5 text-red-500" />}
          label="Canceladas no mês"
          value={summaryLoading ? "..." : String(summary?.cancelledThisMonth ?? 0)}
          bg="bg-red-50"
          data-testid="stat-cancelled-month"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming appointments */}
        <div className="bg-card border border-card-border rounded-xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-primary" />
              Próximas consultas
            </h2>
            <Link href="/appointments" className="text-xs text-primary hover:underline">
              Ver todas
            </Link>
          </div>
          {upcomingLoading ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : !upcoming || upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma consulta agendada.</p>
          ) : (
            <ul className="space-y-3">
              {upcoming.map((appt) => (
                <li key={appt.id} className="flex items-center gap-3 p-3 bg-muted rounded-lg" data-testid={`upcoming-appt-${appt.id}`}>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{appt.patientName}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(appt.scheduledAt)}</p>
                  </div>
                  <AppointmentStatusBadge status={appt.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Monthly revenue chart */}
        <div className="bg-card border border-card-border rounded-xl p-5 sm:p-6 shadow-sm">
          <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-primary" />
            Faturamento mensal {new Date().getFullYear()}
          </h2>
          {!monthlyRevenue || monthlyRevenue.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sem dados de faturamento.</p>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={monthlyRevenue} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(160 15% 88%)" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => [formatCurrency(v), "Faturamento"]} />
                <Bar dataKey="revenue" fill="hsl(160 45% 35%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  bg,
  "data-testid": testId,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  bg: string;
  "data-testid"?: string;
}) {
  return (
    <div className="group bg-card border border-card-border rounded-2xl p-5 shadow-sm" data-testid={testId}>
      <div className="flex items-center gap-3.5">
        <div className={`w-11 h-11 rounded-2xl ${bg} flex items-center justify-center ring-1 ring-black/[0.025] transition-transform duration-200 group-hover:scale-105`}>
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
          <p className="mt-1 text-[22px] leading-none font-semibold tracking-tight text-foreground">{value}</p>
        </div>
      </div>
    </div>
  );
}
