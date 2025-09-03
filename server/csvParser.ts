import fs from "fs/promises";
import csv from "csv-parser";
import * as XLSX from "xlsx";
import { Readable } from "stream";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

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
    // Try to extract text using pdftotext (poppler-utils)
    let extractedText = '';
    
    try {
      const { stdout } = await execAsync(`pdftotext "${filePath}" -`);
      extractedText = stdout;
    } catch (pdfError) {
      console.log('pdftotext not available, trying alternative approach');
      
      // Fallback: Read PDF as binary and try to extract basic text patterns
      const fileBuffer = await fs.readFile(filePath);
      const text = fileBuffer.toString('latin1');
      
      // Basic text extraction from PDF structure
      const textMatches = text.match(/\(([^)]+)\)/g);
      if (textMatches) {
        extractedText = textMatches
          .map(match => match.slice(1, -1))
          .filter(text => text.trim().length > 2)
          .join('\n');
      }
    }
    
    if (!extractedText.trim()) {
      // Return a helpful structure for manual data entry
      const headers = ['Scene', 'Date', 'Location', 'Description', 'Notes'];
      const data: ParsedRow[] = [{
        Scene: 'PDF_DETECTED',
        Date: '',
        Location: '',
        Description: 'PDF file uploaded but text extraction failed. Please map the visible content manually or convert to CSV/Excel format.',
        Notes: 'Consider using "Save As" -> CSV from your PDF viewer or scheduling software.'
      }];
      
      return { headers, data };
    }
    
    // Parse the extracted text into schedule format
    const lines = extractedText.split('\n').filter(line => line.trim().length > 0);
    const scheduleData: ParsedRow[] = [];
    const headers = ['Scene', 'Date', 'Location', 'Description', 'Unit'];
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      
      // Skip obviously non-schedule lines
      if (trimmedLine.length < 3 || 
          trimmedLine.toLowerCase().includes('page') ||
          trimmedLine.toLowerCase().includes('total')) {
        continue;
      }
      
      // Try to identify schedule patterns
      const datePattern = /\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})\b/;
      const scenePattern = /(?:scene|sc\.?)\s*(\d+[a-z]*)/i;
      
      const dateMatch = trimmedLine.match(datePattern);
      const sceneMatch = trimmedLine.match(scenePattern);
      
      // Split line into potential columns (by multiple spaces or tabs)
      const parts = trimmedLine.split(/\s{2,}|\t/).filter(p => p.trim());
      
      const row: ParsedRow = {
        Scene: sceneMatch ? sceneMatch[1] : (parts[0] || ''),
        Date: dateMatch ? dateMatch[1] : (parts[1] || ''),
        Location: parts[2] || '',
        Description: parts.length > 3 ? parts.slice(3).join(' ') : trimmedLine,
        Unit: parts[4] || ''
      };
      
      scheduleData.push(row);
    }
    
    // If we didn't extract meaningful data, provide a template
    if (scheduleData.length === 0) {
      scheduleData.push({
        Scene: 'EXAMPLE',
        Date: '',
        Location: '',
        Description: 'PDF processed but no schedule data detected. Please review and map fields manually.',
        Unit: ''
      });
    }
    
    return { headers, data: scheduleData };
    
  } catch (error) {
    console.error('Error parsing PDF file:', error);
    
    // Even if parsing fails, don't throw an error - provide a template
    const headers = ['Scene', 'Date', 'Location', 'Description', 'Unit'];
    const data: ParsedRow[] = [{
      Scene: 'PDF_ERROR',
      Date: '',
      Location: '',
      Description: `PDF upload successful but parsing encountered an issue. Please review the content and map fields manually.`,
      Unit: ''
    }];
    
    return { headers, data };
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