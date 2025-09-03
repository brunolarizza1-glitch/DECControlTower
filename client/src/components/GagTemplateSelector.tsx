import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, AlertTriangle, Flame, Droplets, Wind, Wrench, Zap, ChevronRight } from "lucide-react";
import { GAG_TEMPLATES, type GagTemplate } from "@/lib/gagTemplates";

interface GagTemplateSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTemplateSelect: (template: GagTemplate) => void;
  sceneId: string;
}

const RISK_COLORS = {
  L: "bg-green-100 text-green-800",
  M: "bg-yellow-100 text-yellow-800", 
  H: "bg-red-100 text-red-800",
};

const CATEGORY_ICONS = {
  blood: Droplets,
  debris: Wind,
  fire: Flame,
  water: Droplets,
  mechanical: Wrench,
  atmospheric: Wind,
  pyro: Zap,
};

const CATEGORY_COLORS = {
  blood: "text-red-500",
  debris: "text-yellow-500", 
  fire: "text-orange-500",
  water: "text-blue-500",
  mechanical: "text-gray-500",
  atmospheric: "text-purple-500",
  pyro: "text-red-600",
};

export function GagTemplateSelector({ open, onOpenChange, onTemplateSelect, sceneId }: GagTemplateSelectorProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<GagTemplate | null>(null);

  const handleTemplateClick = (template: GagTemplate) => {
    setSelectedTemplate(template);
  };

  const handleCreateGag = () => {
    if (selectedTemplate) {
      onTemplateSelect(selectedTemplate);
      onOpenChange(false);
      setSelectedTemplate(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Plus className="w-5 h-5 mr-2" />
            Add Gag from Template
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
          {/* Template List */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Choose Template</h3>
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-3">
                {GAG_TEMPLATES.map((template) => {
                  const IconComponent = CATEGORY_ICONS[template.category as keyof typeof CATEGORY_ICONS] || Wind;
                  const isSelected = selectedTemplate?.id === template.id;
                  
                  return (
                    <Card 
                      key={template.id}
                      className={`cursor-pointer transition-all ${
                        isSelected ? 'ring-2 ring-primary bg-primary/5' : 'hover:shadow-md'
                      }`}
                      onClick={() => handleTemplateClick(template)}
                      data-testid={`card-template-${template.id}`}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base flex items-center">
                            <IconComponent className={`w-4 h-4 mr-2 ${CATEGORY_COLORS[template.category as keyof typeof CATEGORY_COLORS]}`} />
                            {template.name}
                          </CardTitle>
                          <div className="flex items-center space-x-2">
                            <Badge className={RISK_COLORS[template.risk]}>
                              Risk: {template.risk}
                            </Badge>
                            {isSelected && <ChevronRight className="w-4 h-4 text-primary" />}
                          </div>
                        </div>
                        <CardDescription className="text-sm">
                          {template.description}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <span>{template.defaultTasks.length} default tasks</span>
                          <Badge variant="secondary" className="text-xs">
                            {template.category}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </ScrollArea>
          </div>

          {/* Template Preview */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Template Preview</h3>
            {selectedTemplate ? (
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      {(() => {
                        const IconComponent = CATEGORY_ICONS[selectedTemplate.category as keyof typeof CATEGORY_ICONS] || Wind;
                        return <IconComponent className={`w-5 h-5 mr-2 ${CATEGORY_COLORS[selectedTemplate.category as keyof typeof CATEGORY_COLORS]}`} />;
                      })()}
                      {selectedTemplate.name}
                    </CardTitle>
                    <CardDescription>{selectedTemplate.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Badge variant="secondary">{selectedTemplate.category}</Badge>
                      <Badge className={RISK_COLORS[selectedTemplate.risk]}>
                        Risk: {selectedTemplate.risk}
                      </Badge>
                    </div>

                    {/* Default Tasks Preview */}
                    <div>
                      <h4 className="font-medium mb-2 flex items-center">
                        <AlertTriangle className="w-4 h-4 mr-2" />
                        Default Tasks ({selectedTemplate.defaultTasks.length})
                      </h4>
                      <div className="space-y-2 max-h-32 overflow-y-auto">
                        {selectedTemplate.defaultTasks.map((task, index) => (
                          <div key={index} className="flex items-center justify-between text-sm p-2 bg-muted/20 rounded">
                            <span>{task.title}</span>
                            <Badge variant="outline" className="text-xs">{task.assignee}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Checklist Gates Preview */}
                    <div>
                      <h4 className="font-medium mb-2">Pre-completed Gates</h4>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(selectedTemplate.defaultChecklist).map(([gate, completed]) => (
                          <Badge 
                            key={gate} 
                            variant={completed ? "default" : "outline"}
                            className="text-xs"
                          >
                            {gate.charAt(0).toUpperCase() + gate.slice(1)}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Pack List Preview */}
                    {selectedTemplate.packList && (
                      <div>
                        <h4 className="font-medium mb-2">Default Pack List</h4>
                        <div className="text-sm bg-muted/10 p-2 rounded max-h-24 overflow-y-auto">
                          {selectedTemplate.packList.split('\n').map((item, index) => (
                            <div key={index} className="text-muted-foreground">• {item}</div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => onOpenChange(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateGag} data-testid="button-create-from-template">
                    Create Gag from Template
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-64 border-2 border-dashed border-muted rounded-lg">
                <p className="text-muted-foreground">Select a template to preview</p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}