import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useState } from "react";
import { Upload, GitBranch, CheckCircle2, Clock, AlertCircle, FileText } from "lucide-react";
import { format } from "date-fns";

const CHANGE_TYPE_COLORS = {
  moved: "bg-blue-100 text-blue-800",
  added: "bg-green-100 text-green-800", 
  cut: "bg-red-100 text-red-800",
};

const CHANGE_TYPE_ICONS = {
  moved: GitBranch,
  added: CheckCircle2,
  cut: AlertCircle,
};

export default function Diffs() {
  const [selectedVersion, setSelectedVersion] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState("all");

  const { data: importVersions, isLoading } = useQuery({
    queryKey: ["/api/projects/project-1/import-versions"],
  });

  const { data: unacknowledgedChanges } = useQuery({
    queryKey: ["/api/users/user-1/changes/unacknowledged"],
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
      isPublished: true,
      acknowledgedBy: [],
      createdAt: new Date("2024-12-15T10:00:00Z")
    },
    {
      id: "change-2", 
      importVersionId: "v1",
      type: "added",
      entityType: "scene", 
      entityId: "scene-3",
      description: "New scene 58 added for Dec 20",
      isPublished: true,
      acknowledgedBy: [],
      createdAt: new Date("2024-12-15T10:05:00Z")
    },
    {
      id: "change-3",
      importVersionId: "v2",
      type: "added",
      entityType: "gag",
      entityId: "gag-3", 
      description: "Fire bar gag added to scene 42",
      isPublished: false,
      acknowledgedBy: [],
      createdAt: new Date("2024-12-16T14:30:00Z")
    }
  ];

  const versions = importVersions || mockVersions;
  const changes = unacknowledgedChanges || mockChanges;

  const filteredChanges = changes.filter((change: any) => {
    if (selectedVersion !== "all" && change.importVersionId !== selectedVersion) return false;
    // Role filtering would be implemented based on actual user roles and change assignments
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
          <Button variant="outline" data-testid="button-import-schedule-diffs">
            <Upload className="w-4 h-4 mr-2" />
            Import Schedule
          </Button>
          <Button variant="outline" data-testid="button-upload-script-diffs">
            <FileText className="w-4 h-4 mr-2" />
            Upload Script
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4 mb-6">
        <Select value={selectedVersion} onValueChange={setSelectedVersion}>
          <SelectTrigger className="w-48" data-testid="select-version-filter">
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

        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-32" data-testid="select-role-filter">
            <SelectValue placeholder="Role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="shop">Shop Key</SelectItem>
            <SelectItem value="rigging">Rigging Key</SelectItem>
            <SelectItem value="on_set">On-Set Key</SelectItem>
          </SelectContent>
        </Select>
      </div>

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
                    <div className="flex items-start space-x-3">
                      <Checkbox 
                        checked={false}
                        data-testid={`checkbox-acknowledge-${change.id}`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-2">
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
                        
                        <p className="text-sm">{change.description}</p>
                        
                        <div className="text-xs text-muted-foreground mt-2">
                          From {version?.source} v{version?.version} • {format(new Date(change.createdAt), "MMM d")}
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
    </div>
  );
}
