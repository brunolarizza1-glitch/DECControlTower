/**
 * Auto-detection logic for mapping CSV columns to canonical fields
 */

export interface DetectionResult {
  columnToFieldMap: Record<string, string>;
  confidence: number; // 0-100
  sourceType: 'one_liner' | 'shooting' | 'script';
  reasons: Record<string, string>; // Column -> reason for match
  unmappedColumns: string[];
  missingRequired: string[];
}

// Canonical field definitions by source type
const FIELD_DEFINITIONS = {
  one_liner: {
    required: ['scene_number', 'scene_slug', 'shoot_date', 'pages_decimal'],
    optional: ['unit', 'shoot_start_time', 'location', 'banner', 'company_move', 'is_omitted', 'notes']
  },
  shooting: {
    required: ['scene_number', 'shoot_date'],
    optional: ['scene_slug', 'unit', 'shoot_start_time', 'location', 'pages_decimal', 'banner', 'company_move', 'is_omitted', 'notes']
  },
  script: {
    required: [], // Script parsing doesn't use column mapping
    optional: []
  }
};

// Common column name patterns for each canonical field
const COLUMN_PATTERNS: Record<string, string[]> = {
  scene_number: ['scene', 'scn', 'scene_number', 'scene no', 'scene#', 'sc', 'number'],
  scene_slug: ['slug', 'scene_slug', 'description', 'heading', 'scene_heading', 'scene_description'],
  unit: ['unit', 'crew', 'team', 'shoot_unit'],
  shoot_date: ['date', 'shoot_date', 'shooting_date', 'shoot date', 'filming_date', 'production_date'],
  shoot_start_time: ['time', 'start_time', 'shoot_time', 'call_time', 'start', 'filming_time'],
  location: ['location', 'loc', 'where', 'place', 'venue', 'set'],
  pages_decimal: ['pages', 'page_count', 'length', 'duration_pages', 'script_pages'],
  banner: ['banner', 'day', 'shoot_day', 'production_day', 'filming_day'],
  company_move: ['company_move', 'move', 'company', 'travel', 'location_move'],
  is_omitted: ['omitted', 'omit', 'deleted', 'cut', 'removed'],
  notes: ['notes', 'comments', 'remarks', 'description', 'memo']
};

/**
 * Calculate similarity between two strings (0-1)
 */
function calculateStringSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  
  // Exact match
  if (s1 === s2) return 1.0;
  
  // Contains match
  if (s1.includes(s2) || s2.includes(s1)) return 0.8;
  
  // Levenshtein distance for fuzzy matching
  const distance = levenshteinDistance(s1, s2);
  const maxLength = Math.max(s1.length, s2.length);
  return 1 - (distance / maxLength);
}

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(str1: string, str2: string): number {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
  
  for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
  
  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const substitutionCost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,
        matrix[j - 1][i] + 1,
        matrix[j - 1][i - 1] + substitutionCost
      );
    }
  }
  
  return matrix[str2.length][str1.length];
}

/**
 * Detect the best mapping for given CSV headers
 */
export function autoDetectMapping(headers: string[]): DetectionResult {
  const columnToFieldMap: Record<string, string> = {};
  const reasons: Record<string, string> = {};
  const unmappedColumns: string[] = [];
  
  // Try to match each header to a canonical field
  for (const header of headers) {
    let bestMatch = '';
    let bestScore = 0;
    let bestReason = '';
    
    // Check against all canonical field patterns
    for (const [canonicalField, patterns] of Object.entries(COLUMN_PATTERNS)) {
      for (const pattern of patterns) {
        const similarity = calculateStringSimilarity(header, pattern);
        if (similarity > bestScore && similarity > 0.6) { // Minimum threshold
          bestMatch = canonicalField;
          bestScore = similarity;
          bestReason = similarity >= 0.9 ? 
            `Exact match: ${header} → ${canonicalField}` :
            `Header similarity: ${header} → ${canonicalField} (${Math.round(similarity * 100)}%)`;
        }
      }
    }
    
    if (bestMatch) {
      columnToFieldMap[header] = bestMatch;
      reasons[header] = bestReason;
    } else {
      unmappedColumns.push(header);
    }
  }
  
  // Determine most likely source type
  const sourceType = determineSourceType(columnToFieldMap);
  
  // Check for missing required fields
  const requiredFields = FIELD_DEFINITIONS[sourceType].required;
  const mappedFields = Object.values(columnToFieldMap);
  const missingRequired = requiredFields.filter(field => !mappedFields.includes(field));
  
  // Calculate overall confidence
  const confidence = calculateConfidence(headers, columnToFieldMap, sourceType, missingRequired);
  
  return {
    columnToFieldMap,
    confidence,
    sourceType,
    reasons,
    unmappedColumns,
    missingRequired
  };
}

/**
 * Determine the most likely source type based on mapped fields
 */
function determineSourceType(columnToFieldMap: Record<string, string>): 'one_liner' | 'shooting' | 'script' {
  const mappedFields = Object.values(columnToFieldMap);
  
  // Check for one-liner indicators (scene_slug is typically only in one-liners)
  if (mappedFields.includes('scene_slug') && mappedFields.includes('pages_decimal')) {
    return 'one_liner';
  }
  
  // Check for shooting schedule indicators
  if (mappedFields.includes('shoot_date') && mappedFields.includes('location')) {
    return 'shooting';
  }
  
  // Default to one_liner for CSV imports
  return 'one_liner';
}

/**
 * Calculate overall confidence score
 */
function calculateConfidence(
  headers: string[], 
  columnToFieldMap: Record<string, string>, 
  sourceType: 'one_liner' | 'shooting' | 'script',
  missingRequired: string[]
): number {
  const mappedCount = Object.keys(columnToFieldMap).length;
  const totalHeaders = headers.length;
  const requiredFields = FIELD_DEFINITIONS[sourceType].required;
  
  // Base score from mapping coverage
  const mappingScore = (mappedCount / totalHeaders) * 50;
  
  // Bonus for having required fields
  const requiredScore = ((requiredFields.length - missingRequired.length) / requiredFields.length) * 40;
  
  // Bonus for source type alignment
  const sourceTypeScore = sourceType === 'one_liner' ? 10 : sourceType === 'shooting' ? 8 : 5;
  
  const totalScore = mappingScore + requiredScore + sourceTypeScore;
  
  return Math.min(100, Math.max(0, Math.round(totalScore)));
}

/**
 * Get confidence level label
 */
export function getConfidenceLevel(confidence: number): 'High' | 'Medium' | 'Low' {
  if (confidence >= 80) return 'High';
  if (confidence >= 60) return 'Medium';
  return 'Low';
}

/**
 * Validate that all required fields are mapped for the given source type
 */
export function validateMapping(columnToFieldMap: Record<string, string>, sourceType: string): { 
  isValid: boolean; 
  missingFields: string[] 
} {
  const sourceTypeDef = FIELD_DEFINITIONS[sourceType as keyof typeof FIELD_DEFINITIONS];
  if (!sourceTypeDef) {
    return { isValid: false, missingFields: [] };
  }
  
  const mappedFields = Object.values(columnToFieldMap);
  const missingFields = sourceTypeDef.required.filter(field => !mappedFields.includes(field));
  
  return {
    isValid: missingFields.length === 0,
    missingFields
  };
}