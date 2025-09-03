import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TrafficLight } from "@/components/TrafficLight";
import { StatusType } from "@/lib/types";
import { format } from "date-fns";
import { Plus, FileText, MessageSquare } from "lucide-react";
import { SceneForm } from "@/components/forms/SceneForm";
import { GagForm } from "@/components/forms/GagForm";
import { GagTemplateSelector } from "@/components/GagTemplateSelector";
import { GAG_TEMPLATES, type GagTemplate } from "@/lib/gagTemplates";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusChip } from "@/components/StatusChip";
import { useState } from "react";

export default function Scenes() {
  const [showSceneForm, setShowSceneForm] = useState(false);
  const [selectedScene, setSelectedScene] = useState<any>(null);
  const [showGagForm, setShowGagForm] = useState(false);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  
  const queryClient = useQueryClient();
  
  const createGagMutation = useMutation({
    mutationFn: (gagData: any) => apiRequest('/api/projects/project-1/gags', {
      method: 'POST',
      body: JSON.stringify(gagData)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects/project-1/gags'] });
    }
  });

  const handleTemplateSelect = (template: GagTemplate) => {
    if (!selectedScene) return;
    
    const newGag = {
      title: template.name,
      category: template.category,
      risk: template.risk,
      ownerLane: 'shop_key', // Default to shop key
      status: 'not_started',
      sceneId: selectedScene.id,
      testDate: null,
      packList: template.packList,
      decisionLog: `Created from ${template.name} template`,
      attachments: [],
      threadId: null,
      mediaIds: [],
      checklistGates: template.defaultChecklist,
      defaultTasks: template.defaultTasks
    };
    
    createGagMutation.mutate(newGag);
  };
  
  const { data: scenes, isLoading } = useQuery({
    queryKey: ["/api/projects/project-1/scenes"],
  });

  const { data: allGags } = useQuery({
    queryKey: ["/api/projects/project-1/gags"], 
  });

  const getGagsCount = (sceneId: string) => {
    if (!allGags) return 0;
    return allGags.filter((gag: any) => gag.sceneId === sceneId).length;
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-32 mb-6"></div>
          <div className="h-96 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-foreground">Scenes</h2>
        <Button onClick={() => setShowSceneForm(true)} data-testid="button-add-scene">
          <Plus className="w-4 h-4 mr-2" />
          Add Scene
        </Button>
      </div>

      {/* Scenes Table */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Date</TableHead>
              <TableHead className="w-16">Scene #</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead>Location</TableHead>
              <TableHead className="w-32">Readiness</TableHead>
              <TableHead className="w-24">Gags (#)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {scenes?.map((scene: any) => (
              <TableRow 
                key={scene.id} 
                className="cursor-pointer hover:bg-muted/25"
                onClick={() => setSelectedScene(scene)}
                data-testid={`row-scene-${scene.id}`}
              >
                <TableCell>{scene.shootDate ? format(new Date(scene.shootDate), "MMM d, yyyy") : "-"}</TableCell>
                <TableCell className="font-mono font-medium">{scene.number}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="text-xs">{scene.unit || "-"}</Badge>
                </TableCell>
                <TableCell className="text-sm">{scene.location || "-"}</TableCell>
                <TableCell>
                  <TrafficLight 
                    status={scene.readiness as StatusType} 
                    size="sm"
                    showLabel={false}
                  />
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-xs">
                    {getGagsCount(scene.id)}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Empty State */}
      {!scenes?.length && (
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">No scenes found.</p>
          <Button onClick={() => setShowSceneForm(true)} data-testid="button-add-first-scene">
            <Plus className="w-4 h-4 mr-2" />
            Add First Scene
          </Button>
        </div>
      )}
      
      <SceneForm open={showSceneForm} onOpenChange={setShowSceneForm} />
      <GagForm open={showGagForm} onOpenChange={setShowGagForm} />
      <GagTemplateSelector 
        open={showTemplateSelector} 
        onOpenChange={setShowTemplateSelector}
        onTemplateSelect={handleTemplateSelect}
        sceneId={selectedScene?.id || ''}
      />
      
      {/* Scene Detail Modal */}
      <Dialog open={!!selectedScene} onOpenChange={() => setSelectedScene(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <span>Scene {selectedScene?.number}</span>
                <StatusChip status={selectedScene?.readiness as StatusType} />
              </div>
              <div className="text-sm text-muted-foreground font-normal">
                {selectedScene?.shootDate ? format(new Date(selectedScene.shootDate), "MMM d, yyyy") : ""} • {selectedScene?.location}
              </div>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Scene Info */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/20 rounded-lg">
              <div>
                <span className="text-sm text-muted-foreground">Unit</span>
                <div className="font-medium">{selectedScene?.unit || "-"}</div>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Pages</span>
                <div className="font-medium">{selectedScene?.pages || "-"}</div>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Location</span>
                <div className="font-medium">{selectedScene?.location || "-"}</div>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Notes</span>
                <div className="font-medium">{selectedScene?.notes ? "Yes" : "None"}</div>
              </div>
            </div>

            {/* Script Excerpt */}
            <div>
              <h3 className="text-lg font-semibold mb-3 flex items-center">
                <FileText className="w-5 h-5 mr-2" />
                Script Excerpt
              </h3>
              <div className="p-4 bg-muted/10 rounded-lg border-l-4 border-primary">
                <div className="text-sm text-muted-foreground mb-2">Scene {selectedScene?.number} - {selectedScene?.location}</div>
                <div className="font-mono text-sm leading-relaxed">
                  {selectedScene?.scriptExcerpt || `INT. ${selectedScene?.location?.toUpperCase() || 'LOCATION'} - DAY

Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.

JOHN
This is placeholder script text for Scene ${selectedScene?.number || 'X'}. The actual script content would appear here when uploaded.

The camera pans across the room, revealing the special effects setup that will be coordinated through this application.

FADE OUT.`}
                </div>
              </div>
            </div>

            {/* Gags Sub-table */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold">Gags</h3>
                <div className="flex space-x-2">
                  <Button variant="outline" onClick={() => setShowTemplateSelector(true)} data-testid="button-add-gag-from-template">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Gag from Template
                  </Button>
                  <Button variant="outline" data-testid="button-add-note">
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Add Note
                  </Button>
                </div>
              </div>
              
              <div className="border border-border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Title</TableHead>
                      <TableHead>Owner Lane</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Test Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allGags?.filter((gag: any) => gag.sceneId === selectedScene?.id).map((gag: any) => (
                      <TableRow key={gag.id} className="hover:bg-muted/25">
                        <TableCell className="font-medium">{gag.title}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">
                            {gag.ownerLane?.replace('_', ' ') || 'Unassigned'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <StatusChip status={gag.status as StatusType} />
                        </TableCell>
                        <TableCell>
                          {gag.testDate ? format(new Date(gag.testDate), "MMM d, yyyy") : "-"}
                        </TableCell>
                      </TableRow>
                    )) || (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                          No gags found for this scene.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
