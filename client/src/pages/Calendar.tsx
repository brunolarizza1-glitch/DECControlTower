import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusChip } from "@/components/StatusChip";
import { TrafficLight } from "@/components/TrafficLight";
import { useState } from "react";
import { format, startOfWeek, addDays, isSameDay } from "date-fns";
import { cn } from "@/lib/utils";
import { CalendarData, StatusType, LaneType } from "@/lib/types";

const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function Calendar() {
  const [viewMode, setViewMode] = useState<"week" | "month">("week");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [currentWeek, setCurrentWeek] = useState(new Date());

  const { data: calendarData, isLoading } = useQuery<CalendarData>({
    queryKey: ["/api/projects/project-1/calendar"],
  });

  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 }); // Monday
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getLaneClass = (type: string): string => {
    switch (type.toLowerCase()) {
      case "prep": return "lane-prep";
      case "test": return "lane-test"; 
      case "shoot": return "lane-shoot";
      default: return "";
    }
  };

  const determineLaneType = (scene: any, gag: any): LaneType => {
    const today = new Date();
    const shootDate = new Date(scene.shootDate);
    const testDate = gag.testDate ? new Date(gag.testDate) : null;
    
    if (testDate && isSameDay(testDate, today)) {
      return "test";
    } else if (isSameDay(shootDate, today)) {
      return "shoot";
    } else {
      return "prep";
    }
  };

  const getDayData = (date: Date) => {
    if (!calendarData) return { scenes: [], gags: [] };
    const dateKey = format(date, "yyyy-MM-dd");
    return calendarData[dateKey] || { scenes: [], gags: [] };
  };

  const getSelectedDayData = () => {
    if (!selectedDay || !calendarData) return { scenes: [], gags: [] };
    return calendarData[selectedDay] || { scenes: [], gags: [] };
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-32 mb-6"></div>
          <div className="h-96 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Calendar Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <h2 className="text-2xl font-bold text-foreground">Calendar</h2>
          <div className="flex bg-secondary rounded-md">
            <Button
              variant={viewMode === "week" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("week")}
              data-testid="button-view-week"
            >
              Week
            </Button>
            <Button
              variant={viewMode === "month" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("month")}
              data-testid="button-view-month"
            >
              Month
            </Button>
          </div>
        </div>

        {/* Calendar Filters */}
        <div className="flex items-center space-x-3">
          <span className="text-sm font-medium">Filters:</span>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-32" data-testid="select-role-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="shop">Shop Key</SelectItem>
              <SelectItem value="rigging">Rigging Key</SelectItem>
              <SelectItem value="on_set">On-Set Key</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32" data-testid="select-status-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="blocked">Only Reds</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="ready">Ready</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        {/* Calendar Header Row */}
        <div className="grid grid-cols-7 bg-secondary">
          {DAYS_OF_WEEK.map((day) => (
            <div key={day} className="p-4 border-r border-border font-medium text-center last:border-r-0">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Week */}
        <div className="grid grid-cols-7 min-h-[600px]">
          {weekDays.map((date, index) => {
            const dayData = getDayData(date);
            const dateKey = format(date, "yyyy-MM-dd");
            
            return (
              <div
                key={dateKey}
                className="border-r border-border p-2 space-y-2 last:border-r-0"
              >
                <div className="text-sm font-medium mb-2" data-testid={`date-${dateKey}`}>
                  {format(date, "MMM d")}
                </div>
                
                {/* Scene/Gag Cards */}
                {dayData.scenes.map((scene) => {
                  const sceneGags = dayData.gags.filter(gag => gag.sceneId === scene.id);
                  
                  return sceneGags.map((gag) => {
                    const laneType = determineLaneType(scene, gag);
                    const laneClass = getLaneClass(laneType);
                    
                    return (
                      <div
                        key={`${scene.id}-${gag.id}`}
                        className={cn(
                          "p-2 rounded text-xs cursor-pointer hover:shadow-md transition-shadow",
                          laneClass
                        )}
                        onClick={() => setSelectedDay(dateKey)}
                        data-testid={`calendar-item-${scene.number}-${gag.title.replace(/\s+/g, '-').toLowerCase()}`}
                      >
                        <div className="font-medium">Scene {scene.number}</div>
                        <div className="text-muted-foreground">
                          {laneType.charAt(0).toUpperCase() + laneType.slice(1)}: {gag.title}
                        </div>
                        <div className="flex items-center mt-1">
                          <TrafficLight status={gag.status as StatusType} size="sm" className="mr-2" />
                          <StatusChip status={gag.status as StatusType} className="text-xs px-2 py-0.5" />
                        </div>
                      </div>
                    );
                  });
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-6 flex items-center justify-center space-x-8">
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: "hsl(var(--prep))" }}></div>
          <span className="text-sm">Prep</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: "hsl(var(--test))" }}></div>
          <span className="text-sm">Test</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: "hsl(var(--shoot))" }}></div>
          <span className="text-sm">Shoot</span>
        </div>
      </div>

      {/* Day Detail Modal */}
      <Dialog open={!!selectedDay} onOpenChange={() => setSelectedDay(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden" data-testid="dialog-day-detail">
          <DialogHeader>
            <DialogTitle>
              {selectedDay && format(new Date(selectedDay), "MMMM d, yyyy")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 overflow-auto max-h-96">
            {getSelectedDayData().scenes.map((scene) => {
              const sceneGags = getSelectedDayData().gags.filter(gag => gag.sceneId === scene.id);
              
              return (
                <div key={scene.id} className="bg-secondary rounded-lg p-4" data-testid={`scene-card-${scene.number}`}>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium">Scene {scene.number} - {scene.location}</h4>
                    <TrafficLight status={scene.readiness as StatusType} />
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">
                    Unit: {scene.unit} | Location: {scene.location}
                  </p>
                  <div className="space-y-2">
                    {sceneGags.map((gag) => (
                      <div key={gag.id} className="flex items-center justify-between">
                        <span className="text-sm">{gag.title}</span>
                        <StatusChip status={gag.status as StatusType} />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
