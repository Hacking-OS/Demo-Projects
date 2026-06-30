import { PurchaseStatus } from "../types";

const STATUS_LABELS: Record<PurchaseStatus, string> = {
  PENDING: "Pending",
  PARTIAL: "Partial",
  PAID: "Paid",
  OVERDUE: "Overdue",
  CANCELLED: "Cancelled",
  WRITTEN_OFF: "Written Off",
};

interface Props {
  value: PurchaseStatus;
  onChange: (status: PurchaseStatus) => void;
  disabled?: boolean;
}

export function StatusSelect({ value, onChange, disabled }: Props) {
  return (
    <select
      className="input status-select"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value as PurchaseStatus)}
    >
      {(Object.keys(STATUS_LABELS) as PurchaseStatus[]).map((s) => (
        <option key={s} value={s}>
          {STATUS_LABELS[s]}
        </option>
      ))}
    </select>
  );
}

export function statusLabel(status: PurchaseStatus) {
  return STATUS_LABELS[status];
}
