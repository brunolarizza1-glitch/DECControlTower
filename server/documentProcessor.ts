import mammoth from 'mammoth';

export interface ExtractedContent {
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
  rawText: string;
}

export class DocumentProcessor {
  
  async extractText(file: Buffer, mimeType: string): Promise<string> {
    try {
      switch (mimeType) {
        case 'application/pdf':
          // For now, return a helpful message for PDFs
          // We'll implement PDF parsing in the next iteration
          return 'PDF processing is currently being set up. Please use DOC, DOCX, or TXT files for now.';
          
        case 'application/msword':
        case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
          const docResult = await mammoth.extractRawText({ buffer: file });
          return docResult.value;
          
        case 'text/plain':
          return file.toString('utf-8');
          
        default:
          throw new Error(`Unsupported file type: ${mimeType}`);
      }
    } catch (error) {
      console.error('Text extraction error:', error);
      throw new Error('Failed to extract text from document');
    }
  }

  async processDocument(file: Buffer, mimeType: string, filename: string): Promise<ExtractedContent> {
    const rawText = await this.extractText(file, mimeType);
    
    // Determine document type and confidence
    const { type, confidence } = this.detectDocumentType(rawText, filename);
    
    // Extract content based on document type
    const scenes = this.extractScenes(rawText, type);
    const dates = this.extractDates(rawText, type);
    const characters = this.extractCharacters(rawText, type);
    const locations = this.extractLocations(rawText, type);
    const revisions = this.extractRevisions(rawText, type);
    
    return {
      type,
      confidence,
      scenes,
      dates,
      characters,
      locations,
      revisions,
      rawText
    };
  }

  private detectDocumentType(text: string, filename: string): { type: ExtractedContent['type'], confidence: number } {
    const lowerText = text.toLowerCase();
    const lowerFilename = filename.toLowerCase();
    
    // Script detection patterns
    const scriptPatterns = [
      /fade in:/i,
      /int\.|ext\./i,
      /scene \d+/i,
      /character.*\n.*dialogue/i,
      /screenplay|script/i,
      /(cont'd|continued)/i
    ];
    
    // Schedule detection patterns  
    const schedulePatterns = [
      /call time/i,
      /wrap time/i,
      /location.*date/i,
      /unit.*scene/i,
      /schedule|callsheet/i,
      /\d{1,2}\/\d{1,2}\/\d{2,4}/g // date patterns
    ];
    
    // One-liner detection patterns
    const oneLinerPatterns = [
      /one.?liner/i,
      /scene.*description.*location/i,
      /d\/n.*pages/i,
      /\d+\s+pages/i
    ];
    
    let scriptScore = 0;
    let scheduleScore = 0;
    let oneLinerScore = 0;
    
    // Check filename
    if (lowerFilename.includes('script') || lowerFilename.includes('screenplay')) scriptScore += 0.3;
    if (lowerFilename.includes('schedule') || lowerFilename.includes('call')) scheduleScore += 0.3;
    if (lowerFilename.includes('liner') || lowerFilename.includes('summary')) oneLinerScore += 0.3;
    
    // Check content patterns
    scriptPatterns.forEach(pattern => {
      if (pattern.test(lowerText)) scriptScore += 0.2;
    });
    
    schedulePatterns.forEach(pattern => {
      if (pattern.test(lowerText)) scheduleScore += 0.2;
    });
    
    oneLinerPatterns.forEach(pattern => {
      if (pattern.test(lowerText)) oneLinerScore += 0.2;
    });
    
    // Determine type and confidence
    const maxScore = Math.max(scriptScore, scheduleScore, oneLinerScore);
    
    if (maxScore < 0.4) {
      return { type: 'unknown', confidence: maxScore };
    }
    
    if (scriptScore === maxScore) {
      return { type: 'script', confidence: Math.min(scriptScore, 1.0) };
    } else if (scheduleScore === maxScore) {
      return { type: 'schedule', confidence: Math.min(scheduleScore, 1.0) };
    } else {
      return { type: 'one-liner', confidence: Math.min(oneLinerScore, 1.0) };
    }
  }

  private extractScenes(text: string, type: ExtractedContent['type']): ExtractedContent['scenes'] {
    const scenes: ExtractedContent['scenes'] = [];
    
    if (type === 'script') {
      // Script scene extraction
      const sceneRegex = /(?:SCENE\s+)?(\d+[A-Z]*)\s*[-.]?\s*(INT\.|EXT\.)\s*([^\n]+?)(?:\s*-\s*(DAY|NIGHT|DAWN|DUSK))?/gi;
      let match;
      
      while ((match = sceneRegex.exec(text)) !== null) {
        const [, number, intExt, location, timeOfDay] = match;
        
        // Extract scene description (look for action lines after scene header)
        const sceneStart = match.index + match[0].length;
        const nextSceneRegex = /(?:SCENE\s+)?\d+[A-Z]*\s*[-.]?\s*(?:INT\.|EXT\.)/gi;
        nextSceneRegex.lastIndex = sceneStart;
        const nextMatch = nextSceneRegex.exec(text);
        const sceneEnd = nextMatch ? nextMatch.index : text.length;
        const sceneContent = text.slice(sceneStart, sceneEnd);
        
        // Extract description from first few lines
        const lines = sceneContent.split('\n').filter(line => line.trim());
        const description = lines.slice(0, 3).join(' ').trim().substring(0, 200);
        
        // Extract SFX requirements
        const sfxRequirements = this.extractSFXFromScene(sceneContent);
        
        scenes.push({
          number: number.trim(),
          description,
          location: `${intExt.replace('.', '')} ${location.trim()}${timeOfDay ? ` - ${timeOfDay}` : ''}`,
          sfxRequirements
        });
      }
    } else if (type === 'one-liner' || type === 'schedule') {
      // One-liner or schedule scene extraction
      const lines = text.split('\n');
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        // Look for scene numbers
        const sceneMatch = line.match(/(?:scene\s*)?(\d+[a-z]*)/i);
        if (sceneMatch) {
          const number = sceneMatch[1];
          
          // Try to extract description from same line or next few lines
          let description = line.replace(sceneMatch[0], '').trim();
          if (!description && i + 1 < lines.length) {
            description = lines[i + 1].trim();
          }
          
          // Extract location if present
          const locationMatch = line.match(/(int\.|ext\.)\s*([^-\n]+)/i);
          const location = locationMatch ? `${locationMatch[1].replace('.', '')} ${locationMatch[2].trim()}` : undefined;
          
          scenes.push({
            number,
            description: description.substring(0, 200),
            location
          });
        }
      }
    }
    
    return scenes;
  }

