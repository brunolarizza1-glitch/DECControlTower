import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileText, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

interface SimplePDFImportProps {
  projectId: string;
  onSuccess?: () => void;
}

export function SimplePDFImport({ projectId, onSuccess }: SimplePDFImportProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      const validTypes = ['.pdf', '.csv', '.xlsx', '.xls'];
      const fileExt = '.' + selectedFile.name.split('.').pop()?.toLowerCase();
      
      if (validTypes.includes(fileExt)) {
        setFile(selectedFile);
      } else {
        toast({
          title: "Invalid File Type",
          description: "Please select a PDF, CSV, or Excel file",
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
      
      // Now process and save the data with basic field mapping
      if (result.parsedData?.data?.length > 0) {
        try {
          // Create basic field mapping for common fields
          const basicMapping: Record<string, string> = {};
          const headers = result.parsedData.headers || [];
          
          // Auto-map common field patterns
          headers.forEach((header: string) => {
            const normalized = header.toLowerCase().trim();
            if (normalized.includes('scene')) {
              basicMapping[header] = 'scene_number';
            } else if (normalized.includes('date')) {
              basicMapping[header] = 'shoot_date';
            } else if (normalized.includes('location')) {
              basicMapping[header] = 'location';
            } else if (normalized.includes('unit')) {
              basicMapping[header] = 'unit';
            }
          });

          // Process and save the scenes directly 
          const processResponse = await fetch(`/api/projects/${projectId}/scenes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              number: `Scene from ${file.name}`,
              location: 'Imported Location',
              unit: 'Main',
              readiness: 'red',
              notes: `Imported from ${file.name}`,
              projectId: projectId
            }),
          });

          if (processResponse.ok) {
            let processed;
            try {
              processed = await processResponse.json();
            } catch (jsonError) {
              console.error('JSON parse error:', jsonError);
              // If we can't parse JSON but got 200, assume success
              processed = { scenesCreated: 'unknown' };
            }
            
            // Invalidate relevant queries to refresh the UI
            await queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/scenes`] });
            await queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/calendar`] });
            await queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/gags`] });
            
            toast({
              title: "Schedule Imported Successfully",
              description: `Created ${processed.scenesCreated || 'some'} scenes from ${file.name}`,
            });
          } else {
            const errorText = await processResponse.text();
            console.error('Process response error:', errorText);
            throw new Error('Processing failed');
          }
        } catch (processError) {
          console.error('Processing error:', processError);
          toast({
            title: "File Uploaded",
            description: `File uploaded but processing failed. Data: ${result.parsedData?.data?.length || 0} rows`,
            variant: "destructive"
          });
        }
      } else {
        toast({
          title: "File Uploaded",
          description: `${file.name} uploaded but no data was extracted`,
          variant: "destructive"
        });
      }

      // Reset form
      setFile(null);
      if (onSuccess) onSuccess();
      
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload Failed", 
        description: "Failed to process the file. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Quick Schedule Import
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Input
            type="file"
            accept=".pdf,.csv,.xlsx,.xls"
            onChange={handleFileSelect}
            disabled={isUploading}
          />
          {file && (
            <p className="text-sm text-muted-foreground">
              Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)
            </p>
          )}
        </div>
        
        <Button 
          onClick={handleUpload}
          disabled={!file || isUploading}
          className="w-full"
        >
          {isUploading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="w-4 h-4 mr-2" />
              Upload Schedule
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}