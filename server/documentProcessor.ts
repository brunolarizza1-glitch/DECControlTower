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
          const pdfParse = await import('pdf-parse');
          const pdfResult = await pdfParse.default(file, {
            // PDF parsing options for better text extraction
            max: 0, // Parse all pages
            version: 'v1.10.100' // Use latest PDF version
          });
          
          if (!pdfResult.text || pdfResult.text.trim().length === 0) {
            throw new Error('PDF appears to be empty or contains no extractable text');
          }
          
          // Clean up common PDF extraction artifacts
          return pdfResult.text
            .replace(/\s+/g, ' ')  // Normalize whitespace
            .replace(/\f/g, '\n')  // Replace form feeds with newlines
            .trim();
          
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
    
    // Clean text for better processing
    const cleanedText = this.cleanScriptText(rawText);
    
    // Determine document type and confidence
    const { type, confidence } = this.detectDocumentType(cleanedText, filename);
    
    console.log(`Processing ${type} document with ${confidence.toFixed(2)} confidence`);
    
    // Extract content based on document type using cleaned text
    const scenes = this.extractScenes(cleanedText, type);
    const dates = this.extractDates(cleanedText, type);
    const characters = this.extractCharacters(cleanedText, type);
    const locations = this.extractLocations(cleanedText, type);
    const revisions = this.extractRevisions(cleanedText, type);
    
    console.log(`Extraction complete: ${scenes.length} scenes, ${characters.length} characters, ${locations.length} locations`);
    
    return {
      type,
      confidence,
      scenes,
      dates,
      characters,
      locations,
      revisions,
      rawText: cleanedText
    };
  }

  private detectDocumentType(text: string, filename: string): { type: ExtractedContent['type'], confidence: number } {
    // Clean text for better analysis - remove page numbers and headers
    const cleanText = this.cleanScriptText(text);
    const lowerText = cleanText.toLowerCase();
    const lowerFilename = filename.toLowerCase();
    
    // Enhanced script detection patterns
    const scriptPatterns = [
      /fade in:/i,
      /fade out:/i,
      /cut to:/i,
      /(int\.|ext\.)\s+[^\n]+/i, // Scene headers
      /(cont'd|continued)/i,
      /screenplay|script/i,
      /written by/i,
      /blackout/i,
      /the end/i,
      /\([^)]*(?:v\.o\.|o\.s\.)\)/i, // Voice over patterns
      /^[A-Z][A-Z\s'.-]+$/m // Character name patterns
    ];
    
    // Schedule detection patterns  
    const schedulePatterns = [
      /call time/i,
      /wrap time/i,
      /location.*date/i,
      /unit.*scene/i,
      /schedule|callsheet/i,
      /\d{1,2}\/\d{1,2}\/\d{2,4}/, // Date patterns
      /crew call/i,
      /talent call/i,
      /setup time/i
    ];
    
    // One-liner detection patterns
    const oneLinerPatterns = [
      /one.?liner/i,
      /scene.*description.*location/i,
      /d\/n.*pages/i,
      /\d+\s+pages/i,
      /scene\s+\d+.*location/i,
      /breakdown/i
    ];
    
    let scriptScore = 0;
    let scheduleScore = 0;
    let oneLinerScore = 0;
    
    // Check filename (weighted heavily)
    if (lowerFilename.includes('script') || lowerFilename.includes('screenplay')) scriptScore += 0.4;
    if (lowerFilename.includes('schedule') || lowerFilename.includes('call')) scheduleScore += 0.4;
    if (lowerFilename.includes('liner') || lowerFilename.includes('summary') || lowerFilename.includes('breakdown')) oneLinerScore += 0.4;
    
    // Check content patterns with different weights
    scriptPatterns.forEach(pattern => {
      const matches = lowerText.match(pattern);
      if (matches) {
        scriptScore += 0.15 * Math.min(matches.length, 3); // Cap at 3 matches per pattern
      }
    });
    
    schedulePatterns.forEach(pattern => {
      const matches = lowerText.match(pattern);
      if (matches) {
        scheduleScore += 0.15 * Math.min(matches.length, 3);
      }
    });
    
    oneLinerPatterns.forEach(pattern => {
      const matches = lowerText.match(pattern);
      if (matches) {
        oneLinerScore += 0.15 * Math.min(matches.length, 3);
      }
    });
    
    // Additional script indicators
    const sceneHeaderCount = (lowerText.match(/(int\.|ext\.)/g) || []).length;
    if (sceneHeaderCount > 3) {
      scriptScore += Math.min(sceneHeaderCount * 0.05, 0.3); // More scene headers = more likely script
    }
    
    // Character name patterns (ALL CAPS names followed by dialogue)
    const characterPattern = /^[A-Z][A-Z\s'.-]+$/gm;
    const characterMatches = cleanText.match(characterPattern) || [];
    if (characterMatches.length > 5) {
      scriptScore += Math.min(characterMatches.length * 0.02, 0.25);
    }
    
    // Determine type and confidence
    const maxScore = Math.max(scriptScore, scheduleScore, oneLinerScore);
    
    console.log(`Document type detection - Script: ${scriptScore.toFixed(2)}, Schedule: ${scheduleScore.toFixed(2)}, One-liner: ${oneLinerScore.toFixed(2)}`);
    
    if (maxScore < 0.3) {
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

  private cleanScriptText(text: string): string {
    // Enhanced cleaning for PDF-extracted text
    let cleaned = text
      // Remove page numbers and headers/footers
      .replace(/^\s*\d+\s*$/gm, '')
      .replace(/^\s*PAGE\s+\d+\s*$/gmi, '')
      .replace(/^\s*\d+\.\s*$/gm, '')
      // Remove PDF-specific artifacts
      .replace(/^\s*\f\s*$/gm, '') // Form feed characters
      .replace(/\s{2,}/g, ' ') // Multiple spaces to single space
      .replace(/\t+/g, ' ') // Tabs to spaces
      // Preserve scene structure formatting
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      // Clean line breaks but preserve paragraphs
      .replace(/\s+\n/g, '\n') // Trailing spaces
      .replace(/\n\s+/g, '\n') // Leading spaces on new lines
      // Fix common PDF extraction issues with scene headers
      .replace(/(\b(?:INT|EXT)\.?)\s*\n\s*([A-Z])/g, '$1 $2') // Fix broken scene headers
      .replace(/([A-Z])\s*\n\s*-\s*(DAY|NIGHT|CONTINUOUS)/g, '$1 - $2'); // Fix broken time indicators
    
    return cleaned;
  }

  private extractScenes(text: string, type: ExtractedContent['type']): ExtractedContent['scenes'] {
    const scenes: ExtractedContent['scenes'] = [];
    
    if (type === 'script') {
      // Enhanced script scene extraction - looks for ALL scene headers regardless of numbering
      // Professional script format: INT./EXT. LOCATION - TIME OF DAY
      const sceneHeaderRegex = /^(?:\s*(?:SCENE\s+\d+[A-Z]*\s*)?(?:[-.]?\s*)?)?(?:(INT\.|EXT\.)\s+)([^-\n]+?)(?:\s*-\s*(DAY|NIGHT|DAWN|DUSK|CONTINUOUS|LATER|MORNING|EVENING|SUNSET|SUNRISE|MOMENTS LATER|NIGHT - CONTINUOUS))?(?:\s*)?$/gim;
      
      let sceneNumber = 1;
      const sceneMatches: Array<{ match: RegExpExecArray, number: number }> = [];
      
      // First pass: collect all scene headers
      let match;
      while ((match = sceneHeaderRegex.exec(text)) !== null) {
        sceneMatches.push({ match, number: sceneNumber++ });
      }
      
      console.log(`Found ${sceneMatches.length} scene headers in script`);
      
      // Second pass: process each scene and extract content
      for (let i = 0; i < sceneMatches.length; i++) {
        const currentScene = sceneMatches[i];
        const nextScene = sceneMatches[i + 1];
        
        const [fullMatch, intExt, location, timeOfDay] = currentScene.match;
        const sceneStart = currentScene.match.index! + fullMatch.length;
        const sceneEnd = nextScene ? nextScene.match.index! : text.length;
        const sceneContent = text.slice(sceneStart, sceneEnd);
        
        // Extract action lines and dialogue for scene description
        const sceneLines = sceneContent.split('\n')
          .map(line => line.trim())
          .filter(line => line.length > 0);
        
        // Get first few action lines (not character names or dialogue)
        const actionLines = [];
        for (const line of sceneLines) {
          // Skip character names (ALL CAPS at start of line, usually followed by dialogue)
          if (this.isCharacterName(line)) continue;
          // Skip parentheticals
          if (line.startsWith('(') && line.endsWith(')')) continue;
          // Skip page breaks and transitions
          if (this.isScriptTransition(line)) continue;
          
          // This is likely an action line
          actionLines.push(line);
          if (actionLines.length >= 3) break;
        }
        
        const description = actionLines.join(' ').substring(0, 200);
        
        // Extract ALL SFX requirements from this scene's content
        const sfxRequirements = this.extractSFXFromScene(sceneContent);
        
        // Clean up location
        const cleanLocation = location.replace(/^\s*[-.\s]+/, '').replace(/\s*[-.\s]+$/, '').trim();
        
        scenes.push({
          number: currentScene.number.toString(),
          description: description || `Scene at ${cleanLocation}`,
          location: `${intExt?.replace('.', '') || 'INT'} ${cleanLocation}${timeOfDay ? ` - ${timeOfDay}` : ''}`,
          sfxRequirements
        });
      }
      
      // Also scan for any additional scenes that might have different formatting
      this.extractAdditionalScenes(text, scenes);
      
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

  private extractAdditionalScenes(text: string, existingScenes: ExtractedContent['scenes']): void {
    // Look for alternative scene header formats that might have been missed
    const alternativePatterns = [
      // FADE IN type scenes
      /^(?:FADE IN:|CUT TO:)\s*(.+)$/gim,
      // Location headers without INT/EXT
      /^(?:[A-Z\s-]+)(?:DAY|NIGHT|CONTINUOUS)$/gim
    ];
    
    // This could be expanded to catch edge cases in different script formats
  }

  private isCharacterName(line: string): boolean {
    // Character names are typically ALL CAPS, centered, and not scene directions
    return /^[A-Z][A-Z\s'.-]{1,30}[A-Z]$/.test(line.trim()) && 
           !this.isScriptTerm(line.trim()) &&
           !line.includes('INT.') && 
           !line.includes('EXT.');
  }

  private isScriptTransition(line: string): boolean {
    const transitions = [
      'CUT TO:', 'FADE IN:', 'FADE OUT:', 'DISSOLVE TO:', 'MATCH CUT:',
      'SMASH CUT:', 'CROSS CUT:', 'CONTINUED:', '(CONTINUED)', 'THE END',
      'BLACKOUT', 'WHITE OUT'
    ];
    
    return transitions.some(transition => line.toUpperCase().includes(transition));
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
      // Enhanced character extraction - scan entire script for character names
      // Method 1: Look for character names before dialogue (standard screenplay format)
      const characterRegex = /^[\s]*([A-Z][A-Z\s'.-]{2,28}[A-Z])\s*$/gm;
      let match;
      
      while ((match = characterRegex.exec(text)) !== null) {
        const name = match[1].trim();
        
        // Filter out script terms, transitions, and scene headers
        if (this.isValidCharacterName(name)) {
          characters.add(name);
        }
      }
      
      // Method 2: Look for characters mentioned in action lines
      const actionCharacterRegex = /\b([A-Z][A-Z\s'.-]{2,20}[A-Z])\b/g;
      const lines = text.split('\n');
      
      for (const line of lines) {
        const trimmedLine = line.trim();
        
        // Skip scene headers, transitions, and character dialogue headers
        if (trimmedLine.match(/^(INT\.|EXT\.)/i) || 
            this.isScriptTransition(trimmedLine) ||
            trimmedLine.match(/^[A-Z][A-Z\s'.-]+$/)) {
          continue;
        }
        
        // Look for character names in action lines
        let actionMatch;
        while ((actionMatch = actionCharacterRegex.exec(trimmedLine)) !== null) {
          const name = actionMatch[1].trim();
          if (this.isValidCharacterName(name)) {
            characters.add(name);
          }
        }
      }
      
      // Method 3: Look for specific patterns like "CHARACTER (V.O.)" or "CHARACTER (O.S.)"
      const voiceOverRegex = /^[\s]*([A-Z][A-Z\s'.-]{2,28}[A-Z])\s*\((?:V\.O\.|O\.S\.|CONT'D)\)/gm;
      while ((match = voiceOverRegex.exec(text)) !== null) {
        const name = match[1].trim();
        if (this.isValidCharacterName(name)) {
          characters.add(name);
        }
      }
    }
    
    // Convert to array and sort by frequency (characters appearing more often first)
    const characterList = Array.from(characters);
    
    // Count character appearances for better sorting
    const characterCounts = new Map<string, number>();
    characterList.forEach(char => {
      const regex = new RegExp(`\\b${char}\\b`, 'gi');
      const matches = text.match(regex);
      characterCounts.set(char, matches ? matches.length : 0);
    });
    
    // Sort by frequency (most mentioned first)
    characterList.sort((a, b) => (characterCounts.get(b) || 0) - (characterCounts.get(a) || 0));
    
    return characterList.slice(0, 25); // Return top 25 characters
  }

  private isValidCharacterName(name: string): boolean {
    // Filter out common script terms that aren't character names
    if (this.isScriptTerm(name)) return false;
    
    // Must be reasonable length
    if (name.length < 3 || name.length > 30) return false;
    
    // Shouldn't contain scene location indicators
    if (name.includes('INT.') || name.includes('EXT.')) return false;
    
    // Shouldn't be all punctuation
    if (!name.match(/[A-Z]/)) return false;
    
    // Common non-character terms to filter out
    const nonCharacterTerms = [
      'TITLE CARD', 'SUPER', 'SUBTITLE', 'CAPTION', 'INSERT', 'CLOSE UP',
      'WIDE SHOT', 'MEDIUM SHOT', 'TIGHT', 'ANGLE', 'REVERSE', 'BACK',
      'SAME TIME', 'MEANWHILE', 'LATER', 'EARLIER', 'MORNING', 'EVENING',
      'FLASHBACK', 'FLASH FORWARD', 'MONTAGE', 'SERIES OF SHOTS',
      'MOMENTS LATER', 'CONTINUOUS', 'THE NEXT DAY', 'THAT NIGHT',
      'SOUND EFFECTS', 'MUSIC', 'VOICE OVER', 'NARRATOR', 'ANNOUNCER'
    ];
    
    return !nonCharacterTerms.some(term => name.includes(term));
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
    
    // Comprehensive SFX patterns - organized by category
    const sfxCategories = {
      // Explosions and Fire
      explosions: [
        /\bexplosion?s?\b/gi,
        /\bblasts?\b/gi,
        /\bdetonate?s?\b/gi,
        /\bbomb?s?\b/gi,
        /\bgrenade?s?\b/gi,
        /\bfire\s*ball?s?\b/gi,
        /\bburning?\b/gi,
        /\bflames?\b/gi,
        /\bignite?s?\b/gi
      ],
      
      // Blood and Gore
      blood: [
        /\bblood\b/gi,
        /\bbleeding?\b/gi,
        /\bbleeds?\b/gi,
        /\bgore?y?\b/gi,
        /\bsquib?s?\b/gi,
        /\bwounds?\b/gi,
        /\bcut(?:ting|s)?\b/gi,
        /\bstab(?:bing|s)?\b/gi,
        /\bslash(?:ing|es)?\b/gi
      ],
      
      // Stunts and Wire Work
      stunts: [
        /\bstunt?s?\b/gi,
        /\bwire\s*work\b/gi,
        /\bwires?\b/gi,
        /\bfalling?\b/gi,
        /\bfall?s?\b/gi,
        /\bjump?s?\b/gi,
        /\bleap?s?\b/gi,
        /\bflip?s?\b/gi,
        /\bflipping?\b/gi,
        /\bcombat\b/gi,
        /\bfight(?:ing)?\b/gi,
        /\bchase\b/gi
      ],
      
      // Weapons and Combat
      weapons: [
        /\bgunshots?\b/gi,
        /\bfiring?\b/gi,
        /\bfires?\b/gi,
        /\bshooting?\b/gi,
        /\bshoots?\b/gi,
        /\bbullet?s?\b/gi,
        /\bhit?s?\b/gi,
        /\bimpact?s?\b/gi,
        /\bslash(?:ing|es)?\b/gi,
        /\bsword?s?\b/gi,
        /\bknife\b/gi,
        /\bknives?\b/gi,
        /\bweapons?\b/gi,
        /\bmuzzle\s*flash\b/gi
      ],
      
      // Weather and Environmental
      weather: [
        /\brain(?:ing)?\b/gi,
        /\bstorm?s?\b/gi,
        /\bwind?y?\b/gi,
        /\bfog\b/gi,
        /\bmist\b/gi,
        /\bsmoke\b/gi,
        /\bsmoking?\b/gi,
        /\bsnow(?:ing)?\b/gi,
        /\blightning?\b/gi,
        /\bthunder\b/gi
      ],
      
      // Crashes and Destruction
      crashes: [
        /\bcrash(?:ing|es)?\b/gi,
        /\bcollision?s?\b/gi,
        /\bsmash(?:ing|es)?\b/gi,
        /\bdestroy(?:ing|s)?\b/gi,
        /\bdemolish(?:ing|es)?\b/gi,
        /\bbreak(?:ing|s)?\b/gi,
        /\bshatter(?:ing|s)?\b/gi,
        /\bwreck(?:ing|s)?\b/gi
      ],
      
      // Makeup and Prosthetics
      makeup: [
        /\bmakeup\s*(?:fx|effects?)\b/gi,
        /\bprosthetic?s?\b/gi,
        /\banimatronic?s?\b/gi,
        /\bmask?s?\b/gi,
        /\btransformation?s?\b/gi,
        /\bmorphing?\b/gi,
        /\baging?\b/gi,
        /\bwounds?\b/gi,
        /\bscars?\b/gi
      ],
      
      // Supernatural/Fantasy Effects
      supernatural: [
        /\bmagic(?:al)?\b/gi,
        /\bspell?s?\b/gi,
        /\bpower?s?\b/gi,
        /\benergy\b/gi,
        /\blaser?s?\b/gi,
        /\bbeam?s?\b/gi,
        /\bray?s?\b/gi,
        /\bteleport(?:ing|s)?\b/gi,
        /\bvanish(?:ing|es)?\b/gi,
        /\bappear(?:ing|s)?\b/gi,
        /\bmateriali[sz](?:ing|es)?\b/gi,
        /\btentacle?s?\b/gi,
        /\btransform(?:ing|s)?\b/gi
      ],
      
      // Mechanical and Technical
      mechanical: [
        /\bmechanical?\b/gi,
        /\brobotic?s?\b/gi,
        /\bhydraulic?s?\b/gi,
        /\bpneumatic?s?\b/gi,
        /\bmotors?\b/gi,
        /\bengines?\b/gi,
        /\bmachinery\b/gi,
        /\brig?s?\b/gi,
        /\bpulley?s?\b/gi,
        /\bcables?\b/gi
      ],
      
      // Practical Effects
      practical: [
        /\bpractical\s*effects?\b/gi,
        /\bspecial\s*effects?\b/gi,
        /\bsfx\b/gi,
        /\bvfx\b/gi,
        /\beffects?\b/gi,
        /\bminiature?s?\b/gi,
        /\bmodel?s?\b/gi,
        /\bpyro(?:technic?s?)?\b/gi,
        /\bexplosive?s?\b/gi
      ]
    };
    
    // Search through all categories
    Object.entries(sfxCategories).forEach(([category, patterns]) => {
      patterns.forEach(pattern => {
        const matches = sceneText.match(pattern);
        if (matches) {
          matches.forEach(match => {
            const cleanMatch = match.trim().toLowerCase();
            if (cleanMatch.length > 2) {
              sfxTerms.add(cleanMatch);
            }
          });
        }
      });
    });
    
    // Also look for action-specific SFX requirements in parentheticals and stage directions
    const actionPatterns = [
      /\([^)]*(?:effect|sfx|practical|stunt|wire|blood|fire|smoke)[^)]*\)/gi,
      /\b(?:practical|special|visual)\s+(?:effect|fx)\b/gi,
      /\b(?:rig|rigged|rigging)\b/gi,
      /\b(?:harness|harnesses)\b/gi,
      /\b(?:safety|padding|mat)\b/gi
    ];
    
    actionPatterns.forEach(pattern => {
      const matches = sceneText.match(pattern);
      if (matches) {
        matches.forEach(match => {
          const cleanMatch = match.trim().toLowerCase();
          sfxTerms.add(cleanMatch);
        });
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