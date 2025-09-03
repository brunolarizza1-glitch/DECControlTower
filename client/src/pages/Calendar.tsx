import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusChip } from "@/components/StatusChip";
import { TrafficLight } from "@/components/TrafficLight";
import { useState } from "react";
import { format, startOfWeek, addDays, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval, isToday } from "date-fns";
import { cn } from "@/lib/utils";
import { CalendarData, StatusType, LaneType } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Users, Archive, Copy, MoreVertical } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";

const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function Calendar() {
  const [viewMode, setViewMode] = useState<"week" | "month">("week");
  const [currentView, setCurrentView] = useState<"calendar" | "assignments">("calendar");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [unitFilter, setUnitFilter] = useState("all");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showArchiveDialog, setShowArchiveDialog] = useState(false);
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false);
  const [duplicateTitle, setDuplicateTitle] = useState("");
  
  const { toast } = useToast();

  const { data: calendarData, isLoading } = useQuery<CalendarData>({
    queryKey: ["/api/projects/project-1/calendar"],
  });
  
  const { data: allTasks } = useQuery({
    queryKey: ["/api/projects/project-1/tasks"],
  });
  
  const { data: allGags } = useQuery({
    queryKey: ["/api/projects/project-1/gags"],
  });
  
  const handleArchiveProject = async () => {
    try {
      const response = await fetch('/api/projects/project-1/archive', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archived: true })
      });
      
      if (response.ok) {
        toast({ title: "Project archived", description: "Project has been moved to archive." });
        setShowArchiveDialog(false);
      } else {
        throw new Error('Failed to archive project');
      }
    } catch (error) {
      toast({ title: "Archive failed", description: "Could not archive project.", variant: "destructive" });
    }
  };
  
  const handleDuplicateProject = async () => {
    if (!duplicateTitle.trim()) {
      toast({ title: "Title required", description: "Please enter a title for the duplicated project.", variant: "destructive" });
      return;
    }
    
    try {
      const response = await fetch('/api/projects/project-1/duplicate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: duplicateTitle })
      });
      
      if (response.ok) {
        const result = await response.json();
        toast({ title: "Project duplicated", description: `Created "${result.project.title}" as template.` });
        setShowDuplicateDialog(false);
        setDuplicateTitle("");
      } else {
        throw new Error('Failed to duplicate project');
      }
    } catch (error) {
      toast({ title: "Duplication failed", description: "Could not duplicate project.", variant: "destructive" });
    }
  };

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 }); // Monday
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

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
  
  const filterItems = (scenes: any[], gags: any[]) => {
    let filteredGags = gags;
    
    if (roleFilter !== "all") {
      filteredGags = filteredGags.filter(gag => 
        gag.ownerLane?.includes(roleFilter.replace('_key', '')) || 
        gag.ownerLane === roleFilter
      );
    }
    
    if (statusFilter !== "all") {
      if (statusFilter === "blocked") {
        filteredGags = filteredGags.filter(gag => gag.status === "red" || gag.status === "blocked");
      } else {
        filteredGags = filteredGags.filter(gag => gag.status === statusFilter);
      }
    }
    
    if (unitFilter !== "all") {
      const filteredScenes = scenes.filter(scene => scene.unit === unitFilter);
      const sceneIds = filteredScenes.map(s => s.id);
      filteredGags = filteredGags.filter(gag => sceneIds.includes(gag.sceneId));
    }
    
    return { scenes, gags: filteredGags };
  };
  
  const getTasksByRole = (role: string) => {
    if (!allTasks) return [];
    return allTasks.filter((task: any) => {
      if (statusFilter === "blocked" && task.status !== "red" && task.status !== "blocked") {
        return false;
      }
      return task.ownerLane?.includes(role) || task.assignee?.toLowerCase().includes(role);
    });
  };
  
  const navigateDate = (direction: 'prev' | 'next') => {
    const amount = viewMode === 'week' ? 7 : 30;
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() + (direction === 'next' ? amount : -amount));
      return newDate;
    });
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
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" data-testid="button-project-actions">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setShowDuplicateDialog(true)} data-testid="menu-duplicate-project">
                <Copy className="w-4 h-4 mr-2" />
                Duplicate as Template
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowArchiveDialog(true)} data-testid="menu-archive-project">
                <Archive className="w-4 h-4 mr-2" />
                Archive Project
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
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

        {/* View Toggle */}
        <Tabs value={currentView} onValueChange={(v) => setCurrentView(v as "calendar" | "assignments")} className="ml-4">
          <TabsList>
            <TabsTrigger value="calendar" data-testid="tab-calendar">
              <CalendarIcon className="w-4 h-4 mr-2" />
              Calendar
            </TabsTrigger>
            <TabsTrigger value="assignments" data-testid="tab-assignments">
              <Users className="w-4 h-4 mr-2" />
              Assignments
            </TabsTrigger>
          </TabsList>
        </Tabs>
        
        {/* Navigation */}
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={() => navigateDate('prev')} data-testid="button-nav-prev">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigateDate('next')} data-testid="button-nav-next">
            <ChevronRight className="w-4 h-4" />
          </Button>
          <span className="text-sm font-medium min-w-[120px] text-center">
            {format(currentDate, viewMode === 'week' ? 'MMM d, yyyy' : 'MMMM yyyy')}
          </span>
        </div>
        
        {/* Filters */}
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium">Filters:</span>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-28" data-testid="select-role-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="shop">Shop</SelectItem>
              <SelectItem value="rigging">Rigging</SelectItem>
              <SelectItem value="on_set">On-Set</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={unitFilter} onValueChange={setUnitFilter}>
            <SelectTrigger className="w-24" data-testid="select-unit-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Units</SelectItem>
              <SelectItem value="1st">1st Unit</SelectItem>
              <SelectItem value="2nd">2nd Unit</SelectItem>
              <SelectItem value="VFX">VFX Unit</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-28" data-testid="select-status-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="blocked">Only Reds</SelectItem>
              <SelectItem value="in_progress">Amber</SelectItem>
              <SelectItem value="ready">Green</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {currentView === "calendar" ? (
        /* Calendar Grid */
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          {/* Calendar Header Row */}
          <div className="grid grid-cols-7 bg-secondary">
            {DAYS_OF_WEEK.map((day) => (
              <div key={day} className="p-2 sm:p-4 border-r border-border font-medium text-center last:border-r-0 text-xs sm:text-sm">
                <span className="hidden sm:inline">{day}</span>
                <span className="sm:hidden">{day.slice(0, 3)}</span>
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          {viewMode === "week" ? (
            <div className="grid grid-cols-7 min-h-[600px]">
              {weekDays.map((date) => {
                const dayData = getDayData(date);
                const filteredData = filterItems(dayData.scenes, dayData.gags);
                const dateKey = format(date, "yyyy-MM-dd");
                
                return (
                  <div
                    key={dateKey}
                    className={cn(
                      "border-r border-border border-t p-3 space-y-2 last:border-r-0 cursor-pointer hover:bg-muted/20",
                      "min-h-0 flex flex-col",
                      isToday(date) && "bg-primary/5"
                    )}
                    onClick={() => setSelectedDay(dateKey)}
                  >
                    <div className={cn(
                      "text-sm font-medium mb-2",
                      isToday(date) && "text-primary font-bold"
                    )} data-testid={`date-${dateKey}`}>
                      {format(date, "MMM d")}
                    </div>
                    
                    {/* Scene/Gag Cards */}
                    {filteredData.scenes.map((scene) => {
                      const sceneGags = filteredData.gags.filter(gag => gag.sceneId === scene.id);
                      
                      return sceneGags.map((gag) => {
                        const laneType = determineLaneType(scene, gag);
                        const laneClass = getLaneClass(laneType);
                        
                        return (
                          <div
                            key={`${scene.id}-${gag.id}`}
                            className={cn(
                              "p-2 rounded text-xs hover:shadow-md transition-shadow",
                              laneClass
                            )}
                            data-testid={`calendar-item-${scene.number}-${gag.title.replace(/\s+/g, '-').toLowerCase()}`}
                          >
                            <div className="font-medium">Scene {scene.number}</div>
                            <div className="text-muted-foreground">
                              {laneType.charAt(0).toUpperCase() + laneType.slice(1)}: {gag.title}
                            </div>
                            <div className="flex items-center mt-1">
                              <TrafficLight status={gag.status as StatusType} size="sm" className="mr-2" />
                              <Badge variant={gag.status === 'red' ? 'destructive' : gag.status === 'amber' ? 'secondary' : 'default'} className="text-xs">
                                {gag.ownerLane?.replace('_', ' ') || 'Unassigned'}
                              </Badge>
                            </div>
                          </div>
                        );
                      });
                    })}
                  </div>
                );
              })}
            </div>
          ) : (
            /* Month View */
            <div className="grid grid-cols-7 gap-px bg-border">
              {monthDays.map((date) => {
                const dayData = getDayData(date);
                const filteredData = filterItems(dayData.scenes, dayData.gags);
                const dateKey = format(date, "yyyy-MM-dd");
                const totalItems = filteredData.gags.length;
                
                return (
                  <div
                    key={dateKey}
                    className={cn(
                      "bg-card p-2 min-h-[100px] cursor-pointer hover:bg-muted/20",
                      isToday(date) && "bg-primary/10"
                    )}
                    onClick={() => setSelectedDay(dateKey)}
                  >
                    <div className={cn(
                      "text-sm font-medium mb-1",
                      isToday(date) && "text-primary font-bold"
                    )}>
                      {format(date, "d")}
                    </div>
                    {totalItems > 0 && (
                      <div className="space-y-1">
                        <Badge variant="outline" className="text-xs">
                          {totalItems} item{totalItems !== 1 ? 's' : ''}
                        </Badge>
                        {filteredData.gags.slice(0, 2).map((gag) => (
                          <div key={gag.id} className="text-xs p-1 bg-muted/50 rounded truncate">
                            <TrafficLight status={gag.status as StatusType} size="sm" className="inline mr-1" />
                            {gag.title}
                          </div>
                        ))}
                        {totalItems > 2 && (
                          <div className="text-xs text-muted-foreground">+{totalItems - 2} more</div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Assignments Board */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {["shop", "rigging", "on_set"].map((role) => {
            const roleTasks = getTasksByRole(role);
            
            return (
              <Card key={role} className="h-fit">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between">
                    <span className="capitalize">{role.replace('_', '-')} Key</span>
                    <Badge variant="outline">{roleTasks.length} tasks</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 max-h-[600px] overflow-y-auto" data-testid={`swimlane-${role}`}>
                  {roleTasks.length > 0 ? roleTasks.map((task: any) => (
                    <Card key={task.id} className={cn(
                      "p-3",
                      task.status === 'red' || task.status === 'blocked' ? 'border-red-200 bg-red-50' :
                      task.status === 'amber' || task.status === 'in_progress' ? 'border-yellow-200 bg-yellow-50' :
                      'border-green-200 bg-green-50'
                    )} data-testid={`task-card-${task.id}`}>
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-sm">{task.title}</h4>
                        <StatusChip status={task.status as StatusType} />
                      </div>
                      {task.dueDate && (
                        <div className="text-xs text-muted-foreground mb-2">
                          Due: {format(new Date(task.dueDate), 'MMM d')}
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground mb-2">
                        Scene: {task.sceneNumber || 'TBD'} | Gag: {task.gagTitle || 'General'}  
                      </div>
                      {(task.status === 'red' || task.status === 'blocked') && task.blockerReason && (
                        <div className="text-xs text-red-600 bg-red-100 p-2 rounded mt-2">
                          <strong>Blocked:</strong> {task.blockerReason}
                        </div>
                      )}
                    </Card>
                  )) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No tasks assigned
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Legend - only show for calendar view */}
      {currentView === "calendar" && (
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
      )}

      {/* Day Detail Modal */}
      <Dialog open={!!selectedDay} onOpenChange={() => setSelectedDay(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden" data-testid="dialog-day-detail">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{selectedDay && format(new Date(selectedDay), "MMMM d, yyyy")}</span>
              <Badge variant="outline">
                {getSelectedDayData().scenes.length} scene{getSelectedDayData().scenes.length !== 1 ? 's' : ''}, {getSelectedDayData().gags.length} gag{getSelectedDayData().gags.length !== 1 ? 's' : ''}
              </Badge>
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 overflow-auto max-h-[60vh]">
            {/* Scenes Column */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center">
                <CalendarIcon className="w-4 h-4 mr-2" />
                Scenes
              </h3>
              <div className="space-y-3">
                {getSelectedDayData().scenes.map((scene) => (
                  <Card key={scene.id} className="p-3" data-testid={`scene-card-${scene.number}`}>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">Scene {scene.number}</h4>
                      <TrafficLight status={scene.readiness as StatusType} />
                    </div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <div>Unit: {scene.unit}</div>
                      <div>Location: {scene.location}</div>
                      <div>Pages: {scene.pages || 'TBD'}</div>
                    </div>
                  </Card>
                ))}
                {getSelectedDayData().scenes.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">No scenes scheduled</p>
                )}
              </div>
            </div>
            
            {/* Gags Column */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center">
                <Users className="w-4 h-4 mr-2" />
                Gags
              </h3>
              <div className="space-y-3">
                {getSelectedDayData().gags.map((gag) => {
                  const scene = getSelectedDayData().scenes.find(s => s.id === gag.sceneId);
                  const laneType = scene ? determineLaneType(scene, gag) : 'prep';
                  
                  return (
                    <Card key={gag.id} className={cn(
                      "p-3",
                      laneType === 'prep' && "border-l-4 border-l-prep",
                      laneType === 'test' && "border-l-4 border-l-test",
                      laneType === 'shoot' && "border-l-4 border-l-shoot"
                    )} data-testid={`gag-card-${gag.id}`}>
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium">{gag.title}</h4>
                        <StatusChip status={gag.status as StatusType} />
                      </div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <div>Scene {scene?.number || '?'}</div>
                        <div className="flex items-center space-x-2">
                          <Badge variant="secondary" className="text-xs">{gag.category}</Badge>
                          <Badge variant="outline" className="text-xs">{laneType}</Badge>
                          <Badge variant="outline" className="text-xs">{gag.ownerLane?.replace('_', ' ') || 'Unassigned'}</Badge>
                        </div>
                        {gag.testDate && (
                          <div className="text-xs">Test: {format(new Date(gag.testDate), 'MMM d')}</div>
                        )}
                      </div>
                    </Card>
                  );
                })}
                {getSelectedDayData().gags.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">No gags scheduled</p>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Archive Project Dialog */}
      <Dialog open={showArchiveDialog} onOpenChange={setShowArchiveDialog}>
        <DialogContent data-testid="dialog-archive-project">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Archive className="w-5 h-5 mr-2" />
              Archive Project
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Are you sure you want to archive this project? The project will be moved to your archived projects list and won't appear in the active project list.
            </p>
            <div className="flex space-x-2 pt-4">
              <Button 
                variant="outline" 
                onClick={() => setShowArchiveDialog(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleArchiveProject}
                className="flex-1"
                data-testid="button-confirm-archive"
              >
                Archive Project
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Duplicate Project Dialog */}
      <Dialog open={showDuplicateDialog} onOpenChange={setShowDuplicateDialog}>
        <DialogContent data-testid="dialog-duplicate-project">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Copy className="w-5 h-5 mr-2" />
              Duplicate Project as Template
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This will create a copy of the current project with all scenes and gags, but without specific dates or assignments. Perfect for creating project templates.
            </p>
            <div className="space-y-2">
              <label className="text-sm font-medium">Project Title</label>
              <Input 
                value={duplicateTitle}
                onChange={(e) => setDuplicateTitle(e.target.value)}
                placeholder="Enter title for duplicated project..."
                data-testid="input-duplicate-title"
              />
            </div>
            <div className="flex space-x-2 pt-4">
              <Button 
                variant="outline" 
                onClick={() => {setShowDuplicateDialog(false); setDuplicateTitle("");}}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleDuplicateProject}
                disabled={!duplicateTitle.trim()}
                className="flex-1"
                data-testid="button-confirm-duplicate"
              >
                Create Template
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
