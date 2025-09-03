import { cn } from "@/lib/utils";
import { StatusType } from "@/lib/types";

interface StatusChipProps {
  status: StatusType;
  className?: string;
  children?: React.ReactNode;
}

const statusStyles = {
  blocked: "status-blocked",
  in_progress: "status-progress", 
  ready: "status-ready",
  not_started: "status-not-started",
  struck: "status-struck",
};

const statusLabels = {
  blocked: "Blocked",
  in_progress: "In Progress",
  ready: "Ready", 
  not_started: "Not Started",
  struck: "Struck",
};

export function StatusChip({ status, className, children }: StatusChipProps) {
  return (
    <span 
      className={cn("status-chip", statusStyles[status], className)}
      data-testid={`status-${status}`}
    >
      {children || statusLabels[status]}
    </span>
  );
}
