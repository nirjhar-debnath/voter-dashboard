import { CheckCircle2, Clock, Loader2, AlertTriangle, XCircle } from "lucide-react";

const MAP: Record<string, { label: string; cls: string; icon: React.ReactNode; spin?: boolean }> = {
  queued: { label: "Queued", cls: "bg-slate-100 text-slate-600", icon: <Clock className="h-3.5 w-3.5" /> },
  processing: { label: "Processing", cls: "bg-amber-100 text-amber-700", icon: <Loader2 className="h-3.5 w-3.5 animate-spin" /> },
  done: { label: "Done", cls: "bg-emerald-100 text-emerald-700", icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
  partial: { label: "Partial", cls: "bg-orange-100 text-orange-700", icon: <AlertTriangle className="h-3.5 w-3.5" /> },
  error: { label: "Error", cls: "bg-rose-100 text-rose-700", icon: <XCircle className="h-3.5 w-3.5" /> },
};

export function StatusBadge({ status }: { status: string }) {
  const s = MAP[status] ?? MAP.queued;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${s.cls}`}>
      {s.icon}
      {s.label}
    </span>
  );
}
