import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface ImportVersionFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ImportVersionForm({ open, onOpenChange }: ImportVersionFormProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" data-testid="dialog-import-version-form">
        <DialogHeader>
          <DialogTitle>Create Import Version</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="import-source">Source</Label>
            <Select>
              <SelectTrigger data-testid="select-import-source">
                <SelectValue placeholder="Select import source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="schedule">Schedule</SelectItem>
                <SelectItem value="script">Script</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="import-timestamp">Timestamp</Label>
            <Input 
              id="import-timestamp"
              type="datetime-local"
              data-testid="input-import-timestamp"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="import-notes">Notes</Label>
            <Textarea 
              id="import-notes"
              placeholder="Enter import notes and version details"
              rows={3}
              data-testid="textarea-import-notes"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="import-changes-summary">Changes Summary</Label>
            <Textarea 
              id="import-changes-summary"
              placeholder="Summarize the changes in this version"
              rows={4}
              data-testid="textarea-changes-summary"
            />
          </div>
          
          <div className="space-y-2">
            <Label>File Upload</Label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <p className="text-muted-foreground" data-testid="text-file-upload-placeholder">
                Click to upload file or drag and drop
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Supports CSV, XLS, FDX, PDF files
              </p>
            </div>
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-import">
              Cancel
            </Button>
            <Button data-testid="button-save-import">
              Save Import
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}