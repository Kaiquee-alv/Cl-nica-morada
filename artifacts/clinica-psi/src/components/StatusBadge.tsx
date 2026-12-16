import { cn } from "@/lib/utils";
import { getAppointmentStatusLabel, getPaymentStatusLabel, getRecordTypeLabel } from "@/lib/utils";

function Badge({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium", className)}>
      {children}
    </span>
  );
}

export function AppointmentStatusBadge({ status }: { status: string }) {
  const classes: Record<string, string> = {
    scheduled: "bg-blue-100 text-blue-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-gray-100 text-gray-600",
    no_show: "bg-orange-100 text-orange-700",
  };
  return (
    <Badge className={classes[status] ?? "bg-gray-100 text-gray-600"} data-testid={`badge-status-${status}`}>
      {getAppointmentStatusLabel(status)}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: string }) {
  const classes: Record<string, string> = {
    paid: "bg-green-100 text-green-700",
    pending: "bg-yellow-100 text-yellow-700",
    exempt: "bg-gray-100 text-gray-600",
  };
  return (
    <Badge className={classes[status] ?? "bg-gray-100 text-gray-600"}>
      {getPaymentStatusLabel(status)}
    </Badge>
  );
}

export function RecordTypeBadge({ type }: { type: string }) {
  const classes: Record<string, string> = {
    evolution: "bg-teal-100 text-teal-700",
    report: "bg-purple-100 text-purple-700",
    initial_assessment: "bg-blue-100 text-blue-700",
    other: "bg-gray-100 text-gray-600",
  };
  return (
    <Badge className={classes[type] ?? "bg-gray-100 text-gray-600"}>
      {getRecordTypeLabel(type)}
    </Badge>
  );
}
