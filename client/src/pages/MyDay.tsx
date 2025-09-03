import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusChip } from "@/components/StatusChip";
import { Badge } from "@/components/ui/badge";
import { StatusType } from "@/lib/types";
import { Calendar, Camera, AlertTriangle, CheckCircle2, Eye, Plus } from "lucide-react";
import { format, isToday, isTomorrow, addDays, isWithinInterval } from "date-fns";
import { TaskForm } from "@/components/forms/TaskForm";
import { useState } from "react";

export default function MyDay() {
  const [showTaskForm, setShowTaskForm] = useState(false);
  
  const { data: tasks, isLoading } = useQuery({
    queryKey: ["/api/users/user-1/tasks"],
  });

  const { data: gags } = useQuery({
    queryKey: ["/api/projects/project-1/gags"],
  });

  const { data: scenes } = useQuery({
    queryKey: ["/api/projects/project-1/scenes"],
  });

  const getGagInfo = (gagId: string) => {
    return gags?.find((g: any) => g.id === gagId);
  };

  const getSceneInfo = (gagId: string) => {
    const gag = getGagInfo(gagId);
    if (!gag) return null;
    return scenes?.find((s: any) => s.id === gag.sceneId);
  };

  const todayTasks = tasks?.filter((task: any) => 
    task.dueDate && isToday(new Date(task.dueDate))
  ) || [];

  const next48hTasks = tasks?.filter((task: any) => {
    if (!task.dueDate) return false;
    const dueDate = new Date(task.dueDate);
    const tomorrow = addDays(new Date(), 1);
    const dayAfter = addDays(new Date(), 2);
    return isWithinInterval(dueDate, { start: tomorrow, end: dayAfter });
  }) || [];

  const TaskCard = ({ task }: { task: any }) => {
    const gag = getGagInfo(task.gagId);
    const scene = getSceneInfo(task.gagId);

    return (
      <Card className="hover:shadow-md transition-shadow" data-testid={`task-card-${task.id}`}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-base">{task.title}</CardTitle>
              <div className="text-sm text-muted-foreground mt-1">
                Scene {scene?.number} • {gag?.title}
              </div>
            </div>
            <StatusChip status={task.status as StatusType} />
          </div>
          
          {task.dueDate && (
            <div className="flex items-center text-sm text-muted-foreground">
              <Calendar className="w-4 h-4 mr-2" />
              Due: {format(new Date(task.dueDate), "MMM d, h:mm a")}
            </div>
          )}
        </CardHeader>

        <CardContent className="pt-0">
          <div className="space-y-3">
            {task.status === "blocked" && task.blockerReason && (
              <div className="flex items-start space-x-2 text-sm text-destructive bg-destructive/10 p-2 rounded">
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{task.blockerReason}</span>
              </div>
            )}

            <div className="flex items-center space-x-2">
              <Badge variant="outline" className="text-xs">
                {gag?.category}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {gag?.ownerLane}
              </Badge>
              {gag?.risk && (
                <Badge 
                  variant="outline" 
                  className={`text-xs ${
                    gag.risk === 'H' ? 'border-red-200 text-red-700' : 
                    gag.risk === 'M' ? 'border-yellow-200 text-yellow-700' : 
                    'border-green-200 text-green-700'
                  }`}
                >
                  Risk: {gag.risk}
                </Badge>
              )}
            </div>

            {/* Quick Actions */}
            <div className="flex items-center space-x-2 pt-2">
              <Button 
                size="sm" 
                variant="default"
                disabled={task.status === "ready"}
                data-testid={`button-complete-${task.id}`}
              >
                <CheckCircle2 className="w-4 h-4 mr-1" />
                Complete
              </Button>
              <Button 
                size="sm" 
                variant="outline"
                data-testid={`button-report-blocker-${task.id}`}
              >
                <AlertTriangle className="w-4 h-4 mr-1" />
                Report Blocker
              </Button>
              <Button 
                size="sm" 
                variant="outline"
                data-testid={`button-add-photo-${task.id}`}
              >
                <Camera className="w-4 h-4 mr-1" />
                Add Photo
              </Button>
              <Button 
                size="sm" 
                variant="ghost"
                data-testid={`button-view-context-${task.id}`}
              >
                <Eye className="w-4 h-4 mr-1" />
                View Scene
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-32"></div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-foreground">My Day</h2>
        <Button onClick={() => setShowTaskForm(true)} data-testid="button-add-task">
          <Plus className="w-4 h-4 mr-2" />
          Add Task
        </Button>
      </div>

      {/* Due Today Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-4 flex items-center">
          Due Today
          {todayTasks.length > 0 && (
            <Badge variant="destructive" className="ml-2">
              {todayTasks.length}
            </Badge>
          )}
        </h3>
        
        {todayTasks.length > 0 ? (
          <div className="space-y-4">
            {todayTasks.map((task: any) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        ) : (
          <div className="text-center py-8 bg-card border border-border rounded-lg">
            <CheckCircle2 className="w-12 h-12 text-success mx-auto mb-3" />
            <p className="text-muted-foreground">No tasks due today! Great work.</p>
          </div>
        )}
      </div>

      {/* Next 48 Hours Section */}
      <div>
        <h3 className="text-lg font-semibold mb-4 flex items-center">
          Next 48 Hours
          {next48hTasks.length > 0 && (
            <Badge variant="secondary" className="ml-2">
              {next48hTasks.length}
            </Badge>
          )}
        </h3>
        
        {next48hTasks.length > 0 ? (
          <div className="space-y-4">
            {next48hTasks.map((task: any) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        ) : (
          <div className="text-center py-8 bg-card border border-border rounded-lg">
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No upcoming tasks in the next 48 hours.</p>
          </div>
        )}
      </div>

      {/* Summary Stats */}
      {(todayTasks.length > 0 || next48hTasks.length > 0) && (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-foreground">{todayTasks.length}</div>
              <div className="text-sm text-muted-foreground">Due Today</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-foreground">{next48hTasks.length}</div>
              <div className="text-sm text-muted-foreground">Next 48h</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-success">
                {[...todayTasks, ...next48hTasks].filter((t: any) => t.status === "ready").length}
              </div>
              <div className="text-sm text-muted-foreground">Ready</div>
            </CardContent>
          </Card>
        </div>
      )}
      
      <TaskForm open={showTaskForm} onOpenChange={setShowTaskForm} />
    </div>
  );
}
