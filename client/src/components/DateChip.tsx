import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { CalendarIcon, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface DateChipProps {
  label: string;
  date?: Date | null;
  onDateChange: (date: Date | null) => void;
  variant?: "shoot" | "test" | "due" | "default";
  className?: string;
}

const variantStyles = {
  shoot: "bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-200",
  test: "bg-green-100 text-green-800 border-green-200 hover:bg-green-200", 
  due: "bg-red-100 text-red-800 border-red-200 hover:bg-red-200",
  default: "bg-muted text-muted-foreground border-border hover:bg-muted/80"
};

export function DateChip({ label, date, onDateChange, variant = "default", className }: DateChipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [timeInput, setTimeInput] = useState(
    date ? format(date, "HH:mm") : "09:00"
  );
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(date || undefined);

  const handleDateSelect = (newDate: Date | undefined) => {
    if (!newDate) return;
    
    // Combine selected date with time input
    const [hours, minutes] = timeInput.split(':').map(Number);
    const combinedDate = new Date(newDate);
    combinedDate.setHours(hours, minutes, 0, 0);
    
    setSelectedDate(combinedDate);
    onDateChange(combinedDate);
    setIsOpen(false);
  };

  const handleTimeChange = (newTime: string) => {
    setTimeInput(newTime);
    
    if (selectedDate) {
      const [hours, minutes] = newTime.split(':').map(Number);
      const updatedDate = new Date(selectedDate);
      updatedDate.setHours(hours, minutes, 0, 0);
      setSelectedDate(updatedDate);
      onDateChange(updatedDate);
    }
  };

  const formatDisplayDate = (date: Date) => {
    return format(date, "EEE MMM d, HH:mm");
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "h-auto px-3 py-2 text-sm font-medium rounded-full border",
            variantStyles[variant],
            !date && "text-muted-foreground",
            className
          )}
          data-testid={`date-chip-${label.toLowerCase().replace(' ', '-')}`}
        >
          <CalendarIcon className="w-3 h-3 mr-2" />
          {date ? `${label}: ${formatDisplayDate(date)}` : `${label}: Not set`}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-4" align="start">
        <div className="space-y-4">
          <div className="text-sm font-medium">{label} Date & Time</div>
          
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={handleDateSelect}
            initialFocus
          />
          
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <Input
              type="time"
              value={timeInput}
              onChange={(e) => handleTimeChange(e.target.value)}
              className="w-24"
              data-testid={`time-input-${label.toLowerCase().replace(' ', '-')}`}
            />
          </div>
          
          {date && (
            <div className="flex justify-between pt-2 border-t">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onDateChange(null);
                  setSelectedDate(undefined);
                  setIsOpen(false);
                }}
                data-testid={`button-clear-${label.toLowerCase().replace(' ', '-')}`}
              >
                Clear Date
              </Button>
              <Button
                size="sm"
                onClick={() => setIsOpen(false)}
                data-testid={`button-close-${label.toLowerCase().replace(' ', '-')}`}
              >
                Done
              </Button>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}