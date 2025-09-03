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
  Target,
  MessageSquare,
  Paperclip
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
    { id: 'gag-1', title: 'Blood Squib Hit', status: 'ready', category: 'blood', ownerLane: 'rigging', testDate: '2024-12-20', nextTask: 'Prep blood packs', attachments: 3 },
    { id: 'gag-2', title: 'Glass Break', status: 'in_progress', category: 'debris', ownerLane: 'shop', testDate: '2024-12-21', nextTask: 'Score glass panels', attachments: 1 },
    { id: 'gag-3', title: 'Smoke Effect', status: 'blocked', category: 'atmospheric', ownerLane: 'on_set', testDate: null, nextTask: 'Source fog machine', attachments: 0 }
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
        
        {/* Scene Detail Header */}
        <DialogHeader className="pb-6 border-b">
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="title">Scene {scene.number || scene.sceneNumber || '27A'}</h1>
              <div className="body-text text-muted-foreground">{scene.location || 'Warehouse Interior'}</div>
              <Badge variant="outline" className="microcopy">{scene.unit || 'Main Unit'}</Badge>
              <TrafficLight status={scene.readiness as StatusType} size="sm" />
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" data-testid="button-add-note">
                <MessageSquare className="w-4 h-4 mr-2" />
                Add Note
              </Button>
              <Button size="sm" data-testid="button-add-gag">
                <Plus className="w-4 h-4 mr-2" />
                Add Gag
              </Button>
            </div>
          </DialogTitle>
          
          {/* Scene Info Chips */}
          <div className="flex items-center gap-3">
            <DateChip 
              label="Shoot" 
              date={shootDate} 
              onDateChange={setShootDate} 
              variant="shoot"
            />
            <Badge variant="outline" className="microcopy">
              <Clock className="w-3 h-3 mr-1" />
              {scene.pages || '2-3/8'} pages
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-8 mt-8">
          
          {/* Scene Gags */}
          <div>
            <h3 className="section-header mb-4 flex items-center">
              <Target className="w-4 h-4 mr-2" />
              Scene Gags ({sceneGags.length})
            </h3>
            
            <div className="space-y-3">
              {sceneGags.map((gag) => (
                <Card key={gag.id} className="cursor-pointer hover:bg-muted/20 transition-colors" onClick={() => {/* TODO: Open Gag Detail */}} data-testid={`card-gag-${gag.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      {/* Left: Title + Owner chip */}
                      <div className="flex items-center gap-3">
                        <h4 className="body-text font-medium">{gag.title}</h4>
                        <Badge variant="outline" className="microcopy">
                          {gag.ownerLane?.replace('_', ' ')}
                        </Badge>
                      </div>
                      
                      {/* Middle: Next Task + Test date chip */}
                      <div className="flex items-center gap-3">
                        <div className="body-text text-muted-foreground truncate max-w-48">
                          {gag.nextTask || 'No active task'}
                        </div>
                        <DateChip 
                          label="Test" 
                          date={gag.testDate ? new Date(gag.testDate) : null} 
                          onDateChange={(date) => {}} 
                          variant="test"
                          className="microcopy"
                        />
                      </div>
                      
                      {/* Right: Status chip + Attachments count */}
                      <div className="flex items-center gap-3">
                        <StatusChip status={gag.status as StatusType} />
                        <Badge variant="secondary" className="microcopy flex items-center gap-1">
                          <Paperclip className="w-3 h-3" />
                          {gag.attachments}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {sceneGags.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  <Target className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="body-text mb-3">No gags assigned to this scene</p>
                  <Button variant="outline" size="sm" data-testid="button-add-first-gag">
                    Add First Gag
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Script Excerpt (Collapsible) */}
          <div className="border-t border-muted/30 pt-8">
            <Collapsible open={!scriptCollapsed} onOpenChange={(open) => setScriptCollapsed(!open)}>
              <div className="mb-6">
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full justify-start p-0 h-auto hover:bg-transparent" data-testid="button-toggle-script">
                    <div className="flex items-center justify-between w-full">
                      <h3 className="section-header flex items-center">
                        <FileText className="w-4 h-4 mr-2" />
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
                    <pre className="body-text leading-relaxed whitespace-pre-wrap font-mono">
                      {scriptExcerpt}
                    </pre>
                  </div>
                  <div className="flex justify-end">
                    <Button variant="outline" size="sm" data-testid="button-view-full-script">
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