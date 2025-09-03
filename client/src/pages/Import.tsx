import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { FileUploadZone } from "@/components/FileUploadZone";
import { ImportScheduleWizard } from "@/components/ImportScheduleWizard";
import { 
  Upload, 
  FileText, 
  Calendar, 
  Zap, 
  FileSpreadsheet,
  Settings,
  BookOpen,
  Clock,
  Users
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ExtractedContent {
  type: 'script' | 'schedule' | 'one-liner' | 'unknown';
  confidence: number;
  scenes: Array<{
    number: string;
    description: string;
    location?: string;
    sfxRequirements?: string[];
  }>;
  dates: Array<{
    date: string;
    scenes: string[];
    unit?: string;
  }>;
  characters: string[];
  locations: string[];
  revisions: Array<{
    type: string;
    description: string;
  }>;
}

export default function Import() {
  const [showScheduleWizard, setShowScheduleWizard] = useState(false);
  const [activeTab, setActiveTab] = useState("smart-upload");
  const { toast } = useToast();

  const handleContentExtracted = (extractedData: ExtractedContent[]) => {
    console.log("Content extracted:", extractedData);
    // Additional processing can be done here if needed
    // The FileUploadZone component already handles API distribution
  };

  const stats = [
    { label: "Import Methods", value: "3", icon: Upload },
    { label: "Supported Formats", value: "6+", icon: FileText },
    { label: "Auto-Detection", value: "Smart", icon: Zap },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <Upload className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Import Production Documents</h1>
            <p className="text-muted-foreground">
              Upload scripts, schedules, and production documents to automatically populate your project
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {stats.map((stat, index) => (
            <Card key={index}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <stat.icon className="w-5 h-5 text-primary" />
                  <div>
                    <div className="text-2xl font-bold">{stat.value}</div>
                    <div className="text-sm text-muted-foreground">{stat.label}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="smart-upload" className="flex items-center gap-2">
            <Zap className="w-4 h-4" />
            Smart Upload
          </TabsTrigger>
          <TabsTrigger value="schedule-csv" className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4" />
            Schedule CSV
          </TabsTrigger>
          <TabsTrigger value="script-upload" className="flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            Script Files
          </TabsTrigger>
        </TabsList>

        <TabsContent value="smart-upload" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5" />
                Smart Document Processing
              </CardTitle>
              <CardDescription>
                Upload production documents and let our AI extract scenes, dates, and SFX requirements automatically.
                Supports PDF, DOC, DOCX, and TXT files.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FileUploadZone 
                onContentExtracted={handleContentExtracted}
                maxFiles={5}
                maxFileSize={50}
              />
              
              <div className="mt-6 p-4 bg-muted/30 rounded-lg">
                <h3 className="font-medium mb-2">What happens during Smart Processing:</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="flex items-start gap-2">
                    <FileText className="w-4 h-4 mt-0.5 text-blue-500" />
                    <div>
                      <div className="font-medium">Scene Detection</div>
                      <div className="text-muted-foreground">Identifies scene numbers, descriptions, and locations</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Calendar className="w-4 h-4 mt-0.5 text-green-500" />
                    <div>
                      <div className="font-medium">Schedule Extraction</div>
                      <div className="text-muted-foreground">Finds dates and matches them to scenes</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Zap className="w-4 h-4 mt-0.5 text-orange-500" />
                    <div>
                      <div className="font-medium">SFX Recognition</div>
                      <div className="text-muted-foreground">Detects special effects and creates gag entries</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Users className="w-4 h-4 mt-0.5 text-purple-500" />
                    <div>
                      <div className="font-medium">Character & Location Lists</div>
                      <div className="text-muted-foreground">Compiles cast and location information</div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="schedule-csv" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5" />
                Traditional CSV/Excel Import
              </CardTitle>
              <CardDescription>
                Upload structured schedule data with field mapping and preview capabilities.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-center py-8 border-2 border-dashed border-muted-foreground/25 rounded-lg">
                  <FileSpreadsheet className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-lg font-medium mb-2">Upload CSV or Excel File</p>
                  <p className="text-sm text-muted-foreground mb-4">
                    Map columns to scene fields with preview and validation
                  </p>
                  <Button onClick={() => setShowScheduleWizard(true)} data-testid="button-open-csv-wizard">
                    <Settings className="w-4 h-4 mr-2" />
                    Open CSV Import Wizard
                  </Button>
                </div>

                <Separator />

                <div className="p-4 bg-muted/30 rounded-lg">
                  <h3 className="font-medium mb-2">CSV Import Features:</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="w-2 h-2 rounded-full p-0 bg-blue-500"></Badge>
                      <span>Intelligent field mapping with auto-detection</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="w-2 h-2 rounded-full p-0 bg-green-500"></Badge>
                      <span>Data validation and error checking</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="w-2 h-2 rounded-full p-0 bg-orange-500"></Badge>
                      <span>Preview before importing</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="w-2 h-2 rounded-full p-0 bg-purple-500"></Badge>
                      <span>Mapping profiles for reuse</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="script-upload" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                Script File Import
              </CardTitle>
              <CardDescription>
                Upload FDX, Fountain, or PDF script files for parsing and scene extraction.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-center py-8 border-2 border-dashed border-muted-foreground/25 rounded-lg">
                  <BookOpen className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-lg font-medium mb-2">Upload Script Files</p>
                  <p className="text-sm text-muted-foreground mb-4">
                    Supports FDX, Fountain, and PDF formats
                  </p>
                  <Button variant="outline" disabled data-testid="button-script-upload-coming-soon">
                    <Clock className="w-4 h-4 mr-2" />
                    Coming Soon
                  </Button>
                </div>

                <Separator />

                <div className="p-4 bg-muted/30 rounded-lg">
                  <h3 className="font-medium mb-2">Script Import Capabilities (Coming Soon):</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="w-2 h-2 rounded-full p-0 bg-gray-400"></Badge>
                      <span>FDX and Fountain format parsing</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="w-2 h-2 rounded-full p-0 bg-gray-400"></Badge>
                      <span>Scene breakdown generation</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="w-2 h-2 rounded-full p-0 bg-gray-400"></Badge>
                      <span>Character and location extraction</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="w-2 h-2 rounded-full p-0 bg-gray-400"></Badge>
                      <span>Version comparison and tracking</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* CSV Import Wizard Dialog */}
      <ImportScheduleWizard 
        open={showScheduleWizard} 
        onOpenChange={setShowScheduleWizard}
        projectId="project-1"
      />
    </div>
  );
}