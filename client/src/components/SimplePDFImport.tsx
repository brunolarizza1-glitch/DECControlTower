import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileText, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

interface SimplePDFImportProps {
  projectId: string;
  projectName?: string;
  onSuccess?: () => void;
}

export function SimplePDFImport({ projectId, projectName, onSuccess }: SimplePDFImportProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      const validTypes = ['.pdf'];
      const fileExt = '.' + selectedFile.name.split('.').pop()?.toLowerCase();
      
      if (validTypes.includes(fileExt)) {
        setFile(selectedFile);
      } else {
        toast({
          title: "Invalid File Type",
          description: "Please select a PDF file",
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
      formData.append('pdf', file);

      const response = await fetch(`/api/projects/${projectId}/schedule/ai-parse`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'AI parsing failed' }));
        
        // Handle quota exceeded specifically
        if (response.status === 429) {
          toast({
            title: "OpenAI API Quota Exceeded",
            description: errorData.message || "Please top up your OpenAI API credits to continue using AI-powered PDF parsing.",
            variant: "destructive"
          });
          return;
        }
        
        throw new Error(errorData.error || 'AI parsing failed');
      }

      const result = await response.json();
      
      if (result.success) {
        const scenesCreated = result.scenesCreated;

        if (scenesCreated > 0) {
          // Invalidate relevant queries to refresh the UI
          await queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/scenes`] });
          await queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/calendar`] });
          await queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/gags`] });
          
          console.log(`Successfully created ${scenesCreated} scenes for project: ${projectName || projectId}`);
          
          toast({
            title: "AI Parsing Successful",
            description: `Created ${scenesCreated} scenes from ${file.name} for project: ${projectName || 'current project'}`,
          });
        } else {
          toast({
            title: "No Scenes Found",
            description: `AI could not identify any scenes in ${file.name}. Please check the PDF content.`,
            variant: "destructive"
          });
        }
      } else {
        toast({
          title: "Parsing Failed",
          description: result.error || "AI could not parse the PDF file",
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
            accept=".pdf"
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