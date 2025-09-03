import { useState, useCallback, useRef } from "react";
import { Upload, File, X, Check, AlertCircle, FileText, Calendar, Zap, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface FileUpload {
  id: string;
  file: File;
  status: 'uploading' | 'processing' | 'completed' | 'error';
  progress: number;
  extractedData?: ExtractedContent;
  error?: string;
}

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

interface FileUploadZoneProps {
  onContentExtracted: (content: ExtractedContent[]) => void;
  maxFiles?: number;
  maxFileSize?: number; // in MB
}

export function FileUploadZone({ 
  onContentExtracted, 
  maxFiles = 10, 
  maxFileSize = 50 
}: FileUploadZoneProps) {
  const [uploads, setUploads] = useState<FileUpload[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const acceptedTypes = ['application/pdf', 'application/msword', 
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 
    'text/plain'];

  const validateFile = (file: File): string | null => {
    if (!acceptedTypes.includes(file.type)) {
      return `File type ${file.type} is not supported. Please use PDF, DOC, DOCX, or TXT files.`;
    }
    if (file.size > maxFileSize * 1024 * 1024) {
      return `File size ${(file.size / 1024 / 1024).toFixed(1)}MB exceeds limit of ${maxFileSize}MB.`;
    }
    return null;
  };

  const processFile = async (upload: FileUpload) => {
    try {
      setUploads(prev => prev.map(u => 
        u.id === upload.id ? { ...u, status: 'processing', progress: 50 } : u
      ));

      const formData = new FormData();
      formData.append('file', upload.file);

      const response = await fetch('/api/documents/extract', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        let errorMessage = `Upload failed: ${response.statusText}`;
        try {
          const errorData = await response.json();
          if (errorData.error) {
            errorMessage = errorData.error;
          }
        } catch {
          // Fallback to status text if we can't parse the error
        }
        throw new Error(errorMessage);
      }

      const extractedData = await response.json();

      setUploads(prev => prev.map(u => 
        u.id === upload.id 
          ? { ...u, status: 'completed', progress: 100, extractedData } 
          : u
      ));

      toast({
        title: "File processed successfully",
        description: `Extracted ${extractedData.scenes?.length || 0} scenes and ${extractedData.dates?.length || 0} schedule entries.`,
      });

    } catch (error) {
      console.error('File processing error:', error);
      setUploads(prev => prev.map(u => 
        u.id === upload.id 
          ? { ...u, status: 'error', error: error instanceof Error ? error.message : 'Processing failed' } 
          : u
      ));

      toast({
        title: "Processing failed",
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: "destructive",
      });
    }
  };

  const handleFiles = useCallback(async (files: FileList) => {
    const fileArray = Array.from(files);
    
    if (uploads.length + fileArray.length > maxFiles) {
      toast({
        title: "Too many files",
        description: `You can only upload ${maxFiles} files at once.`,
        variant: "destructive",
      });
      return;
    }

    const newUploads: FileUpload[] = [];
    
    for (const file of fileArray) {
      const validationError = validateFile(file);
      if (validationError) {
        toast({
          title: "File validation failed",
          description: validationError,
          variant: "destructive",
        });
        continue;
      }

      const upload: FileUpload = {
        id: crypto.randomUUID(),
        file,
        status: 'uploading',
        progress: 0,
      };
      newUploads.push(upload);
    }

    if (newUploads.length === 0) return;

    setUploads(prev => [...prev, ...newUploads]);
    setIsProcessing(true);

    // Process files one by one
    for (const upload of newUploads) {
      await processFile(upload);
    }

    setIsProcessing(false);
  }, [uploads.length, maxFiles, maxFileSize, toast]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  }, [handleFiles]);

  const removeUpload = (id: string) => {
    setUploads(prev => prev.filter(u => u.id !== id));
  };

  const getFileTypeIcon = (file: File) => {
    if (file.type === 'application/pdf') return '📄';
    if (file.type.includes('word')) return '📝';
    return '📄';
  };

  const getStatusIcon = (status: FileUpload['status']) => {
    switch (status) {
      case 'uploading':
      case 'processing':
        return <Clock className="w-4 h-4 animate-spin" />;
      case 'completed':
        return <Check className="w-4 h-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <File className="w-4 h-4" />;
    }
  };

  const getDocumentTypeDisplay = (extractedData?: ExtractedContent) => {
    if (!extractedData) return null;
    
    const typeLabels = {
      script: 'Script',
      schedule: 'Schedule', 
      'one-liner': 'One-Liner',
      unknown: 'Document'
    };

    const confidenceColor = extractedData.confidence >= 0.8 ? 'bg-green-100 text-green-800' :
                           extractedData.confidence >= 0.6 ? 'bg-yellow-100 text-yellow-800' :
                           'bg-gray-100 text-gray-800';

    return (
      <div className="flex items-center gap-2">
        <Badge className={confidenceColor}>
          {typeLabels[extractedData.type]}
        </Badge>
        <span className="text-xs text-muted-foreground">
          {Math.round(extractedData.confidence * 100)}% confidence
        </span>
      </div>
    );
  };

  const distributeContent = async () => {
    const allExtractedData = uploads
      .filter(u => u.status === 'completed' && u.extractedData)
      .map(u => u.extractedData!);
    
    if (allExtractedData.length > 0) {
      try {
        // Call the distribution API
        const response = await fetch('/api/projects/project-1/distribute-content', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ extractedData: allExtractedData }),
        });

        if (!response.ok) {
          let errorMessage = `Distribution failed: ${response.statusText}`;
          try {
            const errorData = await response.json();
            if (errorData.error) {
              errorMessage = errorData.error;
            }
          } catch {
            // Fallback to status text if we can't parse the error
          }
          throw new Error(errorMessage);
        }

        const result = await response.json();
        
        // Also call the parent callback for any additional processing
        onContentExtracted(allExtractedData);
        
        toast({
          title: "Content distributed successfully",
          description: `Created ${result.summary.scenes} scenes, ${result.summary.gags} gags, and ${result.summary.calendarEntries} calendar entries.`,
        });
        
        setUploads([]);
      } catch (error) {
        console.error('Distribution error:', error);
        toast({
          title: "Distribution failed",
          description: error instanceof Error ? error.message : 'Unknown error occurred',
          variant: "destructive",
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload Zone */}
      <div
        className={cn(
          "relative border-2 border-dashed rounded-lg p-8 text-center transition-colors",
          isDragOver 
            ? "border-primary bg-primary/10" 
            : "border-muted-foreground/25 hover:border-primary/50"
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        data-testid="file-drop-zone"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.txt"
          onChange={handleFileSelect}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          data-testid="file-input"
        />
        
        <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
        
        {isDragOver ? (
          <div>
            <p className="text-lg font-medium text-primary">Drop files here</p>
            <p className="text-sm text-muted-foreground">Release to upload</p>
          </div>
        ) : (
          <div>
            <p className="text-lg font-medium">
              Drag & drop production documents
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              or click to browse files
            </p>
            <Button 
              variant="outline" 
              onClick={() => fileInputRef.current?.click()}
              data-testid="button-browse-files"
            >
              Browse Files
            </Button>
          </div>
        )}
        
        <div className="mt-4 flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <span>📄 PDF</span>
          <span>📝 DOC/DOCX</span>
          <span>📄 TXT</span>
          <span>Max {maxFileSize}MB</span>
        </div>
      </div>

      {/* Upload Queue */}
      {uploads.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Upload Queue</CardTitle>
              {uploads.some(u => u.status === 'completed') && (
                <Button 
                  onClick={distributeContent}
                  className="bg-green-600 hover:bg-green-700"
                  data-testid="button-distribute-content"
                >
                  <Zap className="w-4 h-4 mr-2" />
                  Distribute to App
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {uploads.map((upload) => (
                <div key={upload.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{getFileTypeIcon(upload.file)}</span>
                      <div>
                        <p className="font-medium text-sm">{upload.file.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(upload.file.size / 1024 / 1024).toFixed(1)} MB
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(upload.status)}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeUpload(upload.id)}
                        data-testid={`button-remove-${upload.id}`}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {upload.status !== 'completed' && (
                    <Progress value={upload.progress} className="mb-2" />
                  )}

                  {upload.error && (
                    <div className="text-sm text-red-600 mb-2">
                      {upload.error}
                    </div>
                  )}

                  {upload.extractedData && (
                    <div className="mt-3 space-y-2">
                      {getDocumentTypeDisplay(upload.extractedData)}
                      
                      <Tabs defaultValue="summary" className="w-full">
                        <TabsList className="grid w-full grid-cols-4">
                          <TabsTrigger value="summary">Summary</TabsTrigger>
                          <TabsTrigger value="scenes">
                            Scenes ({upload.extractedData.scenes?.length || 0})
                          </TabsTrigger>
                          <TabsTrigger value="dates">
                            Dates ({upload.extractedData.dates?.length || 0})
                          </TabsTrigger>
                          <TabsTrigger value="details">Details</TabsTrigger>
                        </TabsList>
                        
                        <TabsContent value="summary" className="mt-3">
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="flex items-center gap-2">
                              <FileText className="w-4 h-4" />
                              <span>{upload.extractedData.scenes?.length || 0} scenes found</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4" />
                              <span>{upload.extractedData.dates?.length || 0} dates found</span>
                            </div>
                          </div>
                        </TabsContent>
                        
                        <TabsContent value="scenes" className="mt-3">
                          <div className="space-y-2 max-h-32 overflow-y-auto">
                            {upload.extractedData.scenes?.map((scene, idx) => (
                              <div key={idx} className="text-sm p-2 bg-muted/30 rounded">
                                <span className="font-medium">Scene {scene.number}</span>
                                {scene.location && <span className="text-muted-foreground"> • {scene.location}</span>}
                                <p className="text-xs mt-1">{scene.description}</p>
                                {scene.sfxRequirements && scene.sfxRequirements.length > 0 && (
                                  <div className="flex gap-1 mt-1">
                                    {scene.sfxRequirements.map((sfx, sfxIdx) => (
                                      <Badge key={sfxIdx} variant="secondary" className="text-xs">
                                        {sfx}
                                      </Badge>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </TabsContent>
                        
                        <TabsContent value="dates" className="mt-3">
                          <div className="space-y-2 max-h-32 overflow-y-auto">
                            {upload.extractedData.dates?.map((dateEntry, idx) => (
                              <div key={idx} className="text-sm p-2 bg-muted/30 rounded">
                                <span className="font-medium">{dateEntry.date}</span>
                                {dateEntry.unit && <span className="text-muted-foreground"> • {dateEntry.unit}</span>}
                                <p className="text-xs mt-1">Scenes: {dateEntry.scenes.join(', ')}</p>
                              </div>
                            ))}
                          </div>
                        </TabsContent>
                        
                        <TabsContent value="details" className="mt-3">
                          <div className="text-sm space-y-2">
                            {upload.extractedData.characters?.length > 0 && (
                              <div>
                                <span className="font-medium">Characters:</span>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {upload.extractedData.characters.map((char, idx) => (
                                    <Badge key={idx} variant="outline" className="text-xs">
                                      {char}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                            {upload.extractedData.locations?.length > 0 && (
                              <div>
                                <span className="font-medium">Locations:</span>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {upload.extractedData.locations.map((loc, idx) => (
                                    <Badge key={idx} variant="outline" className="text-xs">
                                      {loc}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </TabsContent>
                      </Tabs>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}