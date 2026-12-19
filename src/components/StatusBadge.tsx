const tone: Record<string, string> = {
  RECEIVED: "info", CHECKING: "warn", AWAITING_PAYMENT: "warn", PAID: "ok", SEPARATING: "info", READY_FOR_PICKUP: "ok", PICKED_UP: "ok", COMPLETED: "ok", CANCELLED: "bad",
  PENDING_VERIFICATION: "warn", PENDING_APPROVAL: "warn", APPROVED: "ok", REJECTED: "bad", BLOCKED: "bad", INACTIVE: "",
};
export function StatusBadge({ status, label }: { status: string; label: string }) {
  return <span className={`badge ${tone[status] ?? ""}`}>{label}</span>;
}
