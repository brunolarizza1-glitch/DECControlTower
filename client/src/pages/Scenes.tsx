import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TrafficLight } from "@/components/TrafficLight";
import { StatusType } from "@/lib/types";
import { format } from "date-fns";
import { Plus } from "lucide-react";
import { SceneForm } from "@/components/forms/SceneForm";
import { useState } from "react";

export default function Scenes() {
  const [showSceneForm, setShowSceneForm] = useState(false);
  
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
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Scene #</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Pages</TableHead>
              <TableHead>Readiness</TableHead>
              <TableHead>Gags</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {scenes?.map((scene: any) => (
              <TableRow 
                key={scene.id} 
                className="cursor-pointer hover:bg-muted/50"
                data-testid={`scene-row-${scene.number}`}
              >
                <TableCell>
                  {scene.shootDate ? format(new Date(scene.shootDate), "MMM d") : "-"}
                </TableCell>
                <TableCell className="font-medium">{scene.number}</TableCell>
                <TableCell>{scene.unit || "-"}</TableCell>
                <TableCell>{scene.location || "-"}</TableCell>
                <TableCell>{scene.pages || "-"}</TableCell>
                <TableCell>
                  <div className="flex items-center space-x-2">
                    <TrafficLight status={scene.readiness as StatusType} size="sm" />
                    <span className="text-sm capitalize">
                      {scene.readiness?.replace('_', ' ') || 'Not Started'}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-sm font-medium" data-testid={`gags-count-${scene.id}`}>
                    {getGagsCount(scene.id)}
                  </span>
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
    </div>
  );
}
