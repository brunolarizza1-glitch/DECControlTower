import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Upload, FileText, CheckCircle2, AlertCircle, Link2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ParsedScene {
  id: string;
  sceneNumber: string;
  sceneHeading: string;
  timeOfDay: string;
  location: string;
  content: string;
  confidence: "high" | "medium" | "low";
  matchedSceneId: string | null;
}

interface ScriptVersion {
  id: string;
  version: string;
  filename: string;
  fileType: string;
  createdAt: string;
}

interface UploadScriptWizardProps {
  projectId: string;
  isOpen: boolean;
  onClose: () => void;
}

export function UploadScriptWizard({ projectId, isOpen, onClose }: UploadScriptWizardProps) {
  const [step, setStep] = useState(1); // 1: Upload, 2: Preview, 3: Match
  const [file, setFile] = useState<File | null>(null);
  const [version, setVersion] = useState("v1");
  const [parsedScenes, setParsedScenes] = useState<ParsedScene[]>([]);
  const [scriptVersion, setScriptVersion] = useState<ScriptVersion | null>(null);
  const [sceneMatches, setSceneMatches] = useState<Record<string, string>>({});

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get existing scenes for matching
  const { data: existingScenes } = useQuery({
    queryKey: [`/api/projects/${projectId}/scenes`],
    enabled: step === 3,
  });

  // Get existing script versions to determine next version
  const { data: scriptVersions } = useQuery({
    queryKey: [`/api/projects/${projectId}/scripts`],
  });

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch(`/api/projects/${projectId}/scripts/upload`, {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        throw new Error("Upload failed");
      }
      return response.json();
    },
    onSuccess: (data) => {
      setScriptVersion(data.scriptVersion);
      setParsedScenes(data.parsedScenes);
      setStep(2);
      toast({
        title: "Script Uploaded",
        description: `Successfully parsed ${data.parsedScenes.length} scenes`,
      });
    },
    onError: () => {
      toast({
        title: "Upload Failed",
        description: "Please try again with a valid script file",
        variant: "destructive",
      });
    },
  });

  const matchSceneMutation = useMutation({
    mutationFn: async ({ parsedSceneId, matchedSceneId }: { parsedSceneId: string; matchedSceneId: string | null }) => {
      return apiRequest(`/api/parsed-scenes/${parsedSceneId}/match`, {
        method: "PATCH",
        body: { matchedSceneId },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/scenes`] });
      toast({
        title: "Scene Matched",
        description: "Script excerpt attached to scene",
      });
    },
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      const allowedTypes = ['.pdf', '.fdx', '.fountain'];
      const fileExt = '.' + selectedFile.name.split('.').pop()?.toLowerCase();
      
      if (allowedTypes.includes(fileExt)) {
        setFile(selectedFile);
        // Auto-suggest next version
        const nextVersionNum = (scriptVersions?.length || 0) + 1;
        setVersion(`v${nextVersionNum}`);
      } else {
        toast({
          title: "Invalid File Type",
          description: "Please upload a PDF, FDX, or Fountain file",
          variant: "destructive",
        });
      }
    }
  };

  const handleUpload = () => {
    if (!file || !version) return;

    const formData = new FormData();
    formData.append("script", file);
    formData.append("version", version);
    uploadMutation.mutate(formData);
  };

  const handleSceneMatch = (parsedSceneId: string, matchedSceneId: string | null) => {
    setSceneMatches(prev => ({
      ...prev,
      [parsedSceneId]: matchedSceneId || "",
    }));
    matchSceneMutation.mutate({ parsedSceneId, matchedSceneId });
  };

  const handleFinish = () => {
    toast({
      title: "Script Import Complete",
      description: `${version} imported with ${parsedScenes.length} scenes`,
    });
    onClose();
    setStep(1);
    setFile(null);
    setParsedScenes([]);
    setScriptVersion(null);
    setSceneMatches({});
  };

  const getConfidenceColor = (confidence: string) => {
    switch (confidence) {
      case "high": return "bg-green-100 text-green-800";
      case "medium": return "bg-yellow-100 text-yellow-800";
      case "low": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden" data-testid="dialog-upload-script">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <FileText className="w-5 h-5 mr-2" />
            Upload Script - Step {step} of 3
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Progress Steps */}
          <div className="flex items-center justify-center space-x-4 py-4 border-b">
            {[1, 2, 3].map((stepNumber) => (
              <div key={stepNumber} className="flex items-center">
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
                  step >= stepNumber ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                )}>
                  {step > stepNumber ? <CheckCircle2 className="w-4 h-4" /> : stepNumber}
                </div>
                <span className="ml-2 text-sm">
                  {stepNumber === 1 && "Upload"}
                  {stepNumber === 2 && "Preview"}
                  {stepNumber === 3 && "Match"}
                </span>
                {stepNumber < 3 && <div className="w-8 h-px bg-border ml-4" />}
              </div>
            ))}
          </div>

          {/* Step 1: Upload */}
          {step === 1 && (
            <div className="space-y-6 py-6">
              <div className="text-center">
                <h3 className="text-lg font-semibold">Upload Script File</h3>
                <p className="text-muted-foreground">
                  Upload PDF scripts (recommended) or FDX/Fountain files for parsing
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="script-file">Script File</Label>
                  <div className={cn(
                    "border-2 border-dashed rounded-lg p-6 text-center transition-colors",
                    file ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/50"
                  )}>
                    <input
                      id="script-file"
                      type="file"
                      accept=".pdf,.fdx,.fountain"
                      onChange={handleFileChange}
                      className="hidden"
                      data-testid="input-script-file"
                    />
                    <label htmlFor="script-file" className="cursor-pointer">
                      <Upload className="w-8 h-8 mx-auto mb-4 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground mb-2">
                        {file ? file.name : "Click to upload or drag and drop"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Supports PDF (recommended), FDX, and Fountain files (Max 10MB)
                      </p>
                    </label>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="version">Script Version</Label>
                  <Input
                    id="version"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="e.g., v1, v2, Draft 1"
                    data-testid="input-script-version"
                  />
                </div>

                <Button
                  onClick={handleUpload}
                  disabled={!file || !version || uploadMutation.isPending}
                  className="w-full"
                  data-testid="button-upload-script"
                >
                  {uploadMutation.isPending ? "Uploading & Parsing..." : "Upload & Parse"}
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Preview Parsed Scenes */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-lg font-semibold">Preview Parsed Scenes</h3>
                <p className="text-muted-foreground">
                  Review the {parsedScenes.length} scenes extracted from {scriptVersion?.filename}
                </p>
              </div>

              <ScrollArea className="h-96" data-testid="scroll-parsed-scenes">
                <div className="space-y-3">
                  {parsedScenes.map((scene, index) => (
                    <Card key={scene.id || index} className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">Scene {scene.sceneNumber}</Badge>
                          <Badge className={getConfidenceColor(scene.confidence)}>
                            {scene.confidence} confidence
                          </Badge>
                        </div>
                        <div className="text-right text-xs text-muted-foreground">
                          {scene.timeOfDay} | {scene.location}
                        </div>
                      </div>
                      
                      <h4 className="font-medium mb-2">{scene.sceneHeading}</h4>
                      <p className="text-sm text-muted-foreground line-clamp-3">
                        {scene.content}
                      </p>
                    </Card>
                  ))}
                </div>
              </ScrollArea>

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button onClick={() => setStep(3)} data-testid="button-continue-matching">
                  Continue to Matching
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Match Scenes */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-lg font-semibold">Match Parsed Scenes</h3>
                <p className="text-muted-foreground">
                  Link parsed scenes to existing scenes in your project
                </p>
              </div>

              <ScrollArea className="h-96" data-testid="scroll-scene-matching">
                <div className="space-y-3">
                  {parsedScenes.map((scene, index) => (
                    <Card key={scene.id || index} className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 mr-4">
                          <div className="flex items-center space-x-2 mb-2">
                            <Badge variant="outline">Scene {scene.sceneNumber}</Badge>
                            <Badge className={getConfidenceColor(scene.confidence)}>
                              {scene.confidence}
                            </Badge>
                          </div>
                          <h4 className="font-medium mb-1">{scene.sceneHeading}</h4>
                          <p className="text-xs text-muted-foreground">
                            {scene.timeOfDay} | {scene.location}
                          </p>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <Select
                            value={sceneMatches[scene.id] || ""}
                            onValueChange={(value) => handleSceneMatch(scene.id, value || null)}
                          >
                            <SelectTrigger className="w-40">
                              <SelectValue placeholder="Match to scene..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="">No match</SelectItem>
                              {existingScenes?.map((existingScene: any) => (
                                <SelectItem key={existingScene.id} value={existingScene.id}>
                                  Scene {existingScene.number} - {existingScene.location}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          
                          {sceneMatches[scene.id] && (
                            <div className="flex items-center text-green-600">
                              <Link2 className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </ScrollArea>

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button onClick={handleFinish} data-testid="button-finish-import">
                  Finish Import
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}