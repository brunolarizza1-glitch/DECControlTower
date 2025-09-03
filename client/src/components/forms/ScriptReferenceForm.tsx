import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface ScriptReferenceFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ScriptReferenceForm({ open, onOpenChange }: ScriptReferenceFormProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" data-testid="dialog-script-reference-form">
        <DialogHeader>
          <DialogTitle>Create Script Reference</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="script-scene-id">Scene ID</Label>
            <Select>
              <SelectTrigger data-testid="select-script-scene-id">
                <SelectValue placeholder="Select scene" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="scene-1">Scene 27A</SelectItem>
                <SelectItem value="scene-2">Scene 15</SelectItem>
                <SelectItem value="scene-3">Scene 42</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="script-line-text">Line Text</Label>
            <Textarea 
              id="script-line-text"
              placeholder="Enter the highlighted script text"
              rows={4}
              data-testid="textarea-script-line-text"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="script-line-number">Line Number (Optional)</Label>
            <Input 
              id="script-line-number"
              type="number"
              placeholder="Enter line number"
              data-testid="input-script-line-number"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="script-gag-link">Linked Gag</Label>
            <Select>
              <SelectTrigger data-testid="select-script-gag-link">
                <SelectValue placeholder="Select related gag (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">No gag linked</SelectItem>
                <SelectItem value="gag-1">Glass Break</SelectItem>
                <SelectItem value="gag-2">Blood Spray</SelectItem>
                <SelectItem value="gag-3">Fire Bar</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="script-notes">Notes</Label>
            <Textarea 
              id="script-notes"
              placeholder="Additional notes about this script reference"
              rows={3}
              data-testid="textarea-script-notes"
            />
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-script-reference">
              Cancel
            </Button>
            <Button data-testid="button-save-script-reference">
              Save Reference
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}