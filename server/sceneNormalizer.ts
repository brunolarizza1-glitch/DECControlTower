/**
 * Utilities for normalizing scene data into the Canonical Scene Schema
 */

export interface RawSceneData {
  scene_number?: string;
  scene_slug?: string;
  unit?: string;
  shoot_date?: string;
  shoot_start_time?: string;
  location?: string;
  pages?: string;
  company_move?: string | boolean;
  banner?: string;
  is_omitted?: string | boolean;
  notes?: string;
  [key: string]: any; // Allow additional fields from imports
}

export interface NormalizedSceneData {
  sceneNumber: string;
  sceneSlug?: string;
  unit: string;
  shootDate?: string;
  shootStartTime?: string;
  location?: string;
  locationRaw?: string;
  pagesDecimal?: string;
  pagesRaw?: string;
  companyMove: boolean;
  banner?: string;
  isOmitted: boolean;
  notes?: string;
}

/**
 * Convert fractional pages to decimal
 * Examples: "3/8" -> "0.375", "1 2/8" -> "1.25", "2-3/8" -> "2.375"
 */
export function normalizePages(pagesStr: string): { decimal: string; raw: string } {
  if (!pagesStr || pagesStr.trim() === '') {
    return { decimal: '0', raw: '' };
  }

  const raw = pagesStr.trim();
  let decimal = '0';

  try {
    // Handle patterns like "1 2/8", "2-3/8", "3/8", "1.5", "2"
    const cleanStr = raw.replace(/[-–—]/g, ' ').trim();
    
    // Check if it's already a decimal
    if (/^\d+(\.\d+)?$/.test(cleanStr)) {
      decimal = cleanStr;
    } else if (cleanStr.includes('/')) {
      // Handle fractions
      const parts = cleanStr.split(/\s+/);
      let total = 0;
      
      for (const part of parts) {
        if (part.includes('/')) {
          const [num, denom] = part.split('/').map(n => parseInt(n.trim()));
          if (!isNaN(num) && !isNaN(denom) && denom !== 0) {
            total += num / denom;
          }
        } else {
          const wholeNum = parseInt(part.trim());
          if (!isNaN(wholeNum)) {
            total += wholeNum;
          }
        }
      }
      
      decimal = total.toString();
    } else {
      // Try to parse as a whole number
      const num = parseInt(cleanStr);
      if (!isNaN(num)) {
        decimal = num.toString();
      }
    }
  } catch (error) {
    console.warn(`Failed to normalize pages: "${pagesStr}"`, error);
  }

  return { decimal, raw };
}

/**
 * Normalize location names
 * Examples: "STG 3" -> "Stage 3", "EXT. HOUSE" -> "Ext. House"
 */
export function normalizeLocation(locationStr: string): { normalized: string; raw: string } {
  if (!locationStr || locationStr.trim() === '') {
    return { normalized: '', raw: '' };
  }

  const raw = locationStr.trim();
  let normalized = raw;

  try {
    // Common abbreviations
    const abbreviations: Record<string, string> = {
      'STG': 'Stage',
      'STAGE': 'Stage',
      'EXT.': 'Ext.',
      'EXT': 'Ext.',
      'INT.': 'Int.',
      'INT': 'Int.',
      'LOT': 'Lot',
      'BLDG': 'Building',
      'BUILDING': 'Building',
    };

    // Replace abbreviations while preserving case for non-abbreviations
    normalized = raw.replace(/\b(STG|STAGE|EXT\.?|INT\.?|LOT|BLDG|BUILDING)\b/gi, (match) => {
      const upper = match.toUpperCase().replace('.', '');
      return abbreviations[upper] || match;
    });

    // Clean up extra spaces
    normalized = normalized.replace(/\s+/g, ' ').trim();
    
    // Capitalize first letter of each word if it's not already mixed case
    if (normalized.toUpperCase() === normalized) {
      normalized = normalized.toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
    }
  } catch (error) {
    console.warn(`Failed to normalize location: "${locationStr}"`, error);
    normalized = raw;
  }

  return { normalized, raw };
}

/**
 * Convert various boolean representations to boolean
 */
export function normalizeBoolean(value: string | boolean | undefined): boolean {
  if (typeof value === 'boolean') return value;
  if (!value) return false;
  
  const str = value.toString().toLowerCase().trim();
  return ['true', 'yes', '1', 'y', 'on'].includes(str);
}

/**
 * Normalize scene number (preserve letters like 27A)
 */
export function normalizeSceneNumber(sceneNum: string): string {
  if (!sceneNum) return '';
  return sceneNum.toString().trim().toUpperCase();
}

/**
 * Main normalization function that converts raw scene data to canonical format
 */
export function normalizeSceneData(rawData: RawSceneData): NormalizedSceneData {
  const pages = normalizePages(rawData.pages || '');
  const location = normalizeLocation(rawData.location || '');
  
  return {
    sceneNumber: normalizeSceneNumber(rawData.scene_number || ''),
    sceneSlug: rawData.scene_slug?.trim() || undefined,
    unit: rawData.unit?.trim() || 'Main',
    shootDate: rawData.shoot_date?.trim() || undefined,
    shootStartTime: rawData.shoot_start_time?.trim() || undefined,
    location: location.normalized || undefined,
    locationRaw: location.raw || undefined,
    pagesDecimal: pages.decimal,
    pagesRaw: pages.raw || undefined,
    companyMove: normalizeBoolean(rawData.company_move),
    banner: rawData.banner?.trim() || undefined,
    isOmitted: normalizeBoolean(rawData.is_omitted),
    notes: rawData.notes?.trim() || undefined,
  };
}