  private extractDates(text: string, type: ExtractedContent['type']): ExtractedContent['dates'] {
    const dates: ExtractedContent['dates'] = [];
    
    if (type === 'schedule') {
      const dateRegex = /(\d{1,2}\/\d{1,2}\/\d{2,4}|\w+\s+\d{1,2},?\s+\d{4})/g;
      const sceneRegex = /scenes?\s*(\d+[a-z]*(?:[,\s]+\d+[a-z]*)*)/gi;
      const unitRegex = /(\d+(?:st|nd|rd|th)\s+unit)/gi;
      
      const lines = text.split('\n');
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const dateMatch = line.match(dateRegex);
        
        if (dateMatch) {
          const date = dateMatch[0];
          const scenes: string[] = [];
          let unit: string | undefined;
          
          // Look for scenes in current and next few lines
          for (let j = i; j < Math.min(i + 5, lines.length); j++) {
            const scenesMatch = lines[j].match(sceneRegex);
            if (scenesMatch) {
              const sceneNumbers = scenesMatch[1].split(/[,\s]+/).filter(s => s.trim());
              scenes.push(...sceneNumbers);
            }
            
            const unitMatch = lines[j].match(unitRegex);
            if (unitMatch) {
              unit = unitMatch[1];
            }
          }
          
          if (scenes.length > 0) {
            dates.push({ date, scenes, unit });
          }
        }
      }
    }
    
    return dates;
  }

  private extractCharacters(text: string, type: ExtractedContent['type']): string[] {
    const characters = new Set<string>();
    
    if (type === 'script') {
      // In scripts, character names are typically in ALL CAPS before dialogue
      const characterRegex = /^([A-Z][A-Z\s']+[A-Z])\s*$/gm;
      let match;
      
      while ((match = characterRegex.exec(text)) !== null) {
        const name = match[1].trim();
        // Filter out common script terms that aren't character names
        if (!this.isScriptTerm(name) && name.length > 2 && name.length < 30) {
          characters.add(name);
        }
      }
    }
    
    return Array.from(characters).slice(0, 20); // Limit to prevent noise
  }

  private extractLocations(text: string, type: ExtractedContent['type']): string[] {
    const locations = new Set<string>();
    
    // Extract from scene headers
    const locationRegex = /(?:INT\.|EXT\.)\s*([^-\n]+?)(?:\s*-\s*(?:DAY|NIGHT|DAWN|DUSK))?/gi;
    let match;
    
    while ((match = locationRegex.exec(text)) !== null) {
      const location = match[1].trim();
      if (location.length > 2 && location.length < 50) {
        locations.add(location);
      }
    }
    
    return Array.from(locations);
  }

  private extractRevisions(text: string, type: ExtractedContent['type']): ExtractedContent['revisions'] {
    const revisions: ExtractedContent['revisions'] = [];
    
    // Look for revision indicators
    const revisionRegex = /(?:REVISED|REVISION|CHANGED|ADDED|OMITTED)\s*:?\s*([^\n]+)/gi;
    let match;
    
    while ((match = revisionRegex.exec(text)) !== null) {
      revisions.push({
        type: match[0].split(':')[0].trim().toLowerCase(),
        description: match[1].trim()
      });
    }
    
    return revisions;
  }

  private extractSFXFromScene(sceneText: string): string[] {
    const sfxTerms = new Set<string>();
    
    // Common SFX keywords
    const sfxPatterns = [
      /blood/gi,
      /explosion/gi,
      /fire/gi,
      /smoke/gi,
      /rain/gi,
      /wind/gi,
      /crash/gi,
      /gunshot/gi,
      /bullet\s*hit/gi,
      /squib/gi,
      /wire\s*work/gi,
      /stunt/gi,
      /practical\s*effect/gi,
      /animatronic/gi,
      /prosthetic/gi,
      /makeup\s*fx/gi,
      /special\s*effect/gi
    ];
    
    sfxPatterns.forEach(pattern => {
      const matches = sceneText.match(pattern);
      if (matches) {
        matches.forEach(match => sfxTerms.add(match.toLowerCase()));
      }
    });
    
    return Array.from(sfxTerms);
  }

  private isScriptTerm(text: string): boolean {
    const scriptTerms = [
      'FADE IN', 'FADE OUT', 'CUT TO', 'MATCH CUT', 'SMASH CUT',
      'CONTINUED', 'CONT\'D', 'MONTAGE', 'SERIES OF SHOTS',
      'INSERT', 'CLOSE UP', 'EXTREME CLOSE UP', 'WIDE SHOT',
      'MEDIUM SHOT', 'TWO SHOT', 'OVER THE SHOULDER'
    ];
    
    return scriptTerms.some(term => text.includes(term));
  }
}