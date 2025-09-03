import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

interface GagFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GagForm({ open, onOpenChange }: GagFormProps) {
  const { toast } = useToast();
  const [status, setStatus] = useState("");
  const [blockerReason, setBlockerReason] = useState("");
  const [showBlockerInput, setShowBlockerInput] = useState(false);
  
  // Gate states
  const [gates, setGates] = useState({
    materialsInHand: false,
    buildDone: false,
    testPassed: false,
    safetyDone: false,
    packedStaged: false
  });
  
  // Auto-suggest Ready status when all gates are checked
  useEffect(() => {
    const allGatesChecked = Object.values(gates).every(gate => gate);
    if (allGatesChecked && status !== "ready" && status !== "blocked") {
      setStatus("ready");
    }
  }, [gates, status]);
  
  // Show blocker input immediately when status set to blocked
  useEffect(() => {
    if (status === "blocked") {
      setShowBlockerInput(true);
    } else {
      setShowBlockerInput(false);
      setBlockerReason("");
    }
  }, [status]);
  
  const handleGateChange = (gate: string, checked: boolean) => {
    setGates(prev => ({ ...prev, [gate]: checked }));
  };
  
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
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto" data-testid="dialog-gag-form" onKeyDown={handleKeyDown}>
        <DialogHeader>
          <DialogTitle>Create Gag</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Basic Information</h3>
            
            <div className="space-y-2">
              <Label htmlFor="gag-title">Title</Label>
              <Input 
                id="gag-title"
                placeholder="Enter gag title"
                data-testid="input-gag-title"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="gag-category">Category</Label>
                <Select>
                  <SelectTrigger data-testid="select-gag-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="blood">Blood</SelectItem>
                    <SelectItem value="debris">Debris</SelectItem>
                    <SelectItem value="fire">Fire</SelectItem>
                    <SelectItem value="atmo">Atmosphere</SelectItem>
                    <SelectItem value="water">Water</SelectItem>
                    <SelectItem value="rigging_mech">Rigging/Mech</SelectItem>
                    <SelectItem value="pyro">Pyro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="gag-owner-lane">Owner Lane</Label>
                <Select>
                  <SelectTrigger data-testid="select-gag-owner-lane">
                    <SelectValue placeholder="Select owner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="shop">Shop</SelectItem>
                    <SelectItem value="rigging">Rigging</SelectItem>
                    <SelectItem value="on_set">On-Set</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="gag-status">Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger data-testid="select-gag-status">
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
                <Label htmlFor="gag-test-date">Test Date</Label>
                <Input 
                  id="gag-test-date"
                  type="datetime-local"
                  data-testid="input-gag-test-date"
                />
              </div>
            </div>
            
            {/* Blocker Reason Input - appears when status is blocked */}
            {showBlockerInput && (
              <div className="space-y-2">
                <Label htmlFor="gag-blocker-reason">Blocker Reason</Label>
                <Textarea 
                  id="gag-blocker-reason"
                  placeholder="Describe what's blocking progress..."
                  value={blockerReason}
                  onChange={(e) => setBlockerReason(e.target.value)}
                  data-testid="textarea-gag-blocker-reason"
                  rows={3}
                />
              </div>
            )}
          </div>
          
          <Separator />
          
