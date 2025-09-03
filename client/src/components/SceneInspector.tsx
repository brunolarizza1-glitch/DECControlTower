import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { CalendarDays, Clock, MapPin, FileText, Target, Eye, EyeOff } from "lucide-react";
import type { CanonicalScene } from "@shared/schema";

interface SceneInspectorProps {
  projectId: string;
}

export function SceneInspector({ projectId }: SceneInspectorProps) {
  const [showRawValues, setShowRawValues] = useState(false);

  const { data: canonicalScenes, isLoading } = useQuery({
    queryKey: [`/api/projects/${projectId}/canonical-scenes`],
    enabled: !!projectId,
  });

  if (isLoading) {
    return (
      <div className="space-y-4" data-testid="inspector-loading">
        <div className="animate-pulse space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-gray-200 dark:bg-gray-700 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!canonicalScenes || (canonicalScenes as any[]).length === 0) {
    return (
      <div className="text-center py-12" data-testid="inspector-empty-state">
        <FileText className="h-12 w-12 text-gray-400 dark:text-gray-600 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
          No imports yet
        </h3>
        <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">
          Import a script or schedule to populate this list. Once imported, you'll see all 
          scene data normalized to the canonical format.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="scene-inspector">
      {/* Controls */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Scene Inspector
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Read-only view of canonical scene data from imports
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Switch
            id="show-raw"
            checked={showRawValues}
            onCheckedChange={setShowRawValues}
            data-testid="toggle-raw-values"
          />
          <Label htmlFor="show-raw" className="flex items-center gap-2">
            {showRawValues ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            View raw values
          </Label>
        </div>
      </div>

      {/* Scene Cards */}
      <div className="grid gap-4">
        {(canonicalScenes as any[]).map((scene: CanonicalScene) => (
          <Card key={scene.id} className="hover:shadow-md transition-shadow" data-testid={`scene-card-${scene.sceneNumber}`}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    Scene {scene.sceneNumber}
                    <Badge variant="outline" className="text-xs font-normal">
                      {scene.unit}
                    </Badge>
                  </CardTitle>
                  {scene.sceneSlug && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {scene.sceneSlug}
                    </p>
                  )}
                </div>
                
                <div className="flex flex-col items-end gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <Badge variant="secondary" className="text-xs">
                    {scene.sourceType}
                  </Badge>
                  <span>Confidence: {scene.confidenceScore}%</span>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Production Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {scene.shootDate && (
                  <div className="flex items-center gap-2" data-testid={`shoot-date-${scene.sceneNumber}`}>
                    <CalendarDays className="h-4 w-4 text-gray-400" />
                    <div>
                      <div className="text-sm font-medium">Shoot Date</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">{scene.shootDate}</div>
                    </div>
                  </div>
                )}
                
                {scene.shootStartTime && (
                  <div className="flex items-center gap-2" data-testid={`shoot-time-${scene.sceneNumber}`}>
                    <Clock className="h-4 w-4 text-gray-400" />
                    <div>
                      <div className="text-sm font-medium">Start Time</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">{scene.shootStartTime}</div>
                    </div>
                  </div>
                )}
                
                {scene.location && (
                  <div className="flex items-center gap-2" data-testid={`location-${scene.sceneNumber}`}>
                    <MapPin className="h-4 w-4 text-gray-400" />
                    <div>
                      <div className="text-sm font-medium">Location</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {scene.location}
                        {showRawValues && scene.locationRaw && scene.locationRaw !== scene.location && (
                          <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                            raw: {scene.locationRaw}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Pages and Technical Info */}
              <Separator />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {scene.pagesDecimal && (
                  <div data-testid={`pages-${scene.sceneNumber}`}>
                    <div className="text-sm font-medium">Pages</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {scene.pagesDecimal}
                      <span className="text-xs text-gray-500 dark:text-gray-500 ml-1">
                        (decimal format)
                      </span>
                      {showRawValues && scene.pagesRaw && (
                        <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                          raw: {scene.pagesRaw}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {scene.banner && (
                  <div data-testid={`banner-${scene.sceneNumber}`}>
                    <div className="text-sm font-medium">Banner</div>
                    <Badge variant="outline" className="text-xs">
                      {scene.banner}
                    </Badge>
                  </div>
                )}
                
                <div className="flex gap-4">
                  {scene.companyMove && (
                    <div data-testid={`company-move-${scene.sceneNumber}`}>
                      <Badge variant="secondary" className="text-xs">Company Move</Badge>
                    </div>
                  )}
                  {scene.isOmitted && (
                    <div data-testid={`omitted-${scene.sceneNumber}`}>
                      <Badge variant="destructive" className="text-xs">Omitted</Badge>
                    </div>
                  )}
                </div>
              </div>

              {/* Notes */}
              {scene.notes && (
                <>
                  <Separator />
                  <div data-testid={`notes-${scene.sceneNumber}`}>
                    <div className="text-sm font-medium mb-1">Notes</div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{scene.notes}</p>
                  </div>
                </>
              )}

              {/* Import Metadata */}
              {showRawValues && (
                <>
                  <Separator />
                  <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                    <div className="text-sm font-medium mb-2 flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      Import Metadata
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Source:</span>{" "}
                        {scene.sourceType}
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">File:</span>{" "}
                        {scene.originalFilename}
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Imported:</span>{" "}
                        {new Date(scene.importedAt).toLocaleDateString()}
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Mapping ID:</span>{" "}
                        {scene.mappingProfileId || 'default'}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
      
      {/* Helper Text */}
      <div className="text-center text-sm text-gray-500 dark:text-gray-400 mt-8">
        <p>Displays decimal pages format (1.1 = 1 1/8). Toggle "View raw values" to see original inputs.</p>
      </div>
    </div>
  );
}