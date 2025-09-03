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
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const gagSchema = z.object({
  title: z.string().min(1, "Title is required"),
  category: z.string().min(1, "Category is required"),
  ownerLane: z.string().min(1, "Owner lane is required"),
  sceneId: z.string().optional(),
  status: z.string().default("not_started"),
  testDate: z.string().optional(),
  blockerReason: z.string().optional(),
  packList: z.string().optional(),
  decisionLog: z.string().optional(),
  risk: z.string().default("M"),
});

type GagFormData = z.infer<typeof gagSchema>;

interface GagFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  gag?: any;
  sceneId?: string;
}

export function GagForm({ open, onOpenChange, gag, sceneId }: GagFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showBlockerInput, setShowBlockerInput] = useState(false);
  
  // Gate states
  const [gates, setGates] = useState({
    materialsInHand: gag?.materialsInHand || false,
    buildDone: gag?.buildDone || false,
    testPassed: gag?.testPassed || false,
    safetyDone: gag?.safetyDone || false,
    packedStaged: gag?.packedStaged || false
  });

  const form = useForm<GagFormData>({
    resolver: zodResolver(gagSchema),
    defaultValues: {
      title: gag?.title || "",
      category: gag?.category || "",
      ownerLane: gag?.ownerLane || "",
      sceneId: sceneId || gag?.sceneId || "",
      status: gag?.status || "not_started",
      testDate: gag?.testDate ? new Date(gag.testDate).toISOString().slice(0, 16) : "",
      blockerReason: gag?.blockerReason || "",
      packList: gag?.packList || "",
      decisionLog: gag?.decisionLog || "",
      risk: gag?.risk || "M",
    },
  });

  const status = form.watch("status");

  const createGagMutation = useMutation({
    mutationFn: async (data: GagFormData) => {
      const gagData = {
        ...data,
        projectId: "project-1",
        testDate: data.testDate ? new Date(data.testDate) : null,
        ...gates, // Include gate states
      };
      
      if (gag) {
        return await apiRequest(`/api/projects/project-1/gags/${gag.id}`, {
          method: "PUT",
          body: JSON.stringify(gagData),
        });
      } else {
        return await apiRequest("/api/projects/project-1/gags", {
          method: "POST",
          body: JSON.stringify(gagData),
        });
      }
    },
    onSuccess: () => {
      toast({
        title: gag ? "Gag updated" : "Gag created",
        description: `Gag has been ${gag ? "updated" : "created"} successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/projects/project-1/gags"] });
      form.reset();
      setGates({
        materialsInHand: false,
        buildDone: false,
        testPassed: false,
        safetyDone: false,
        packedStaged: false
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || `Failed to ${gag ? "update" : "create"} gag`,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: GagFormData) => {
    // Validate gates before saving if status is Ready
    if (data.status === "ready") {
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
    if (data.status === "blocked" && !data.blockerReason?.trim()) {
      toast({
        title: "Blocker reason required",
        description: "Please describe what's blocking progress before marking as blocked.",
        variant: "destructive"
      });
      return;
    }
    createGagMutation.mutate(data);
  };
  
  // Auto-suggest Ready status when all gates are checked
  useEffect(() => {
    const allGatesChecked = Object.values(gates).every(gate => gate);
    if (allGatesChecked && status !== "ready" && status !== "blocked") {
      form.setValue("status", "ready");
    }
  }, [gates, status, form]);
  
  // Show blocker input immediately when status set to blocked
  useEffect(() => {
    if (status === "blocked") {
      setShowBlockerInput(true);
    } else {
      setShowBlockerInput(false);
      form.setValue("blockerReason", "");
    }
  }, [status, form]);
  
  const handleGateChange = (gate: string, checked: boolean) => {
    setGates(prev => ({ ...prev, [gate]: checked }));
  };
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      form.handleSubmit(onSubmit)();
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
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Basic Information</h3>
              
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter gag title"
                        data-testid="input-gag-title"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-gag-category">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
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
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="ownerLane"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Owner Lane</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-gag-owner-lane">
                          <SelectValue placeholder="Select owner" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="shop">Shop</SelectItem>
                        <SelectItem value="rigging">Rigging</SelectItem>
                        <SelectItem value="on_set">On-Set</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-gag-status">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="not_started">Not Started</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="ready">Ready</SelectItem>
                        <SelectItem value="blocked">Blocked</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="testDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Test Date</FormLabel>
                    <FormControl>
                      <Input 
                        type="datetime-local"
                        data-testid="input-gag-test-date"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            {/* Blocker Reason Input - appears when status is blocked */}
            {showBlockerInput && (
              <FormField
                control={form.control}
                name="blockerReason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Blocker Reason</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Describe what's blocking progress..."
                        data-testid="textarea-gag-blocker-reason"
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
              <Button variant="outline" type="button" onClick={() => onOpenChange(false)} className="min-h-11" data-testid="button-cancel-gag">
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={createGagMutation.isPending}
                className="min-h-11" 
                data-testid="button-save-gag"
              >
                {createGagMutation.isPending ? 
                  (gag ? "Updating..." : "Creating...") : 
                  (gag ? "Update Gag" : "Save Gag")
                }
              </Button>
            </div>
            <div className="text-xs text-muted-foreground text-center pt-2">
              Press Cmd+Enter to save, Esc to close
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}