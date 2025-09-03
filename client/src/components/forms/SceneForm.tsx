import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusChip } from "@/components/StatusChip";

interface SceneFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SceneForm({ open, onOpenChange }: SceneFormProps) {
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
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid="dialog-scene-form" onKeyDown={handleKeyDown}>
        <DialogHeader>
          <DialogTitle>Create Scene</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="scene-number">Scene Number</Label>
              <Input 
                id="scene-number"
                placeholder="e.g., 27A"
                data-testid="input-scene-number"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="scene-date">Shoot Date</Label>
              <Input 
                id="scene-date"
                type="datetime-local"
                data-testid="input-scene-date"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="scene-unit">Unit</Label>
              <Select>
                <SelectTrigger data-testid="select-scene-unit">
                  <SelectValue placeholder="Select unit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A">Unit A</SelectItem>
                  <SelectItem value="B">Unit B</SelectItem>
                  <SelectItem value="C">Unit C</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="scene-pages">Pages</Label>
              <Input 
                id="scene-pages"
                placeholder="e.g., 2-3/8"
                data-testid="input-scene-pages"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="scene-location">Location</Label>
            <Input 
              id="scene-location"
              placeholder="Enter location"
              data-testid="input-scene-location"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="scene-readiness">Readiness Status</Label>
            <Select>
              <SelectTrigger data-testid="select-scene-readiness">
                <SelectValue placeholder="Select readiness status" />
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
            <Label htmlFor="scene-notes">Notes</Label>
            <Textarea 
              id="scene-notes"
              placeholder="Enter scene notes"
              rows={3}
              data-testid="textarea-scene-notes"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="scene-excerpt">Script Excerpt</Label>
            <Textarea 
              id="scene-excerpt"
              placeholder="Enter script excerpt"
              rows={4}
              data-testid="textarea-scene-excerpt"
            />
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)} className="min-h-11" data-testid="button-cancel-scene">
              Cancel
            </Button>
            <Button className="min-h-11" data-testid="button-save-scene">
              Save Scene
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