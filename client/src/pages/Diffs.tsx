import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useState } from "react";
import { Upload, GitBranch, CheckCircle2, Clock, AlertCircle, FileText, Users, Search, Filter, Plus, Calendar, Scissors } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ImportScheduleWizard } from "@/components/ImportScheduleWizard";

const CHANGE_TYPE_COLORS = {
  moved: "bg-blue-100 text-blue-800",
  added: "bg-green-100 text-green-800", 
  cut: "bg-red-100 text-red-800",
  modified: "bg-yellow-100 text-yellow-800",
};

const CHANGE_TYPE_ICONS = {
  moved: Calendar,
  added: Plus,
  cut: Scissors,
  modified: AlertCircle,
};

const ROLE_LABELS = {
  'coordinator': 'Coordinator',
  'shop_key': 'Shop Key',
  'rigging_key': 'Rigging Key',
  'on_set_key': 'On-Set Key'
};

export default function Diffs() {
  const [selectedVersion, setSelectedVersion] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showImportWizard, setShowImportWizard] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current project (assuming first project for MVP)
  const { data: projects } = useQuery({
    queryKey: ["/api/projects"],
  });
  const currentProject = Array.isArray(projects) ? projects[0] : null;

  const { data: importVersions, isLoading } = useQuery({
    queryKey: [`/api/projects/${currentProject?.id}/import-versions`],
    enabled: !!currentProject,
  });

  const { data: scheduleChanges } = useQuery({
    queryKey: [`/api/projects/${currentProject?.id}/schedule-changes`],
    enabled: !!currentProject,
  });

  // Get current user
  const { data: user } = useQuery({
    queryKey: ["/api/user"],
  });

  const mockVersions = [
    {
      id: "v1",
      source: "schedule",
      version: 1,
      notes: "Initial schedule import from production",
      createdAt: new Date("2024-12-15T10:00:00Z"),
      changesSummary: [
        { type: "added", count: 5, description: "5 new scenes added" },
        { type: "moved", count: 2, description: "2 scenes rescheduled" }
      ]
    },
    {
      id: "v2", 
      source: "script",
      version: 1,
      notes: "Script v1.2 with scene number updates",
      createdAt: new Date("2024-12-16T14:30:00Z"),
      changesSummary: [
        { type: "moved", count: 1, description: "Scene 27 became 27A" },
        { type: "added", count: 3, description: "3 new gag requirements identified" }
      ]
    }
  ];

  const mockChanges = [
    {
      id: "change-1",
      importVersionId: "v1",
      type: "moved",
      entityType: "scene",
      entityId: "scene-1",
      description: "Scene 27A moved from Dec 17 to Dec 18",
      suggestedAction: "Update rigging timeline for new date",
      affectedRoles: ['shop_key', 'rigging_key'],
      isPublished: true,
      acknowledgedBy: { shop_key: false, rigging_key: false, on_set_key: false },
      createdAt: new Date("2024-12-15T10:00:00Z")
    },
    {
      id: "change-2", 
      importVersionId: "v1",
      type: "added",
      entityType: "scene", 
      entityId: "scene-3",
      description: "New scene 58 added for Dec 20",
      suggestedAction: "Assign gags and review requirements",
      affectedRoles: ['shop_key', 'rigging_key', 'on_set_key'],
      isPublished: true,
      acknowledgedBy: { shop_key: false, rigging_key: true, on_set_key: false },
      createdAt: new Date("2024-12-15T10:05:00Z")
    },
    {
      id: "change-3",
      importVersionId: "v2",
      type: "cut",
      entityType: "scene",
      entityId: "scene-5", 
      description: "Scene 45 cut from schedule",
      suggestedAction: "Return prepped materials to stock",
      affectedRoles: ['shop_key'],
      isPublished: false,
      acknowledgedBy: { shop_key: false, rigging_key: false, on_set_key: false },
      createdAt: new Date("2024-12-16T14:30:00Z")
    }
  ];

  const versions = Array.isArray(importVersions) ? importVersions : mockVersions;
  const changes = Array.isArray(scheduleChanges) ? scheduleChanges : mockChanges;

  // Mutation for acknowledging changes
  const acknowledgeMutation = useMutation({
    mutationFn: async (changeId: string) => {
      return apiRequest(`/api/schedule-changes/${changeId}/acknowledge`, {
        method: "POST",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${currentProject?.id}/schedule-changes`] });
      toast({
        title: "Change Acknowledged",
        description: "You have acknowledged this change",
      });
    },
  });

  const filteredChanges = changes.filter((change: any) => {
    if (selectedVersion !== "all" && change.importVersionId !== selectedVersion) return false;
    
    // Role filter
    if (roleFilter !== "all" && !change.affectedRoles?.includes(roleFilter)) return false;
    
    // Type filter
    if (typeFilter !== "all" && change.type !== typeFilter) return false;
    
    // Search filter
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase();
      const entityName = change.newData?.scene_number || change.newData?.gag_name || change.description || "";
      if (!entityName.toLowerCase().includes(searchLower)) return false;
    }
    
    return true;
  });

  const getVersionInfo = (versionId: string) => {
    return versions.find((v: any) => v.id === versionId);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-32"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-32 bg-muted rounded"></div>
              ))}
            </div>
            <div className="h-64 bg-muted rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-foreground">Diffs</h2>
        <div className="flex items-center space-x-3">
          <Button 
            onClick={() => setShowImportWizard(true)}
            data-testid="button-import-schedule-diffs"
          >
            <Upload className="w-4 h-4 mr-2" />
            Import Schedule
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <Card className="text-center">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-gray-900">{filteredChanges.length}</div>
            <div className="text-sm text-muted-foreground">Total Changes</div>
          </CardContent>
        </Card>
        <Card className="text-center">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{filteredChanges.filter((c: any) => c.type === 'added').length}</div>
            <div className="text-sm text-muted-foreground">Added</div>
          </CardContent>
        </Card>
        <Card className="text-center">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-blue-600">{filteredChanges.filter((c: any) => c.type === 'moved').length}</div>
            <div className="text-sm text-muted-foreground">Moved</div>
          </CardContent>
        </Card>
        <Card className="text-center">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-red-600">{filteredChanges.filter((c: any) => c.type === 'cut').length}</div>
            <div className="text-sm text-muted-foreground">Cut</div>
          </CardContent>
        </Card>
        <Card className="text-center">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-primary">{filteredChanges.filter((c: any) => Object.values(c.acknowledgedBy || {}).some(ack => ack)).length}</div>
            <div className="text-sm text-muted-foreground">Acknowledged</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Role</label>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger data-testid="select-role-filter">
                  <SelectValue placeholder="Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="shop_key">Shop</SelectItem>
                  <SelectItem value="rigging_key">Rigging</SelectItem>
                  <SelectItem value="on_set_key">On-Set</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Type</label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger data-testid="select-type-filter">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="moved">Moved</SelectItem>
                  <SelectItem value="added">Added</SelectItem>
                  <SelectItem value="cut">Cut</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Import Version</label>
              <Select value={selectedVersion} onValueChange={setSelectedVersion}>
                <SelectTrigger data-testid="select-version-filter">
                  <SelectValue placeholder="Select Version" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Versions</SelectItem>
                  {versions.map((version: any) => (
                    <SelectItem key={version.id} value={version.id}>
                      {version.source} v{version.version}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search scenes, gags..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-changes"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Import Versions */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Import Versions</h3>
          <div className="space-y-4">
            {versions.map((version: any) => (
              <Card key={version.id} data-testid={`version-card-${version.id}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-base">
                        {version.source.charAt(0).toUpperCase() + version.source.slice(1)} v{version.version}
                      </CardTitle>
                      <div className="text-sm text-muted-foreground">
                        {format(new Date(version.createdAt), "MMM d, yyyy 'at' h:mm a")}
                      </div>
                    </div>
                    <Badge variant="outline">
                      {version.source}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="pt-0">
                  <p className="text-sm mb-3">{version.notes}</p>
                  
                  {version.changesSummary && (
                    <div className="space-y-2">
                      {version.changesSummary.map((summary: any, index: number) => {
                        const Icon = CHANGE_TYPE_ICONS[summary.type as keyof typeof CHANGE_TYPE_ICONS];
                        return (
                          <div key={index} className="flex items-center space-x-2 text-sm">
                            <Icon className="w-4 h-4" />
                            <Badge 
                              variant="secondary"
                              className={CHANGE_TYPE_COLORS[summary.type as keyof typeof CHANGE_TYPE_COLORS]}
                            >
                              {summary.type}
                            </Badge>
                            <span>{summary.description}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}

            {versions.length === 0 && (
              <div className="text-center py-8 bg-card border border-border rounded-lg">
                <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground mb-4">No imports yet.</p>
                <Button data-testid="button-first-import">
                  <Upload className="w-4 h-4 mr-2" />
                  Import First Schedule
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Changes List */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Changes</h3>
            {filteredChanges.length > 0 && (
              <Button size="sm" data-testid="button-publish-changes">
                Publish Changes
              </Button>
            )}
          </div>

          <div className="space-y-3">
            {filteredChanges.map((change: any) => {
              const version = getVersionInfo(change.importVersionId);
              const Icon = CHANGE_TYPE_ICONS[change.type as keyof typeof CHANGE_TYPE_ICONS];
              
              return (
                <Card key={change.id} data-testid={`change-card-${change.id}`}>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      {/* Change header */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-2">
                          <Icon className="w-4 h-4" />
                          <Badge 
                            variant="secondary"
                            className={CHANGE_TYPE_COLORS[change.type as keyof typeof CHANGE_TYPE_COLORS]}
                          >
                            {change.type}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {change.entityType}
                          </Badge>
                          {!change.isPublished && (
                            <Badge variant="outline" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200">
                              <Clock className="w-3 h-3 mr-1" />
                              Draft
                            </Badge>
                          )}
                        </div>
                        
                        <div className="text-xs text-muted-foreground">
                          {format(new Date(change.createdAt), "MMM d")}
                        </div>
                      </div>
                      
                      {/* What changed */}
                      <div className="space-y-2">
                        <p className="text-sm font-medium">{change.description}</p>
                        <p className="text-sm text-muted-foreground">
                          <strong>Next step:</strong> {change.suggestedAction}
                        </p>
                      </div>
                      
                      {/* Inline acknowledge toggles per role */}
                      <div className="flex items-center justify-between pt-2 border-t">
                        <div className="flex items-center space-x-4">
                          {change.affectedRoles?.map((role: string) => (
                            <div key={role} className="flex items-center space-x-2">
                              <Checkbox 
                                id={`ack-${change.id}-${role}`}
                                checked={change.acknowledgedBy?.[role] || false}
                                data-testid={`checkbox-acknowledge-${change.id}-${role}`}
                              />
                              <Label htmlFor={`ack-${change.id}-${role}`} className="text-xs font-medium">
                                {role === 'shop_key' ? 'Shop' : 
                                 role === 'rigging_key' ? 'Rigging' : 
                                 role === 'on_set_key' ? 'On-Set' : role}
                              </Label>
                            </div>
                          ))}
                        </div>
                        
                        <div className="text-xs text-muted-foreground">
                          From {version?.source} v{version?.version}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {filteredChanges.length === 0 && (
              <div className="text-center py-8 bg-card border border-border rounded-lg">
                <CheckCircle2 className="w-12 h-12 text-success mx-auto mb-3" />
                <p className="text-muted-foreground">
                  {changes.length === 0 ? "No changes to review." : "No changes match your filters."}
                </p>
              </div>
            )}
          </div>

          {/* Acknowledge All */}
          {filteredChanges.length > 0 && (
            <>
              <Separator className="my-4" />
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  {filteredChanges.length} change{filteredChanges.length !== 1 ? 's' : ''} pending acknowledgment
                </div>
                <Button variant="outline" size="sm" data-testid="button-acknowledge-all">
                  Acknowledge All
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Import Schedule Wizard */}
      {currentProject && (
        <ImportScheduleWizard
          open={showImportWizard}
          onOpenChange={setShowImportWizard}
          projectId={currentProject.id}
        />
      )}
    </div>
  );
}
