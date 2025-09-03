import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface ProjectFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProjectForm({ open, onOpenChange }: ProjectFormProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="dialog-project-form">
        <DialogHeader>
          <DialogTitle>Create Project</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="project-title">Title</Label>
            <Input 
              id="project-title"
              placeholder="Enter project title"
              data-testid="input-project-title"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="project-timezone">Timezone</Label>
            <Select>
              <SelectTrigger data-testid="select-project-timezone">
                <SelectValue placeholder="Select timezone" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="America/Los_Angeles">Pacific (Los Angeles)</SelectItem>
                <SelectItem value="America/New_York">Eastern (New York)</SelectItem>
                <SelectItem value="America/Chicago">Central (Chicago)</SelectItem>
                <SelectItem value="America/Denver">Mountain (Denver)</SelectItem>
                <SelectItem value="UTC">UTC</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-project">
              Cancel
            </Button>
            <Button data-testid="button-save-project">
              Save Project
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}