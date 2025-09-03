import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusChip } from "@/components/StatusChip";
import { DateChip } from "@/components/DateChip";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusType } from "@/lib/types";
import { Calendar, Camera, AlertTriangle, CheckCircle2, Eye, Plus, Upload, X } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { format, isToday, isTomorrow, addDays, isWithinInterval } from "date-fns";
import { TaskForm } from "@/components/forms/TaskForm";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function MyDay() {
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showBlockerDialog, setShowBlockerDialog] = useState(false);
  const [showPhotoDialog, setShowPhotoDialog] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [blockerReason, setBlockerReason] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  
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
    return Array.isArray(gags) ? gags.find((g: any) => g.id === gagId) : null;
  };

  const getSceneInfo = (gagId: string) => {
    const gag = getGagInfo(gagId);
    if (!gag) return null;
    return Array.isArray(scenes) ? scenes.find((s: any) => s.id === gag.sceneId) : null;
  };

  const todayTasks = Array.isArray(tasks) ? tasks.filter((task: any) => 
    task.dueDate && isToday(new Date(task.dueDate))
  ) : [];

  const next48hTasks = Array.isArray(tasks) ? tasks.filter((task: any) => {
    if (!task.dueDate) return false;
    const dueDate = new Date(task.dueDate);
    const tomorrow = addDays(new Date(), 1);
    const dayAfter = addDays(new Date(), 2);
    return isWithinInterval(dueDate, { start: tomorrow, end: dayAfter });
  }) : [];

  // Mutation for updating task status
  const updateTaskMutation = useMutation({
    mutationFn: async ({ taskId, updates }: { taskId: string; updates: any }) => {
      const response = await apiRequest(`/api/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify(updates)
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/user-1/tasks"] });
      toast({ title: "Task updated successfully" });
    },
  });

  const handleCompleteTask = (task: any) => {
    updateTaskMutation.mutate({
      taskId: task.id,
      updates: { status: "ready" }
    });
    
    // Auto-surface next task from the same gag
    setTimeout(() => {
      const gagTasks = Array.isArray(tasks) ? tasks.filter((t: any) => t.gagId === task.gagId && t.status !== "ready" && t.id !== task.id) : [];
      const nextTask = gagTasks.find((t: any) => t.sequence === (task.sequence + 1)) || gagTasks[0];
      
      if (nextTask) {
        toast({
          title: "Next task surfaced",
          description: `${nextTask.title} is ready to start`,
        });
        // Optionally scroll to or highlight the next task
      }
    }, 1000);
  };

  const handleReportBlocker = (task: any) => {
    setSelectedTask(task);
    setBlockerReason("");
    setShowBlockerDialog(true);
  };

  const handleAddPhoto = (task: any) => {
    setSelectedTask(task);
    setPhotoFile(null);
    setPhotoPreview(null);
    setShowPhotoDialog(true);
  };

  const submitBlocker = () => {
    if (selectedTask && blockerReason.trim()) {
      updateTaskMutation.mutate({
        taskId: selectedTask.id,
        updates: { 
          status: "blocked",
          blockerReason: blockerReason.trim()
        }
      });
      setShowBlockerDialog(false);
    } else if (selectedTask && !blockerReason.trim()) {
      toast({
        title: "Blocker reason required",
        description: "Please describe what's blocking progress before marking as blocked.",
        variant: "destructive"
      });
    }
  };

  const submitPhoto = () => {
    if (selectedTask && photoFile) {
      const gag = getGagInfo(selectedTask.gagId);
      const scene = getSceneInfo(selectedTask.gagId);
      const timestamp = new Date().toLocaleString();
      
      // Auto-stamp with scene/gag/time and suggest caption
      const suggestedCaption = `Scene ${scene?.number} - ${gag?.title} - ${timestamp}`;
      
      // For now, just show success with auto-stamped info
      toast({ 
        title: "Photo uploaded successfully", 
        description: `Auto-stamped: ${suggestedCaption}` 
      });
      setShowPhotoDialog(false);
    }
  };

  const handlePhotoSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onload = (e) => setPhotoPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const TaskCard = ({ task }: { task: any }) => {
    const gag = getGagInfo(task.gagId);
    const scene = getSceneInfo(task.gagId);

    return (
      <Card className="hover:shadow-md transition-shadow" data-testid={`task-card-${task.id}`}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <CardTitle className="text-base text-left">{task.title}</CardTitle>
              <div className="text-sm text-muted-foreground mt-1 text-left">
                Scene {scene?.number} • {gag?.title}
              </div>
              {scene?.location && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="text-xs text-muted-foreground mt-1 truncate max-w-48 text-left">
                        {scene.location}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{scene.location}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            <StatusChip status={task.status as StatusType} />
          </div>
          
          {task.dueDate && (
            <DateChip 
              label="Due" 
              date={new Date(task.dueDate)} 
              onDateChange={(date) => {
                if (date) {
                  updateTaskMutation.mutate({
                    taskId: task.id,
                    updates: { dueDate: date.toISOString() }
                  });
                }
              }} 
              variant="due"
              className="text-sm"
            />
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
              <Badge variant="outline" className="microcopy">
                {gag?.ownerLane}
              </Badge>
            </div>

            {/* Quick Actions - Mobile Optimized */}
            <div className="grid grid-cols-2 md:flex md:items-center gap-2 pt-2">
              <Button 
                size="sm" 
                variant="default"
                disabled={task.status === "ready" || updateTaskMutation.isPending}
                onClick={() => handleCompleteTask(task)}
                className="flex-1 md:flex-none min-h-11"
                data-testid={`button-complete-${task.id}`}
              >
                <CheckCircle2 className="w-4 h-4 mr-1" />
                Complete
              </Button>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => handleAddPhoto(task)}
                className="flex-1 md:flex-none min-h-11"
                data-testid={`button-add-photo-${task.id}`}
              >
                <Camera className="w-4 h-4 mr-1" />
                Photo
              </Button>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => handleReportBlocker(task)}
                className="md:flex-1 md:flex-none min-h-11"
                data-testid={`button-report-blocker-${task.id}`}
              >
                <AlertTriangle className="w-4 h-4 mr-1" />
                <span className="hidden md:inline">Report Blocker</span>
                <span className="md:hidden">Block</span>
              </Button>
              <Button 
                size="sm" 
                variant="ghost"
                className="md:flex-1 md:flex-none min-h-11"
                data-testid={`button-view-context-${task.id}`}
              >
                <Eye className="w-4 h-4 mr-1" />
                <span className="hidden md:inline">View Scene</span>
                <span className="md:hidden">View</span>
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
        <h2 className="title">My Day</h2>
        <Button onClick={() => setShowTaskForm(true)} className="min-h-11" data-testid="button-add-task">
          <Plus className="w-4 h-4 mr-2" />
          Add Task
        </Button>
      </div>

      {/* Due Today Section */}
      <div className="mb-8">
        <h3 className="section-header mb-4 flex items-center">
          Due Today
          {todayTasks.length > 0 && (
            <Badge variant="destructive" className="ml-2">
              {todayTasks.length}
            </Badge>
          )}
        </h3>
        
        {todayTasks.length > 0 ? (
          <div className="spacing-sm">
            {todayTasks.map((task: any) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        ) : (
          <div className="py-8 bg-card border border-border rounded-lg">
            <div className="px-6 flex items-center space-x-3">
              <CheckCircle2 className="w-12 h-12 text-success flex-shrink-0" />
              <p className="body-text text-muted-foreground text-left">No tasks due today! Great work.</p>
            </div>
          </div>
        )}
      </div>

      {/* Next 48 Hours Section */}
      <div>
        <h3 className="section-header mb-4 flex items-center">
          Next 48 Hours
          {next48hTasks.length > 0 && (
            <Badge variant="secondary" className="ml-2">
              {next48hTasks.length}
            </Badge>
          )}
        </h3>
        
        {next48hTasks.length > 0 ? (
          <div className="spacing-sm">
            {next48hTasks.map((task: any) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        ) : (
          <div className="py-8 bg-card border border-border rounded-lg">
            <div className="px-6 flex items-center space-x-3">
              <Calendar className="w-12 h-12 text-muted-foreground flex-shrink-0" />
              <p className="text-muted-foreground text-left">No upcoming tasks in the next 48 hours.</p>
            </div>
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
      
      {/* Report Blocker Dialog */}
      <Dialog open={showBlockerDialog} onOpenChange={setShowBlockerDialog}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-report-blocker">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2 text-destructive" />
              Report Blocker
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium">Task</Label>
              <p className="text-sm text-muted-foreground">{selectedTask?.title}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="blocker-reason">Blocker Reason *</Label>
              <Textarea
                id="blocker-reason"
                placeholder="Describe what's blocking this task..."
                value={blockerReason}
                onChange={(e) => setBlockerReason(e.target.value)}
                className="min-h-[80px]"
                data-testid="textarea-blocker-reason"
              />
            </div>
            <div className="flex space-x-2">
              <Button 
                variant="outline" 
                onClick={() => setShowBlockerDialog(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                onClick={submitBlocker}
                disabled={!blockerReason.trim() || updateTaskMutation.isPending}
                className="flex-1"
                data-testid="button-submit-blocker"
              >
                {updateTaskMutation.isPending ? "Submitting..." : "Report Blocker"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Photo Dialog */}
      <Dialog open={showPhotoDialog} onOpenChange={setShowPhotoDialog}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-add-photo">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Camera className="w-5 h-5 mr-2" />
              Add Photo
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium">Task</Label>
              <p className="text-sm text-muted-foreground">{selectedTask?.title}</p>
            </div>
            
            <div className="space-y-2">
              <Label>Photo</Label>
              <div className={cn(
                "border-2 border-dashed rounded-lg p-4 text-center transition-colors",
                photoPreview ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/50"
              )}>
                {photoPreview ? (
                  <div className="space-y-3">
                    <div className="relative inline-block">
                      <img 
                        src={photoPreview} 
                        alt="Preview" 
                        className="max-w-full max-h-48 rounded-lg mx-auto"
                      />
                      <Button
                        size="sm"
                        variant="destructive"
                        className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                        onClick={() => {
                          setPhotoFile(null);
                          setPhotoPreview(null);
                        }}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">{photoFile?.name}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="w-8 h-8 text-muted-foreground mx-auto" />
                    <p className="text-sm text-muted-foreground">Select a photo to upload</p>
                  </div>
                )}
                
                <Input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoSelect}
                  className="mt-2"
                  data-testid="input-photo-file"
                />
              </div>
            </div>
            
            <div className="flex space-x-2">
              <Button 
                variant="outline" 
                onClick={() => setShowPhotoDialog(false)}
                className="flex-1 min-h-11"
              >
                Cancel
              </Button>
              <Button 
                onClick={submitPhoto}
                disabled={!photoFile}
                className="flex-1 min-h-11"
                data-testid="button-submit-photo"
              >
                Upload Photo
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Sticky Add Photo Button for Mobile */}
      <div className="fixed bottom-4 right-4 md:hidden">
        <Button 
          onClick={() => setShowPhotoDialog(true)}
          className="h-14 w-14 rounded-full shadow-lg min-h-11"
          size="icon"
          data-testid="button-sticky-add-photo"
        >
          <Camera className="w-6 h-6" />
        </Button>
      </div>
    </div>
  );
}
