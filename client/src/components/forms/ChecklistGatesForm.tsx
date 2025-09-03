import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

interface ChecklistGatesFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ChecklistGatesForm({ open, onOpenChange }: ChecklistGatesFormProps) {
  const gates = [
    { id: "materials", label: "Materials in Hand", description: "All required materials and supplies obtained" },
    { id: "build", label: "Build Done", description: "Construction and assembly completed" },
    { id: "test", label: "Test Passed", description: "Testing completed successfully with clip/documentation" },
    { id: "safety", label: "Safety Done", description: "Safety protocols reviewed and approved" },
    { id: "packed", label: "Packed & Staged", description: "Equipment packed and ready for transport" }
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="dialog-checklist-gates-form">
        <DialogHeader>
          <DialogTitle>Checklist Gates</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          <p className="text-sm text-muted-foreground">
            Check off each gate as it's completed. All gates must be checked for a gag to be marked as ready.
          </p>
          
          <div className="space-y-4">
            {gates.map((gate) => (
              <div key={gate.id} className="flex items-start space-x-3">
                <Checkbox 
                  id={gate.id}
                  data-testid={`checkbox-gate-${gate.id}`}
                />
                <div className="space-y-1">
                  <Label htmlFor={gate.id} className="font-medium">
                    {gate.label}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {gate.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-gates">
              Cancel
            </Button>
            <Button data-testid="button-save-gates">
              Save Gates
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}