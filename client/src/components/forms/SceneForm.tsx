import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusChip } from "@/components/StatusChip";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const sceneSchema = z.object({
  number: z.string().min(1, "Scene number is required"),
  shootDate: z.string().optional(),
  unit: z.string().optional(),
  pages: z.string().optional(),
  location: z.string().optional(),
  readiness: z.string().default("not_started"),
  notes: z.string().optional(),
  excerpt: z.string().optional(),
});

type SceneFormData = z.infer<typeof sceneSchema>;

interface SceneFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scene?: any; // For editing existing scenes
}

export function SceneForm({ open, onOpenChange, scene }: SceneFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<SceneFormData>({
    resolver: zodResolver(sceneSchema),
    defaultValues: {
      number: scene?.number || "",
      shootDate: scene?.shootDate ? new Date(scene.shootDate).toISOString().slice(0, 16) : "",
      unit: scene?.unit || "",
      pages: scene?.pages || "",
      location: scene?.location || "",
      readiness: scene?.readiness || "not_started",
      notes: scene?.notes || "",
      excerpt: scene?.excerpt || "",
    },
  });

  const createSceneMutation = useMutation({
    mutationFn: async (data: SceneFormData) => {
      const sceneData = {
        ...data,
        projectId: "project-1",
        shootDate: data.shootDate ? new Date(data.shootDate) : null,
      };
      
      if (scene) {
        return await apiRequest(`/api/projects/project-1/scenes/${scene.id}`, {
          method: "PUT",
          body: JSON.stringify(sceneData),
        });
      } else {
        return await apiRequest("/api/projects/project-1/scenes", {
          method: "POST",
          body: JSON.stringify(sceneData),
        });
      }
    },
    onSuccess: () => {
      toast({
        title: scene ? "Scene updated" : "Scene created",
        description: `Scene has been ${scene ? "updated" : "created"} successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/projects/project-1/scenes"] });
      form.reset();
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || `Failed to ${scene ? "update" : "create"} scene`,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: SceneFormData) => {
    createSceneMutation.mutate(data);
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
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid="dialog-scene-form" onKeyDown={handleKeyDown}>
        <DialogHeader>
          <DialogTitle>{scene ? "Edit Scene" : "Create Scene"}</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Scene Number</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., 27A"
                        data-testid="input-scene-number"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="shootDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Shoot Date</FormLabel>
                    <FormControl>
                      <Input 
                        type="datetime-local"
                        data-testid="input-scene-date"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unit</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-scene-unit">
                          <SelectValue placeholder="Select unit" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="A">Unit A</SelectItem>
                        <SelectItem value="B">Unit B</SelectItem>
                        <SelectItem value="C">Unit C</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="pages"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pages</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., 2-3/8"
                        data-testid="input-scene-pages"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Enter location"
                      data-testid="input-scene-location"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="readiness"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Readiness Status</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-scene-readiness">
                        <SelectValue placeholder="Select readiness status" />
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
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Enter scene notes"
                      rows={3}
                      data-testid="textarea-scene-notes"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="excerpt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Script Excerpt</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Enter script excerpt"
                      rows={4}
                      data-testid="textarea-scene-excerpt"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" type="button" onClick={() => onOpenChange(false)} className="min-h-11" data-testid="button-cancel-scene">
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createSceneMutation.isPending}
                className="min-h-11" 
                data-testid="button-save-scene"
              >
                {createSceneMutation.isPending ? 
                  (scene ? "Updating..." : "Creating...") : 
                  (scene ? "Update Scene" : "Save Scene")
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