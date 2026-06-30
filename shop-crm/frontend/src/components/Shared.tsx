export function Alert({
  type = "info",
  children,
}: {
  type?: "info" | "error" | "success";
  children: React.ReactNode;
}) {
  return <div className={`alert alert-${type}`}>{children}</div>;
}

export function fmtMoney(value: number | string) {
  return `$${Number(value).toFixed(2)}`;
}

export function fmtDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString();
}

export function statusClass(status: string) {
  return `status-pill status-${status.toLowerCase()}`;
}
