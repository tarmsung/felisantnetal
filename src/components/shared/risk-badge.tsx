import { StatusBadge } from "@/components/shared/status-badge";
import type { RiskStatus } from "@/types/database";

export function RiskBadge({ status }: { status: RiskStatus }) {
  if (status === "high_risk") {
    return <StatusBadge label="High risk" tone="destructive" />;
  }
  return <StatusBadge label="Normal" tone="success" />;
}
