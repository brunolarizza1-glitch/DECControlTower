import { cn } from "@/lib/utils";
import { StatusType } from "@/lib/types";

interface TrafficLightProps {
  status: StatusType;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const statusToColor = {
  blocked: "red",
  in_progress: "amber", 
  ready: "green",
  not_started: "grey",
  struck: "grey",
};

const sizeClasses = {
  sm: "w-4 h-4",
  md: "w-6 h-6", 
  lg: "w-8 h-8",
};

export function TrafficLight({ status, size = "md", className }: TrafficLightProps) {
  const color = statusToColor[status];
  
  return (
    <div 
      className={cn(
        "traffic-light", 
        color,
        sizeClasses[size],
        className
      )}
      data-testid={`traffic-light-${color}`}
    />
  );
}
