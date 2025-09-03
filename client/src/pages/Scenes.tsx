import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TrafficLight } from "@/components/TrafficLight";
import { StatusType } from "@/lib/types";
import { format, isSameDay, isWithinInterval, startOfWeek, endOfWeek, isSameMonth, addWeeks } from "date-fns";
import { Plus, FileText, MessageSquare, Download, Copy, Archive, CheckSquare, MoreHorizontal, Edit, Move, Filter, Calendar, Trash2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { SceneForm } from "@/components/forms/SceneForm";
import { GagForm } from "@/components/forms/GagForm";
import { GagTemplateSelector } from "@/components/GagTemplateSelector";
import { GAG_TEMPLATES, type GagTemplate } from "@/lib/gagTemplates";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { StatusChip } from "@/components/StatusChip";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { useState, useMemo } from "react";
import { SceneDetail } from "@/components/SceneDetail";
import { useCurrentProject } from "@/hooks/useCurrentProject";

export default function Scenes() {
  const [showSceneForm, setShowSceneForm] = useState(false);
  const [selectedScene, setSelectedScene] = useState<any>(null);
  const [showGagForm, setShowGagForm] = useState(false);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [selectedScenes, setSelectedScenes] = useState<Set<string>>(new Set());
  const [showBulkGagDialog, setShowBulkGagDialog] = useState(false);
  const [bulkGagTemplate, setBulkGagTemplate] = useState<string>("");
  const [showArchiveDialog, setShowArchiveDialog] = useState(false);
  const [sceneToArchive, setSceneToArchive] = useState<any>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [sceneToDelete, setSceneToDelete] = useState<any>(null);
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [unitFilter, setUnitFilter] = useState("all");
  const [readinessFilter, setReadinessFilter] = useState("all");
  const [dateRangeFilter, setDateRangeFilter] = useState("all");
  const [selectedSceneForDetail, setSelectedSceneForDetail] = useState<any>(null);
  const [showSceneDetail, setShowSceneDetail] = useState(false);
  
  const { toast } = useToast();
  const { selectedProjectId } = useCurrentProject();
  
  const queryClient = useQueryClient();
  
  const createGagMutation = useMutation({
    mutationFn: (gagData: any) => apiRequest(`/api/projects/${selectedProjectId}/gags`, {
      method: 'POST',
      body: JSON.stringify(gagData)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${selectedProjectId}/gags`] });
    }
  });

  const deleteSceneMutation = useMutation({
    mutationFn: (sceneId: string) => apiRequest(`/api/scenes/${sceneId}`, {
      method: 'DELETE'
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${selectedProjectId}/scenes`] });
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${selectedProjectId}/calendar`] });
      toast({ title: "Scene deleted", description: "Scene has been permanently removed." });
      setShowDeleteDialog(false);
      setSceneToDelete(null);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete scene.", variant: "destructive" });
    }
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (sceneIds: string[]) => {
      await Promise.all(sceneIds.map(id => 
        apiRequest(`/api/scenes/${id}`, { method: 'DELETE' })
      ));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${selectedProjectId}/scenes`] });
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${selectedProjectId}/calendar`] });
      toast({ 
        title: "Scenes deleted", 
        description: `${selectedScenes.size} scenes have been permanently removed.` 
      });
      setShowBulkDeleteDialog(false);
      setSelectedScenes(new Set());
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete some scenes.", variant: "destructive" });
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

  const handleSceneSelection = (sceneId: string, checked: boolean) => {
    const newSelection = new Set(selectedScenes);
    if (checked) {
      newSelection.add(sceneId);
    } else {
      newSelection.delete(sceneId);
    }
    setSelectedScenes(newSelection);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedScenes(new Set(filteredScenes?.map((s: any) => s.id) || []));
    } else {
      setSelectedScenes(new Set());
    }
  };

  const handleBulkCreateGags = () => {
    if (selectedScenes.size === 0) {
      toast({ title: "No scenes selected", description: "Please select at least one scene.", variant: "destructive" });
      return;
    }
    setShowBulkGagDialog(true);
  };

  const submitBulkGags = () => {
    if (!bulkGagTemplate) {
      toast({ title: "No template selected", description: "Please select a gag template.", variant: "destructive" });
      return;
    }

    const template = GAG_TEMPLATES.find(t => t.id === bulkGagTemplate);
    if (!template) return;

    selectedScenes.forEach(sceneId => {
      const newGag = {
        title: template.name,
        category: template.category,
        risk: template.risk,
        ownerLane: 'shop_key',
        status: 'not_started',
        sceneId: sceneId,
        testDate: null,
        packList: template.packList,
        decisionLog: `Bulk created from ${template.name} template`,
        attachments: [],
        threadId: null,
        mediaIds: [],
        checklistGates: template.defaultChecklist,
        defaultTasks: template.defaultTasks
      };
      createGagMutation.mutate(newGag);
    });

    setShowBulkGagDialog(false);
    setSelectedScenes(new Set());
    setBulkGagTemplate("");
    toast({ title: "Bulk gags created", description: `Added ${template.name} to ${selectedScenes.size} scenes.` });
  };

  const handleExportCSV = async () => {
    try {
      const response = await fetch(`/api/projects/${selectedProjectId}/export/csv`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'project-gags-tasks.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      toast({ title: "CSV exported", description: "Project data has been exported to CSV." });
    } catch (error) {
      toast({ title: "Export failed", description: "Could not export CSV file.", variant: "destructive" });
    }
  };
  
  const { data: scenes, isLoading } = useQuery({
    queryKey: [`/api/projects/${selectedProjectId}/scenes`],
    enabled: !!selectedProjectId,
  });

  const { data: allGags } = useQuery({
    queryKey: [`/api/projects/${selectedProjectId}/gags`],
    enabled: !!selectedProjectId, 
  });

  const getGagsCount = (sceneId: string) => {
    if (!allGags) return 0;
    return (allGags as any[]).filter((gag: any) => gag.sceneId === sceneId).length;
  };

  // Filter scenes based on current filter settings
  const filteredScenes = useMemo(() => {
    if (!scenes) return [];
    
    return (scenes as any[]).filter((scene: any) => {
      // Unit filter
      if (unitFilter !== "all" && scene?.unit !== unitFilter) {
        return false;
      }
      
      // Readiness filter
      if (readinessFilter !== "all" && scene?.readiness !== readinessFilter) {
        return false;
      }
      
      // Date range filter
      if (dateRangeFilter !== "all") {
        const sceneDate = scene?.shootDate ? new Date(scene.shootDate) : null;
        if (!sceneDate) return false;
        
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        
        switch (dateRangeFilter) {
          case "this_week":
            return isWithinInterval(sceneDate, { start: startOfWeek(today), end: endOfWeek(today) });
          case "next_week":
            const nextWeekStart = addWeeks(startOfWeek(today), 1);
            const nextWeekEnd = addWeeks(endOfWeek(today), 1);
            return isWithinInterval(sceneDate, { start: nextWeekStart, end: nextWeekEnd });
          case "this_month":
            return isSameMonth(sceneDate, today);
          default:
            return true;
        }
      }
      
      return true;
    });
  }, [scenes, unitFilter, readinessFilter, dateRangeFilter]);

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <div className="text-muted-foreground">Loading scenes...</div>
          </div>
        </div>
      </div>
    );
  }

  // Ensure data is available before rendering
  if (!scenes && !isLoading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="text-muted-foreground">No scene data available</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <h2 className="title">Scenes</h2>
          {selectedScenes.size > 0 && (
            <Badge variant="secondary">
              {selectedScenes.size} selected
            </Badge>
          )}
        </div>
        <div className="flex items-center space-x-4">
          {/* Top-right filters */}
          <div className="flex items-center gap-2">
            <Select value={unitFilter} onValueChange={setUnitFilter}>
              <SelectTrigger className="w-32" data-testid="select-unit-filter">
                <SelectValue placeholder="Unit" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Units</SelectItem>
                <SelectItem value="1st Unit">1st Unit</SelectItem>
                <SelectItem value="2nd Unit">2nd Unit</SelectItem>
                <SelectItem value="VFX Unit">VFX Unit</SelectItem>
                <SelectItem value="Stunt Unit">Stunt Unit</SelectItem>
              </SelectContent>
            </Select>

            <Select value={readinessFilter} onValueChange={setReadinessFilter}>
              <SelectTrigger className="w-32" data-testid="select-readiness-filter">
                <SelectValue placeholder="Readiness" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="not_started">Not Started</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="ready">Ready</SelectItem>
                <SelectItem value="blocked">Blocked</SelectItem>
              </SelectContent>
            </Select>

            <Select value={dateRangeFilter} onValueChange={setDateRangeFilter}>
              <SelectTrigger className="w-36" data-testid="select-date-filter">
                <SelectValue placeholder="Date Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Dates</SelectItem>
                <SelectItem value="this_week">This Week</SelectItem>
                <SelectItem value="next_week">Next Week</SelectItem>
                <SelectItem value="this_month">This Month</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center gap-2">
            {selectedScenes.size > 0 && (
              <>
                <Button 
                  variant="outline" 
                  onClick={handleBulkCreateGags}
                  data-testid="button-bulk-gags"
                >
                  <CheckSquare className="w-4 h-4 mr-2" />
                  Bulk Add Gags
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setShowBulkDeleteDialog(true)}
                  className="text-destructive border-destructive hover:bg-destructive hover:text-destructive-foreground"
                  data-testid="button-bulk-delete"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete {selectedScenes.size} Scene{selectedScenes.size > 1 ? 's' : ''}
                </Button>
              </>
            )}
            <Button 
              variant="outline" 
              onClick={handleExportCSV}
              data-testid="button-export-csv"
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
            <Button onClick={() => {
              setSelectedScene(null);
              setShowSceneForm(true);
            }} data-testid="button-add-scene">
              <Plus className="w-4 h-4 mr-2" />
              Add Scene
            </Button>
          </div>
        </div>
      </div>

      {/* Scenes Table */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-12">
                <Checkbox 
                  checked={selectedScenes.size === filteredScenes?.length && filteredScenes?.length > 0}
                  onCheckedChange={handleSelectAll}
                  data-testid="checkbox-select-all"
                />
              </TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="w-16">Scene #</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead>Location</TableHead>
              <TableHead className="w-32">Readiness</TableHead>
              <TableHead className="w-24 text-right">Gags</TableHead>
              <TableHead className="w-12"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredScenes?.map((scene: any) => (
              <TableRow 
                key={scene.id} 
                className="hover:bg-muted/25 cursor-pointer group"
                onClick={() => {
                  setSelectedSceneForDetail(scene);
                  setShowSceneDetail(true);
                }}
                data-testid={`row-scene-${scene?.id}`}
              >
                <TableCell>
                  <Checkbox 
                    checked={selectedScenes.has(scene?.id || '')}
                    onCheckedChange={(checked) => handleSceneSelection(scene?.id || '', !!checked)}
                    onClick={(e) => e.stopPropagation()}
                    data-testid={`checkbox-scene-${scene.id}`}
                  />
                </TableCell>
                <TableCell>{scene?.shootDate ? format(new Date(scene.shootDate), "MMM d, yyyy") : "-"}</TableCell>
                <TableCell className="font-mono font-medium">{scene?.number || "-"}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="text-xs">{scene?.unit || "-"}</Badge>
                </TableCell>
                <TableCell className="text-sm">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="truncate max-w-40">{scene?.location || "-"}</div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{scene?.location || "No location"}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </TableCell>
                <TableCell>
                  <TrafficLight 
                    status={(scene?.readiness || 'not_started') as StatusType} 
                    size="sm"
                  />
                </TableCell>
                <TableCell className="text-right">
                  <span className="body-text font-medium">
                    {getGagsCount(scene?.id || '')}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {/* Hover Open Button */}
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="opacity-0 group-hover:opacity-100 transition-opacity min-h-8"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSceneForDetail(scene);
                        setShowSceneDetail(true);
                      }}
                      data-testid={`button-open-scene-${scene.id}`}
                    >
                      Open
                    </Button>
                    {/* Scene Actions Menu */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => e.stopPropagation()} data-testid={`button-scene-actions-${scene.id}`}>
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={(e) => {
                        e.stopPropagation();
                        setSelectedScene(scene);
                        setShowSceneForm(true);
                      }} data-testid={`button-edit-scene-${scene.id}`}>
                        <Edit className="w-4 h-4 mr-2" />
                        Edit Scene
                      </DropdownMenuItem>
                      <DropdownMenuItem data-testid={`button-duplicate-scene-${scene.id}`}>
                        <Copy className="w-4 h-4 mr-2" />
                        Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem data-testid={`button-move-scene-${scene.id}`}>
                        <Move className="w-4 h-4 mr-2" />
                        Move Date
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => {
                          setSceneToArchive(scene);
                          setShowArchiveDialog(true);
                        }}
                        className="text-destructive" 
                        data-testid={`button-archive-scene-${scene.id}`}
                      >
                        <Archive className="w-4 h-4 mr-2" />
                        Archive
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={(e) => {
                          e.stopPropagation();
                          setSceneToDelete(scene);
                          setShowDeleteDialog(true);
                        }}
                        className="text-destructive" 
                        data-testid={`button-delete-scene-${scene.id}`}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Empty State */}
      {!filteredScenes?.length && (
        <div className="py-12 bg-card border border-border rounded-lg">
          <div className="px-6">
            <p className="text-muted-foreground mb-4 text-left">{(scenes as any[])?.length ? "No scenes match the current filters." : "No scenes yet. Import a schedule to populate this list."}</p>
            <Button onClick={() => setShowSceneForm(true)} data-testid="button-add-first-scene">
              <Plus className="w-4 h-4 mr-2" />
              Add First Scene
            </Button>
          </div>
        </div>
      )}
      
      <SceneForm open={showSceneForm} onOpenChange={setShowSceneForm} scene={selectedScene} />
      <GagForm open={showGagForm} onOpenChange={setShowGagForm} />
      <GagTemplateSelector 
        open={showTemplateSelector} 
        onOpenChange={setShowTemplateSelector}
        onTemplateSelect={handleTemplateSelect}
        sceneId={selectedScene?.id || ''}
      />
      <SceneDetail 
        scene={selectedSceneForDetail}
        open={showSceneDetail}
        onOpenChange={setShowSceneDetail}
      />

      {/* Bulk Gag Creation Dialog */}
      <Dialog open={showBulkGagDialog} onOpenChange={setShowBulkGagDialog}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-bulk-gags">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <CheckSquare className="w-5 h-5 mr-2" />
              Bulk Add Gags
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground mb-2">
                Adding gag to {selectedScenes.size} selected scene{selectedScenes.size !== 1 ? 's' : ''}
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Select Gag Template</label>
              <Select value={bulkGagTemplate} onValueChange={setBulkGagTemplate}>
                <SelectTrigger data-testid="select-bulk-template">
                  <SelectValue placeholder="Choose a gag template..." />
                </SelectTrigger>
                <SelectContent>
                  {GAG_TEMPLATES.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      <div className="flex items-center gap-2">
                        <span>{template.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {template.category}
                        </Badge>
                        <Badge 
                          variant="outline" 
                          className={`text-xs ${
                            template.risk === 'H' ? 'border-red-200 text-red-700' : 
                            template.risk === 'M' ? 'border-yellow-200 text-yellow-700' : 
                            'border-green-200 text-green-700'
                          }`}
                        >
                          {template.risk}
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex space-x-2 pt-4">
              <Button 
                variant="outline" 
                onClick={() => setShowBulkGagDialog(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                onClick={submitBulkGags}
                disabled={!bulkGagTemplate || createGagMutation.isPending}
                className="flex-1"
                data-testid="button-submit-bulk-gags"
              >
                {createGagMutation.isPending ? "Creating..." : "Create Gags"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Scene Detail Modal */}
      <Dialog open={!!selectedScene} onOpenChange={() => setSelectedScene(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <div className="flex items-center gap-4">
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
                    {(allGags as any[])?.filter((gag: any) => gag.sceneId === selectedScene?.id).map((gag: any) => (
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
                          No gags on this scene. Add one from a template.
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
      
      {/* Archive Confirmation Dialog */}
      <AlertDialog open={showArchiveDialog} onOpenChange={setShowArchiveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive Scene</AlertDialogTitle>
            <AlertDialogDescription>
              Archive? You can restore from Project → Archive.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-archive">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => {
                // TODO: Implement archive functionality
                setShowArchiveDialog(false);
                setSceneToArchive(null);
              }}
              data-testid="button-confirm-archive"
            >
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Scene Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent data-testid="dialog-delete-scene">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center">
              <Trash2 className="w-5 h-5 mr-2" />
              Delete Scene?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete scene "{sceneToDelete?.number}"? This action cannot be undone and will also delete all associated gags and tasks.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete-scene">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteSceneMutation.mutate(sceneToDelete?.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete-scene"
            >
              Delete Scene
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete Dialog */}
      <AlertDialog open={showBulkDeleteDialog} onOpenChange={setShowBulkDeleteDialog}>
        <AlertDialogContent data-testid="dialog-bulk-delete">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center">
              <Trash2 className="w-5 h-5 mr-2" />
              Delete {selectedScenes.size} Scene{selectedScenes.size > 1 ? 's' : ''}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete {selectedScenes.size} selected scene{selectedScenes.size > 1 ? 's' : ''}? This action cannot be undone and will also delete all associated gags and tasks.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-bulk-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => bulkDeleteMutation.mutate(Array.from(selectedScenes))}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-bulk-delete"
            >
              Delete {selectedScenes.size} Scene{selectedScenes.size > 1 ? 's' : ''}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
