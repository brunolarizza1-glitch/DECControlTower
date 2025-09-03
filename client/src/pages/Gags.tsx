import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusChip } from "@/components/StatusChip";
import { TrafficLight } from "@/components/TrafficLight";
import { DateChip } from "@/components/DateChip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusType, GagCategory } from "@/lib/types";
import { useState } from "react";
import { Plus, Calendar, User, AlertTriangle } from "lucide-react";
import { format } from "date-fns";
import { GagForm } from "@/components/forms/GagForm";
import { ChecklistGatesForm } from "@/components/forms/ChecklistGatesForm";
import { GagDetail } from "@/components/GagDetail";

const CATEGORY_COLORS = {
  blood: "bg-red-100 text-red-800",
  debris: "bg-yellow-100 text-yellow-800", 
  fire: "bg-orange-100 text-orange-800",
  atmo: "bg-blue-100 text-blue-800",
  water: "bg-cyan-100 text-cyan-800",
  rigging_mech: "bg-purple-100 text-purple-800",
  pyro: "bg-red-100 text-red-800",
};

const RISK_COLORS = {
  L: "bg-green-100 text-green-800",
  M: "bg-yellow-100 text-yellow-800", 
  H: "bg-red-100 text-red-800",
};

export default function Gags() {
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [showGagForm, setShowGagForm] = useState(false);
  const [showGatesForm, setShowGatesForm] = useState(false);
  const [selectedGag, setSelectedGag] = useState<any>(null);

  const { data: gags, isLoading } = useQuery({
    queryKey: ["/api/projects/project-1/gags"],
  });

  const { data: scenes } = useQuery({
    queryKey: ["/api/projects/project-1/scenes"],
  });

  const getSceneNumber = (sceneId: string) => {
    const scene = Array.isArray(scenes) ? scenes.find((s: any) => s.id === sceneId) : null;
    return scene?.number || "Unknown";
  };

  const filteredGags = Array.isArray(gags) ? gags.filter((gag: any) => {
    if (categoryFilter !== "all" && gag.category !== categoryFilter) return false;
    if (statusFilter !== "all" && gag.status !== statusFilter) return false;
    if (ownerFilter !== "all" && gag.ownerLane !== ownerFilter) return false;
    return true;
  }) : [];

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-32 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-48 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-foreground">Gags</h2>
        <div className="flex space-x-2">
          <Button onClick={() => setShowGagForm(true)} data-testid="button-add-gag">
            <Plus className="w-4 h-4 mr-2" />
            Add Gag
          </Button>
          <Button variant="outline" onClick={() => setShowGatesForm(true)} data-testid="button-checklist-gates">
            Checklist Gates
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4 mb-6">
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-40" data-testid="select-category-filter">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="blood">Blood</SelectItem>
            <SelectItem value="debris">Debris</SelectItem>
            <SelectItem value="fire">Fire</SelectItem>
            <SelectItem value="atmo">Atmosphere</SelectItem>
            <SelectItem value="water">Water</SelectItem>
            <SelectItem value="rigging_mech">Rigging/Mech</SelectItem>
            <SelectItem value="pyro">Pyro</SelectItem>
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-32" data-testid="select-status-filter">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="not_started">Not Started</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="ready">Ready</SelectItem>
            <SelectItem value="blocked">Blocked</SelectItem>
          </SelectContent>
        </Select>

        <Select value={ownerFilter} onValueChange={setOwnerFilter}>
          <SelectTrigger className="w-32" data-testid="select-owner-filter">
            <SelectValue placeholder="Owner" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Owners</SelectItem>
            <SelectItem value="shop">Shop</SelectItem>
            <SelectItem value="rigging">Rigging</SelectItem>
            <SelectItem value="on_set">On-Set</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Gags Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredGags?.map((gag: any) => (
          <Card 
            key={gag.id} 
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => setSelectedGag(gag)}
            data-testid={`card-gag-${gag.id}`}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg">{gag.title}</CardTitle>
                  <div className="text-sm text-muted-foreground">
                    Scene {getSceneNumber(gag.sceneId)}
                  </div>
                </div>
                <TrafficLight status={gag.status as StatusType} size="sm" />
              </div>
              
              <div className="flex items-center space-x-2 pt-2">
                <Badge 
                  variant="secondary" 
                  className={CATEGORY_COLORS[gag.category as GagCategory] || ""}
                >
                  {gag.category}
                </Badge>
                <Badge 
                  variant="outline"
                  className={RISK_COLORS[gag.risk as keyof typeof RISK_COLORS]}
                >
                  {gag.risk}
                </Badge>
                <Badge variant="outline">
                  {gag.ownerLane}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="pt-0">
              <div className="space-y-3">
                <StatusChip status={gag.status as StatusType} />
                
                {gag.testDate && (
                  <DateChip 
                    label="Test" 
                    date={new Date(gag.testDate)} 
                    onDateChange={(date) => {}} 
                    variant="test"
                    className="text-sm"
                  />
                )}

                {gag.nextMilestone && (
                  <div className="text-sm">
                    <span className="font-medium">Next: </span>
                    {gag.nextMilestone}
                  </div>
                )}

                {gag.status === "blocked" && gag.blockerReason && (
                  <div className="flex items-start space-x-2 text-sm text-destructive">
                    <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{gag.blockerReason}</span>
                  </div>
                )}

                {/* Checklist Gates Progress */}
                <div className="space-y-1">
                  <div className="text-xs font-medium text-muted-foreground">Gates</div>
                  <div className="flex space-x-1">
                    {[
                      { key: 'materialsInHand', label: 'Materials' },
                      { key: 'buildDone', label: 'Build' },
                      { key: 'testPassed', label: 'Test' },
                      { key: 'safetyDone', label: 'Safety' },
                      { key: 'packedStaged', label: 'Packed' },
                    ].map((gate) => (
                      <div
                        key={gate.key}
                        className={`w-3 h-3 rounded-full ${
                          gag[gate.key] ? 'bg-success' : 'bg-muted'
                        }`}
                        title={gate.label}
                        data-testid={`gate-${gate.key}-${gag.id}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty State */}
      {!filteredGags.length && (
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">
            {Array.isArray(gags) && gags.length ? "No gags match your filters." : "No gags found."}
          </p>
          <Button onClick={() => setShowGagForm(true)} data-testid="button-add-first-gag">
            <Plus className="w-4 h-4 mr-2" />
            Add First Gag
          </Button>
        </div>
      )}
      
      <GagForm open={showGagForm} onOpenChange={setShowGagForm} />
      <ChecklistGatesForm open={showGatesForm} onOpenChange={setShowGatesForm} />
      <GagDetail gag={selectedGag} open={!!selectedGag} onOpenChange={() => setSelectedGag(null)} />
    </div>
  );
}
