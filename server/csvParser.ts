import fs from "fs/promises";
import csv from "csv-parser";
import * as XLSX from "xlsx";
import { Readable } from "stream";

export interface ParsedRow {
  [key: string]: string | number | null;
}

export interface ParseResult {
  headers: string[];
  data: ParsedRow[];
}

export async function parseScheduleFile(filePath: string, filename: string): Promise<ParseResult> {
  const ext = filename.split('.').pop()?.toLowerCase();
  
  if (ext === 'csv') {
    return parseCSVFile(filePath);
  } else if (ext === 'xlsx' || ext === 'xls') {
    return parseExcelFile(filePath);
  } else if (ext === 'pdf') {
    return parsePDFFile(filePath);
  } else {
    throw new Error('Unsupported file format. Please use CSV, Excel, or PDF files.');
  }
}

async function parseCSVFile(filePath: string): Promise<ParseResult> {
  return new Promise(async (resolve, reject) => {
    try {
      const fileContent = await fs.readFile(filePath, 'utf-8');
      const results: ParsedRow[] = [];
      let headers: string[] = [];
      
      Readable.from(fileContent)
        .pipe(csv())
        .on('headers', (headerList: string[]) => {
          headers = headerList;
        })
        .on('data', (data: ParsedRow) => {
          results.push(data);
        })
        .on('end', () => {
          resolve({ headers, data: results });
        })
        .on('error', reject);
    } catch (error) {
      reject(error);
    }
  });
}

async function parseExcelFile(filePath: string): Promise<ParseResult> {
  try {
    const fileBuffer = await fs.readFile(filePath);
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // Convert to JSON with header: 1 to get raw data
    const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
    
    if (rawData.length === 0) {
      return { headers: [], data: [] };
    }
    
    const headers = rawData[0].map((header: any) => String(header || '').trim());
    const data = rawData.slice(1).map(row => {
      const obj: ParsedRow = {};
      headers.forEach((header, index) => {
        obj[header] = row[index] || null;
      });
      return obj;
    });
    
    return { headers, data };
  } catch (error) {
    throw new Error(`Failed to parse Excel file: ${error}`);
  }
}

async function parsePDFFile(filePath: string): Promise<ParseResult> {
  try {
    // For now, return a helpful message that PDF parsing is not yet supported
    // This prevents the error while we work on a better PDF parsing solution
    const headers = ['Content', 'Message'];
    const data: ParsedRow[] = [{
      Content: 'PDF Support',
      Message: 'PDF files are detected but parsing is not yet fully implemented. Please convert your schedule to CSV or Excel format for now.'
    }];
    
    return { headers, data };
  } catch (error) {
    console.error('Error parsing PDF file:', error);
    throw new Error('PDF parsing is not yet supported. Please use CSV or Excel files.');
  }
}

// Field mapping utilities
export interface FieldMapping {
  [csvColumn: string]: string; // Maps CSV column to system field
}

export const STANDARD_SCENE_FIELDS = {
  'scene_number': 'Scene Number',
  'location': 'Location', 
  'time_of_day': 'Time of Day',
  'pages': 'Pages',
  'unit': 'Unit',
  'shoot_date': 'Shoot Date',
  'readiness': 'Readiness Status',
  'notes': 'Notes'
};

export const STANDARD_GAG_FIELDS = {
  'gag_name': 'Gag Name',
  'scene_number': 'Scene Number',
  'description': 'Description',
  'type': 'Type',
  'readiness': 'Readiness Status',
  'shop_prep': 'Shop Prep Status',
  'rigging_prep': 'Rigging Prep Status',
  'on_set_prep': 'On Set Prep Status'
};

export function suggestFieldMappings(headers: string[]): FieldMapping {
  const mapping: FieldMapping = {};
  
  headers.forEach(header => {
    const normalized = header.toLowerCase().replace(/[^a-z0-9]/g, '_');
    
    // Scene field suggestions
    if (normalized.includes('scene') && normalized.includes('num')) {
      mapping[header] = 'scene_number';
    } else if (normalized.includes('location') || normalized.includes('set')) {
      mapping[header] = 'location';
    } else if (normalized.includes('time') || normalized.includes('tod')) {
      mapping[header] = 'time_of_day';
    } else if (normalized.includes('page')) {
      mapping[header] = 'pages';
    } else if (normalized.includes('unit')) {
      mapping[header] = 'unit';
    } else if (normalized.includes('date') || normalized.includes('shoot')) {
      mapping[header] = 'shoot_date';
    } else if (normalized.includes('ready') || normalized.includes('status')) {
      mapping[header] = 'readiness';
    } else if (normalized.includes('note')) {
      mapping[header] = 'notes';
    }
    
    // Gag field suggestions
    else if (normalized.includes('gag') && normalized.includes('name')) {
      mapping[header] = 'gag_name';
    } else if (normalized.includes('description') || normalized.includes('desc')) {
      mapping[header] = 'description';
    } else if (normalized.includes('type')) {
      mapping[header] = 'type';
    } else if (normalized.includes('shop')) {
      mapping[header] = 'shop_prep';
    } else if (normalized.includes('rigging')) {
      mapping[header] = 'rigging_prep';
    } else if (normalized.includes('onset') || normalized.includes('on_set')) {
      mapping[header] = 'on_set_prep';
    }
  });
  
  return mapping;
}