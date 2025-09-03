import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { TrafficLight } from "@/components/TrafficLight";
import { StatusChip } from "@/components/StatusChip";
import { format } from "date-fns";
import { 
  Calendar,
  MapPin,
  Users,
  Clock,
  FileText,
  ChevronDown,
  ChevronRight,
  Plus,
  Target
} from "lucide-react";
import { StatusType } from "@/lib/types";

interface SceneDetailProps {
  scene: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SceneDetail({ scene, open, onOpenChange }: SceneDetailProps) {
  const [scriptCollapsed, setScriptCollapsed] = useState(true);

  if (!scene) return null;

  // Mock data - would come from API
  const sceneGags = [
    { id: 'gag-1', title: 'Blood Squib Hit', status: 'green', category: 'blood', ownerLane: 'rigging', testDate: '2024-12-20' },
    { id: 'gag-2', title: 'Glass Break', status: 'amber', category: 'debris', ownerLane: 'shop', testDate: '2024-12-21' },
    { id: 'gag-3', title: 'Smoke Effect', status: 'red', category: 'atmospheric', ownerLane: 'on_set', testDate: null }
  ];

  const scriptExcerpt = `INT. WAREHOUSE - NIGHT

DETECTIVE MURPHY crouches behind a steel beam, breathing heavily. Blood drips from a cut on his forehead.

                    MURPHY
          (whispering into radio)
     I need backup. Now.

SUDDENLY - CRASH! A window EXPLODES inward, glass shards flying everywhere. Murphy dives for cover as smoke begins to fill the space.

                    MURPHY (CONT'D)
          (coughing)
     They found me.

Murphy spots the EXIT sign through the haze. He makes a run for it when—

THWACK! A blood squib hits his shoulder, spinning him around.`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        
        {/* Zone 1: Header (Meta + R/A/G Light) */}
        <DialogHeader className="pb-6 border-b space-y-4">
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold">Scene {scene.sceneNumber || '27A'}</h1>
              <TrafficLight status={scene.status as StatusType} />
            </div>
            <Button variant="outline" size="sm">
              Edit Scene
            </Button>
          </DialogTitle>
          
          {/* Scene Metadata */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="font-medium">Shoot Date</p>
                <p className="text-muted-foreground">
                  {scene.shootDate ? format(new Date(scene.shootDate), "MMM d, yyyy") : "TBD"}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="font-medium">Unit</p>
                <p className="text-muted-foreground">{scene.unit || 'Main Unit'}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="font-medium">Pages</p>
                <p className="text-muted-foreground">{scene.pages || '2-3/8'}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="font-medium">Location</p>
                <p className="text-muted-foreground">{scene.location || 'Warehouse Interior'}</p>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-6">
          
          {/* Zone 2: Gags List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center">
                  <Target className="w-5 h-5 mr-2" />
                  Scene Gags ({sceneGags.length})
                </span>
                <Button variant="outline" size="sm" data-testid="button-add-gag">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Gag
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {sceneGags.map((gag) => (
                  <div key={gag.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/20 cursor-pointer" data-testid={`gag-item-${gag.id}`}>
                    <div className="flex items-center space-x-3">
                      <StatusChip status={gag.status as StatusType} />
                      <div>
                        <h4 className="font-medium">{gag.title}</h4>
                        <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                          <Badge variant="outline" className="text-xs">
                            {gag.category}
                          </Badge>
                          <span>{gag.ownerLane?.replace('_', ' ')}</span>
                          {gag.testDate && (
                            <span>Test: {format(new Date(gag.testDate), 'MMM d')}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">
                      View Details
                    </Button>
                  </div>
                ))}
                
                {sceneGags.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Target className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No gags assigned to this scene</p>
                    <Button variant="outline" size="sm" className="mt-2">
                      Add First Gag
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Zone 3: Script Excerpt (Collapsible by Default) */}
          <Card>
            <Collapsible open={!scriptCollapsed} onOpenChange={(open) => setScriptCollapsed(!open)}>
              <CardHeader>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full justify-start p-0 h-auto" data-testid="button-toggle-script">
                    <CardTitle className="flex items-center justify-between w-full">
                      <span className="flex items-center">
                        <FileText className="w-5 h-5 mr-2" />
                        Script Excerpt
                      </span>
                      {scriptCollapsed ? 
                        <ChevronRight className="w-4 h-4" /> : 
                        <ChevronDown className="w-4 h-4" />
                      }
                    </CardTitle>
                  </Button>
                </CollapsibleTrigger>
              </CardHeader>
              <CollapsibleContent>
                <CardContent className="pt-0">
                  <div className="bg-muted/20 p-4 rounded-lg">
                    <pre className="text-sm leading-relaxed whitespace-pre-wrap font-mono">
                      {scriptExcerpt}
                    </pre>
                  </div>
                  <div className="flex justify-end mt-4">
                    <Button variant="outline" size="sm">
                      View Full Script
                    </Button>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}