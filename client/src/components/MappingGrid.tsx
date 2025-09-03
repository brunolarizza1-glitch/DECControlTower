import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, CheckCircle, Info, ArrowRight } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { normalizeSceneData } from "@/lib/sceneNormalizer";

interface MappingGridProps {
  headers: string[];
  sampleData: Array<Record<string, any>>;
  detectionResult: any;
  onMappingChange: (mapping: Record<string, string>) => void;
  onSaveAsDefault: () => void;
  onApplyOnce: () => void;
  currentProfile?: any;
  isValid: boolean;
  missingFields: string[];
}

const CANONICAL_FIELDS = {
  scene_number: { label: "Scene Number", required: true },
  scene_slug: { label: "Scene Slug", required: false },
  unit: { label: "Unit", required: false },
  shoot_date: { label: "Shoot Date", required: true },
  shoot_start_time: { label: "Start Time", required: false },
  location: { label: "Location", required: false },
  pages_decimal: { label: "Pages (Decimal)", required: false },
  banner: { label: "Banner", required: false },
  company_move: { label: "Company Move", required: false },
  is_omitted: { label: "Omitted", required: false },
  notes: { label: "Notes", required: false },
};

export function MappingGrid({
  headers,
  sampleData,
  detectionResult,
  onMappingChange,
  onSaveAsDefault,
  onApplyOnce,
  currentProfile,
  isValid,
  missingFields
}: MappingGridProps) {
  const [mapping, setMapping] = useState<Record<string, string>>(detectionResult.columnToFieldMap || {});
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    setMapping(detectionResult.columnToFieldMap || {});
  }, [detectionResult]);

  useEffect(() => {
    onMappingChange(mapping);
  }, [mapping, onMappingChange]);

  const handleFieldChange = (column: string, field: string) => {
    const newMapping = { ...mapping };
    if (field === "unmapped") {
      delete newMapping[column];
    } else {
      newMapping[column] = field;
    }
    setMapping(newMapping);
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
    if (confidence >= 60) return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
    return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
  };

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 80) return "High";
    if (confidence >= 60) return "Medium";
    return "Low";
  };

  // Get already mapped fields to prevent duplicates
  const mappedFields = Object.values(mapping);

  // Generate preview data
  const previewData = sampleData.slice(0, 5).map((row, index) => {
    const rawSceneData: any = {};
    Object.entries(mapping).forEach(([csvColumn, canonicalField]) => {
      rawSceneData[canonicalField] = row[csvColumn];
    });
    
    try {
      return normalizeSceneData(rawSceneData);
    } catch (error) {
      console.warn(`Preview normalization failed for row ${index}:`, error);
      return rawSceneData;
    }
  });

  return (
    <div className="space-y-6" data-testid="mapping-grid">
      {/* Profile Status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {currentProfile ? (
            <Badge variant="secondary" className="flex items-center gap-2" data-testid="current-profile">
              <CheckCircle className="h-3 w-3" />
              Using: {currentProfile.name} (auto)
            </Badge>
          ) : (
            <Badge variant="outline" className="flex items-center gap-2">
              <Info className="h-3 w-3" />
              Auto-detected mapping
            </Badge>
          )}
          
          <Tooltip>
            <TooltipTrigger>
              <Badge 
                className={getConfidenceColor(detectionResult.confidence)}
                data-testid="confidence-badge"
              >
                {getConfidenceLabel(detectionResult.confidence)} ({detectionResult.confidence}%)
              </Badge>
            </TooltipTrigger>
            <TooltipContent>
              <div className="space-y-1">
                <p className="font-medium">Detection Quality: {getConfidenceLabel(detectionResult.confidence)}</p>
                {Object.entries(detectionResult.reasons || {}).map(([column, reason]) => (
                  <p key={column} className="text-xs">{String(reason)}</p>
                ))}
              </div>
            </TooltipContent>
          </Tooltip>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPreview(!showPreview)}
            data-testid="toggle-preview"
          >
            {showPreview ? "Hide" : "Show"} Preview
          </Button>
        </div>
      </div>

      {/* Missing Fields Alert */}
      {!isValid && missingFields.length > 0 && (
        <Alert variant="destructive" data-testid="missing-fields-alert">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Map the highlighted fields before continuing: {missingFields.join(", ")}
          </AlertDescription>
        </Alert>
      )}

      {/* Ambiguous Columns Alert */}
      {detectionResult.unmappedColumns?.length > 0 && (
        <Alert variant="default" className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950">
          <Info className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-800 dark:text-amber-200">
            Unmapped columns: {detectionResult.unmappedColumns.join(", ")}. 
            You can map these manually if needed.
          </AlertDescription>
        </Alert>
      )}

      {/* Mapping Grid */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Column Mapping</CardTitle>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Map file columns to Canonical fields. Save this mapping once and we'll remember it.
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3">
            {headers.map((header) => {
              const currentField = mapping[header];
              const isRequired = currentField && CANONICAL_FIELDS[currentField as keyof typeof CANONICAL_FIELDS]?.required;
              const isMissing = missingFields.includes(currentField);
              
              return (
                <div 
                  key={header} 
                  className={`flex items-center gap-4 p-3 rounded-lg border ${
                    isMissing ? 'border-red-300 bg-red-50 dark:border-red-700 dark:bg-red-950' : 
                    'border-gray-200 dark:border-gray-700'
                  }`}
                  data-testid={`mapping-row-${header}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{header}</div>
                    {detectionResult.reasons?.[header] && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {detectionResult.reasons[header]}
                      </div>
                    )}
                  </div>
                  
                  <ArrowRight className="h-4 w-4 text-gray-400" />
                  
                  <div className="flex-1">
                    <Select
                      value={currentField || "unmapped"}
                      onValueChange={(value) => handleFieldChange(header, value)}
                      data-testid={`select-${header}`}
                    >
                      <SelectTrigger className={isRequired ? "border-blue-300" : ""}>
                        <SelectValue placeholder="Select field..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unmapped">-- Unmapped --</SelectItem>
                        {Object.entries(CANONICAL_FIELDS).map(([field, config]) => {
                          const isAlreadyMapped = mappedFields.includes(field) && mapping[header] !== field;
                          return (
                            <SelectItem 
                              key={field} 
                              value={field}
                              disabled={isAlreadyMapped}
                            >
                              {config.label}
                              {config.required && <span className="text-red-500 ml-1">*</span>}
                              {isAlreadyMapped && <span className="text-gray-400 ml-1">(mapped)</span>}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Preview Section */}
      {showPreview && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Info className="h-5 w-5" />
              Preview (First 5 rows)
            </CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Shows how values will normalize (e.g., PAGES: 1 2/8 → pages_decimal: 1.25)
            </p>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-200 dark:border-gray-700 text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-800">
                    {Object.keys(CANONICAL_FIELDS).filter(field => mappedFields.includes(field)).map(field => (
                      <th key={field} className="border border-gray-200 dark:border-gray-700 px-3 py-2 text-left">
                        {CANONICAL_FIELDS[field as keyof typeof CANONICAL_FIELDS].label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewData.map((row, index) => (
                    <tr key={index} className={index % 2 === 0 ? "bg-white dark:bg-gray-900" : "bg-gray-50 dark:bg-gray-800"}>
                      {Object.keys(CANONICAL_FIELDS).filter(field => mappedFields.includes(field)).map(field => (
                        <td key={field} className="border border-gray-200 dark:border-gray-700 px-3 py-2">
                          {row[field] || '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between pt-4 border-t">
        <div className="text-sm text-gray-600 dark:text-gray-400">
          * Required fields for {detectionResult.sourceType?.replace('_', ' ')} import
        </div>
        
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={onSaveAsDefault}
            disabled={!isValid}
            data-testid="save-as-default"
          >
            Save as default
          </Button>
          <Button
            onClick={onApplyOnce}
            disabled={!isValid}
            data-testid="apply-once"
          >
            Apply once
          </Button>
        </div>
      </div>
    </div>
  );
}