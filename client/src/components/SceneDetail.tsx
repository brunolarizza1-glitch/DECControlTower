import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { TrafficLight } from "@/components/TrafficLight";
import { StatusChip } from "@/components/StatusChip";
import { DateChip } from "@/components/DateChip";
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
  const [shootDate, setShootDate] = useState<Date | null>(scene.shootDate ? new Date(scene.shootDate) : null);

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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center space-x-4">
              <DateChip 
                label="Shoot" 
                date={shootDate} 
                onDateChange={setShootDate} 
                variant="shoot"
              />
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

        <div className="space-y-8 mt-8">
          
          {/* Zone 2: Gags List */}
          <div>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold flex items-center">
                <Target className="w-5 h-5 mr-2" />
                Scene Gags ({sceneGags.length})
              </h3>
              <Button variant="outline" size="sm" data-testid="button-add-gag">
                <Plus className="w-4 h-4 mr-2" />
                Add Gag
              </Button>
            </div>
            
            <div className="space-y-4">
              {sceneGags.map((gag, index) => (
                <div key={gag.id}>
                  <div className="flex items-center justify-between py-4 hover:bg-muted/30 rounded-lg px-2 cursor-pointer" data-testid={`gag-item-${gag.id}`}>
                    <div className="flex items-center space-x-4">
                      <StatusChip status={gag.status as StatusType} />
                      <div>
                        <h4 className="font-medium mb-1">{gag.title}</h4>
                        <div className="flex items-center space-x-3 flex-wrap">
                          <Badge variant="secondary" className="text-xs px-2 py-1">
                            {gag.category}
                          </Badge>
                          <Badge variant="outline" className="text-xs px-2 py-1">
                            {gag.ownerLane?.replace('_', ' ')}
                          </Badge>
                          <DateChip 
                            label="Test" 
                            date={gag.testDate ? new Date(gag.testDate) : null} 
                            onDateChange={(date) => {}} 
                            variant="test"
                            className="text-xs"
                          />
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">
                      View Details
                    </Button>
                  </div>
                  {index < sceneGags.length - 1 && <div className="border-t border-muted/30" />}
                </div>
              ))}
              
              {sceneGags.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  <Target className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="mb-3">No gags assigned to this scene</p>
                  <Button variant="outline" size="sm">
                    Add First Gag
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Subtle divider */}
          <div className="border-t border-muted/30" />
          
          {/* Zone 3: Script Excerpt (Collapsible by Default) */}
          <div>
            <Collapsible open={!scriptCollapsed} onOpenChange={(open) => setScriptCollapsed(!open)}>
              <div className="mb-6">
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full justify-start p-0 h-auto hover:bg-transparent" data-testid="button-toggle-script">
                    <div className="flex items-center justify-between w-full">
                      <h3 className="text-lg font-semibold flex items-center">
                        <FileText className="w-5 h-5 mr-2" />
                        Script Excerpt
                      </h3>
                      {scriptCollapsed ? 
                        <ChevronRight className="w-4 h-4" /> : 
                        <ChevronDown className="w-4 h-4" />
                      }
                    </div>
                  </Button>
                </CollapsibleTrigger>
              </div>
              
              <CollapsibleContent>
                <div className="space-y-4">
                  <div className="bg-muted/20 p-6 rounded-lg">
                    <pre className="text-sm leading-relaxed whitespace-pre-wrap font-mono">
                      {scriptExcerpt}
                    </pre>
                  </div>
                  <div className="flex justify-end">
                    <Button variant="outline" size="sm">
                      View Full Script
                    </Button>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}