          {/* Gates - Inline Toggles */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Checklist Gates</h3>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="gate-materials"
                    checked={gates.materialsInHand}
                    onCheckedChange={(checked) => handleGateChange('materialsInHand', checked === true)}
                    data-testid="checkbox-gate-materials"
                  />
                  <Label htmlFor="gate-materials" className="text-sm font-medium">Materials</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="gate-build"
                    checked={gates.buildDone}
                    onCheckedChange={(checked) => handleGateChange('buildDone', checked === true)}
                    data-testid="checkbox-gate-build"
                  />
                  <Label htmlFor="gate-build" className="text-sm font-medium">Build</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="gate-test"
                    checked={gates.testPassed}
                    onCheckedChange={(checked) => handleGateChange('testPassed', checked === true)}
                    data-testid="checkbox-gate-test"
                  />
                  <Label htmlFor="gate-test" className="text-sm font-medium">Test</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="gate-safety"
                    checked={gates.safetyDone}
                    onCheckedChange={(checked) => handleGateChange('safetyDone', checked === true)}
                    data-testid="checkbox-gate-safety"
                  />
                  <Label htmlFor="gate-safety" className="text-sm font-medium">Safety</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="gate-packed"
                    checked={gates.packedStaged}
                    onCheckedChange={(checked) => handleGateChange('packedStaged', checked === true)}
                    data-testid="checkbox-gate-packed"
                  />
                  <Label htmlFor="gate-packed" className="text-sm font-medium">Packed</Label>
                </div>
              </div>
              
              {Object.values(gates).every(gate => gate) && (
                <div className="text-sm text-success font-medium">All gates completed ✓</div>
              )}
            </div>
          </div>
          
          <Separator />
          
          {/* Pack List */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Pack List</h3>
            <Textarea 
              placeholder="List materials and equipment needed"
              rows={4}
              data-testid="textarea-gag-pack-list"
            />
          </div>
          
          <Separator />
          
          {/* Decision Log */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Decision Log</h3>
            <Textarea 
              placeholder="Record key decisions and changes"
              rows={4}
              data-testid="textarea-gag-decision-log"
            />
          </div>
          
          <Separator />
          
          {/* Attachments */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Attachments</h3>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:bg-muted/20 transition-colors"
                 onClick={() => {
                   const now = new Date();
                   const timestamp = now.toLocaleString();
                   const suggestedCaption = `Gag attachment - ${timestamp}`;
                   
                   toast({
                     title: "Media upload ready",
                     description: `Auto-stamp: ${suggestedCaption}`,
                   });
                 }}>
              <p className="text-muted-foreground" data-testid="text-attachments-placeholder">
                Click to upload files or drag and drop
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Files will be auto-stamped with gag info and timestamp
              </p>
            </div>
          </div>
          
          <Separator />
          
          {/* Thread/Chat */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Thread</h3>
            <div className="border rounded-lg p-4 bg-muted/50 min-h-[100px]">
              <p className="text-muted-foreground text-sm" data-testid="text-thread-placeholder">
                No messages yet. Add a note or pin a decision.
              </p>
            </div>
            <div className="flex space-x-2">
              <Input 
                placeholder="Type a message..."
                data-testid="input-thread-message"
              />
              <Button data-testid="button-send-message">Send</Button>
            </div>
          </div>
          
          <Separator />
          
          {/* Media */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Media</h3>
            <div className="grid grid-cols-3 gap-4 min-h-[120px] border-2 border-dashed border-gray-300 rounded-lg p-4">
              <div className="bg-muted rounded-lg p-4 text-center cursor-pointer hover:bg-muted/80 transition-colors"
                   onClick={() => {
                     const now = new Date();
                     const timestamp = now.toLocaleString();
                     const suggestedCaption = `Gag media - ${timestamp}`;
                     
                     toast({
                       title: "Media upload ready",
                       description: `Auto-stamp: ${suggestedCaption}`,
                     });
                   }}>
                <p className="text-muted-foreground text-sm" data-testid="text-media-placeholder">
                  Photo/Video Gallery
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Auto-stamped with metadata
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)} className="min-h-11" data-testid="button-cancel-gag">
              Cancel
            </Button>
            <Button 
              className="min-h-11" 
              data-testid="button-save-gag"
              onClick={() => {
                // Validate gates before saving if status is Ready
                if (status === "ready") {
                  const allGatesChecked = Object.values(gates).every(gate => gate);
                  if (!allGatesChecked) {
                    toast({
                      title: "Can't mark Ready: one or more gates are incomplete.",
                      variant: "destructive"
                    });
                    return;
                  }
                }
                // Require blocker reason for blocked status
                if (status === "blocked" && !blockerReason.trim()) {
                  toast({
                    title: "Blocker reason required",
                    description: "Please describe what's blocking progress before marking as blocked.",
                    variant: "destructive"
                  });
                  return;
                }
                onOpenChange(false);
              }}
            >
              Save Gag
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