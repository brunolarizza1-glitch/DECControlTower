import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface TaskFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TaskForm({ open, onOpenChange }: TaskFormProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      // TODO: Submit form
      onOpenChange(false);
    }
    if (e.key === 'Escape') {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="dialog-task-form" onKeyDown={handleKeyDown}>
        <DialogHeader>
          <DialogTitle>Create Task</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="task-title">Title</Label>
            <Input 
              id="task-title"
              placeholder="Enter task title"
              data-testid="input-task-title"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="task-owner-lane">Owner Lane</Label>
            <Select>
              <SelectTrigger data-testid="select-task-owner-lane">
                <SelectValue placeholder="Select owner lane" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="shop">Shop</SelectItem>
                <SelectItem value="rigging">Rigging</SelectItem>
                <SelectItem value="on_set">On-Set</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="task-due-date">Due Date</Label>
            <Input 
              id="task-due-date"
              type="datetime-local"
              data-testid="input-task-due-date"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="task-status">Status</Label>
            <Select>
              <SelectTrigger data-testid="select-task-status">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="not_started">Not Started</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="ready">Ready</SelectItem>
                <SelectItem value="blocked">Blocked</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="task-blocker-reason">Blocker Reason</Label>
            <Textarea 
              id="task-blocker-reason"
              placeholder="Enter blocker reason (if status is blocked)"
              rows={3}
              data-testid="textarea-task-blocker-reason"
            />
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)} className="min-h-11" data-testid="button-cancel-task">
              Cancel
            </Button>
            <Button className="min-h-11" data-testid="button-save-task">
              Save Task
            </Button>
          </div>
          <div className="text-xs text-muted-foreground text-center pt-2">
            Press Enter to save, Esc to close
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}