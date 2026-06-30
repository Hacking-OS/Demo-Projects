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

export function statusLabel(status: string) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}
