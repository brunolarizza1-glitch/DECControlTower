import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileSpreadsheet, Loader2, CheckCircle2, AlertCircle, ArrowRight, Settings, Download } from "lucide-react";
import { format } from "date-fns";
import { MappingGrid } from "@/components/MappingGrid";
import { apiRequest } from "@/lib/queryClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

interface ImportScheduleWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}

interface ParsedData {
  headers: string[];
  data: Record<string, any>[];
  preview: Record<string, any>[];
}

interface FieldMappings {
  [csvField: string]: string;
}

const AVAILABLE_FIELDS = [
  { key: 'scene_number', label: 'Scene Number', required: true },
  { key: 'location', label: 'Location', required: false },
  { key: 'shoot_date', label: 'Shoot Date', required: false },
  { key: 'unit', label: 'Unit', required: false },
  { key: 'status', label: 'Status', required: false },
  { key: 'description', label: 'Description', required: false },
  { key: 'pages', label: 'Pages', required: false },
  { key: 'cast', label: 'Cast', required: false },
  { key: 'crew', label: 'Crew', required: false },
  { key: 'equipment', label: 'Equipment', required: false },
  { key: 'notes', label: 'Notes', required: false },
];

export function ImportScheduleWizard({ open, onOpenChange, projectId }: ImportScheduleWizardProps) {
  const [step, setStep] = useState<'upload' | 'mapping' | 'preview' | 'complete'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);
  const [fieldMappings, setFieldMappings] = useState<FieldMappings>({});
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);
  const [detectionResult, setDetectionResult] = useState<any>(null);
  const [currentProfile, setCurrentProfile] = useState<any>(null);
  const [isValid, setIsValid] = useState(false);
  const [missingFields, setMissingFields] = useState<string[]>([]);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      const allowedTypes = ['.pdf', '.csv', '.xlsx', '.xls'];
      const fileExtension = '.' + selectedFile.name.split('.').pop()?.toLowerCase();
      
      if (allowedTypes.includes(fileExtension)) {
        setFile(selectedFile);
      } else {
        toast({
          title: "Invalid File Type",
          description: "Please select a PDF, CSV, or Excel file (.pdf, .csv, .xlsx, .xls)",
          variant: "destructive"
        });
      }
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('schedule', file);

      const response = await fetch(`/api/projects/${projectId}/schedule/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const result = await response.json();
      setParsedData(result.parsedData);
      
      // Auto-detect mapping
      try {
        const detectionResponse = await apiRequest(`/api/projects/${projectId}/mapping/auto-detect`, {
          method: 'POST',
          body: JSON.stringify({ headers: result.parsedData.headers })
        });
        
        if (!detectionResponse.ok) {
          throw new Error('Detection API failed');
        }
        
        const detectionData = await detectionResponse.json();
        setDetectionResult(detectionData);
        setFieldMappings(detectionData.columnToFieldMap || {});
        
        // Check for existing default profile
        const profileResponse = await apiRequest(
          `/api/projects/${projectId}/mapping-profiles/default?sourceType=${detectionData.sourceType}`
        );
        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          setCurrentProfile(profileData);
          setFieldMappings(profileData.columnToFieldMap || {});
        }
      } catch (error) {
        console.log('Auto-detection failed, using manual mapping');
        // Set basic detection result for manual mapping
        setDetectionResult({
          columnToFieldMap: {},
          confidence: 0,
          sourceType: 'manual',
          reasons: {}
        });
      }

      setStep('mapping');
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload Failed", 
        description: "Failed to upload and parse the schedule file. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  // Validate mapping whenever it changes
  useEffect(() => {
    if (!detectionResult) return;
    
    const validateMapping = async () => {
      try {
        const response = await fetch('/api/mapping/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            columnToFieldMap: fieldMappings,
            sourceType: detectionResult.sourceType
          })
        });
        const validation = await response.json();
        setIsValid(validation.isValid);
        setMissingFields(validation.missingFields || []);
      } catch (error) {
        console.warn('Validation failed:', error);
        setIsValid(false);
      }
    };
    
    validateMapping();
  }, [fieldMappings, detectionResult]);

  const handleMappingChange = (newMapping: Record<string, string>) => {
    setFieldMappings(newMapping);
  };

  const handleSaveAsDefault = async () => {
    if (!detectionResult || !isValid) return;
    
    try {
      const nextVersion = currentProfile ? 
        parseInt(currentProfile.name.split('v')[1] || '0') + 1 : 1;
      
      const profileName = `${detectionResult.sourceType.replace('_', ' ')} v${nextVersion}`;
      
      const profileResponse = await apiRequest(`/api/projects/${projectId}/mapping-profiles`, {
        method: 'POST',
        body: JSON.stringify({
          name: profileName,
          sourceType: detectionResult.sourceType,
          columnToFieldMap: fieldMappings,
          confidence: detectionResult.confidence,
          isDefault: false
        })
      });
      const profile = await profileResponse.json();
      
      // Set as default
      await apiRequest(`/api/projects/${projectId}/mapping-profiles/${profile.id}/set-default`, {
        method: 'POST',
        body: JSON.stringify({ sourceType: detectionResult.sourceType })
      });
      
      setCurrentProfile({ ...profile, isDefault: true });
      
      toast({
        title: "Mapping Saved",
        description: `Saved as default for ${detectionResult.sourceType.replace('_', ' ')}. We'll prefill this next time.`
      });
    } catch (error) {
      console.error('Failed to save mapping profile:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save mapping profile. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleApplyOnce = () => {
    if (isValid) {
      setStep('preview');
    }
  };

  const handleFieldMappingChange = (csvField: string, targetField: string) => {
    setFieldMappings(prev => ({
      ...prev,
      [csvField]: targetField
    }));
  };

  const handlePreview = async () => {
    setIsProcessing(true);

    try {
      // Validate field mappings before preview
      const availableFieldKeys = AVAILABLE_FIELDS.map(f => f.key);
      const unknownMappings = Object.values(fieldMappings).filter(mapping => 
        mapping && !availableFieldKeys.includes(mapping)
      );
      
      if (unknownMappings.length > 0) {
        toast({
          title: "Schedule import mapped to unknown columns. Review field mapping.",
          variant: "destructive"
        });
        setIsProcessing(false);
        return;
      }

      const response = await fetch(`/api/projects/${projectId}/schedule/preview`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          parsedData,
          fieldMappings,
        }),
      });

      if (!response.ok) {
        throw new Error('Preview failed');
      }

      const result = await response.json();
      setImportResult(result);
      setStep('preview');
    } catch (error) {
      console.error('Preview error:', error);
      toast({
        title: "Preview Failed",
        description: "Failed to generate change preview. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePublish = async () => {
    if (!importResult?.importVersion) return;

    setIsProcessing(true);

    try {
      const response = await fetch(`/api/import-versions/${importResult.importVersion.id}/publish`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Publish failed');
      }

      setStep('complete');
      toast({
        title: "Schedule Import Complete",
        description: "Changes have been published and are ready for team review.",
      });
    } catch (error) {
      console.error('Publish error:', error);
      toast({
        title: "Publish Failed",
        description: "Failed to publish changes. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const resetWizard = () => {
    setStep('upload');
    setFile(null);
    setParsedData(null);
    setFieldMappings({});
    setImportResult(null);
  };

  const handleClose = () => {
    onOpenChange(false);
    setTimeout(resetWizard, 300); // Reset after dialog closes
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col overflow-hidden" data-testid="dialog-import-schedule">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <FileSpreadsheet className="w-5 h-5 mr-2" />
            Import Schedule
          </DialogTitle>
          <DialogDescription>
            Upload and map your production schedule to scenes and shooting days
          </DialogDescription>
        </DialogHeader>

        {/* Progress Steps */}
        <div className="flex items-center justify-center space-x-4 py-4">
          {[
            { key: 'upload', label: 'Upload', icon: Upload },
            { key: 'mapping', label: 'Map Fields', icon: Settings },
            { key: 'preview', label: 'Preview', icon: AlertCircle },
            { key: 'complete', label: 'Complete', icon: CheckCircle2 }
          ].map(({ key, label, icon: Icon }, index) => (
            <div key={key} className="flex items-center">
              <div className={`flex items-center space-x-2 ${
                step === key ? 'text-primary' : 
                ['upload', 'mapping', 'preview', 'complete'].indexOf(step) > index ? 'text-green-600' : 'text-muted-foreground'
              }`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                  step === key ? 'border-primary bg-primary text-primary-foreground' :
                  ['upload', 'mapping', 'preview', 'complete'].indexOf(step) > index ? 'border-green-600 bg-green-600 text-white' : 'border-muted-foreground'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-sm font-medium">{label}</span>
              </div>
              {index < 3 && <ArrowRight className="w-4 h-4 text-muted-foreground mx-2" />}
            </div>
          ))}
        </div>

        <Separator />

        <div className="flex-1 overflow-y-auto">
          {/* Step 1: Upload */}
          {step === 'upload' && (
            <div className="space-y-6 p-4">
              <div className="text-center">
                <h3 className="text-lg font-semibold mb-2">Upload Schedule File</h3>
                <p className="text-muted-foreground mb-6">
                  Upload a PDF schedule (recommended) or CSV/Excel file containing your production schedule
                </p>

                <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center">
                  <FileSpreadsheet className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  
                  <div className="space-y-4">
                    <Input
                      type="file"
                      accept=".pdf,.csv,.xlsx,.xls"
                      onChange={handleFileSelect}
                      className="max-w-xs mx-auto"
                      data-testid="input-schedule-file"
                    />
                    
                    {file && (
                      <div className="text-sm text-muted-foreground">
                        Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleUpload}
                  disabled={!file || isUploading}
                  data-testid="button-upload-schedule"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    'Upload & Parse'
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Field Mapping */}
          {step === 'mapping' && parsedData && detectionResult && (
            <div className="p-4">
              <MappingGrid
                headers={parsedData.headers}
                sampleData={parsedData.data}
                detectionResult={detectionResult}
                onMappingChange={handleMappingChange}
                onSaveAsDefault={handleSaveAsDefault}
                onApplyOnce={handleApplyOnce}
                currentProfile={currentProfile}
                isValid={isValid}
                missingFields={missingFields}
              />
              
              <div className="flex justify-between mt-6 pt-4 border-t">
                <Button variant="outline" onClick={() => setStep('upload')}>
                  Back
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Preview Changes */}
          {step === 'preview' && importResult && (
            <div className="space-y-6 p-4">
              <div>
                <h3 className="text-lg font-semibold mb-2">Preview Changes</h3>
                <p className="text-muted-foreground mb-4">
                  Review the changes that will be made to your schedule
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <Card className="text-center">
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold text-green-600">
                      {importResult.changes?.filter((c: any) => c.type === 'added').length || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">Added</div>
                  </CardContent>
                </Card>
                <Card className="text-center">
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold text-blue-600">
                      {importResult.changes?.filter((c: any) => c.type === 'moved').length || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">Moved</div>
                  </CardContent>
                </Card>
                <Card className="text-center">
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold text-red-600">
                      {importResult.changes?.filter((c: any) => c.type === 'cut').length || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">Cut</div>
                  </CardContent>
                </Card>
              </div>

              <ScrollArea className="h-64">
                <div className="space-y-3">
                  {importResult.changes?.slice(0, 10).map((change: any, index: number) => (
                    <Card key={index}>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <Badge className={
                            change.type === 'added' ? 'bg-green-100 text-green-800' :
                            change.type === 'moved' ? 'bg-blue-100 text-blue-800' :
                            'bg-red-100 text-red-800'
                          }>
                            {change.type}
                          </Badge>
                          <Badge variant="outline">{change.entityType}</Badge>
                        </div>
                        <p className="text-sm">{change.description}</p>
                        {change.newData?.scene_number && (
                          <div className="text-xs text-muted-foreground mt-2">
                            Scene: {change.newData.scene_number}
                            {change.newData.location && ` • Location: ${change.newData.location}`}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}

                  {importResult.changes?.length > 10 && (
                    <div className="text-center text-sm text-muted-foreground py-4">
                      ... and {importResult.changes.length - 10} more changes
                    </div>
                  )}
                </div>
              </ScrollArea>

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep('mapping')}>
                  Back to Mapping
                </Button>
                <Button 
                  onClick={handlePublish}
                  disabled={isProcessing}
                  data-testid="button-publish-changes"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Publishing...
                    </>
                  ) : (
                    'Publish Changes'
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Step 4: Complete */}
          {step === 'complete' && (
            <div className="space-y-6 p-4 text-center">
              <div>
                <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Import Complete!</h3>
                <p className="text-muted-foreground mb-6">
                  Your schedule has been successfully imported. Team members can now review and acknowledge the changes.
                </p>
              </div>

              <div className="flex justify-center space-x-3">
                <Button variant="outline" onClick={handleClose}>
                  Close
                </Button>
                <Button onClick={handleClose} data-testid="button-view-changes">
                  <Download className="w-4 h-4 mr-2" />
                  View Changes
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}