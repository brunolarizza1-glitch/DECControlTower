import fs from "fs/promises";
import path from "path";

// Script parsing function
export async function parseScriptFile(filePath: string, filename: string) {
  const content = await fs.readFile(filePath, 'utf-8');
  const ext = path.extname(filename).toLowerCase();
  
  const scenes = [];
  let sceneCounter = 0;
  
  if (ext === '.fdx' || ext === '.fountain') {
    // Parse FDX/Fountain format
    const lines = content.split('\n');
    let currentScene = null;
    let sceneContent = [];
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      // Scene heading detection (INT./EXT. or SCENE)
      if (isSceneHeading(trimmed)) {
        // Save previous scene
        if (currentScene) {
          scenes.push({
            ...currentScene,
            content: sceneContent.join('\n').trim(),
            confidence: calculateConfidence(currentScene.sceneHeading),
          });
        }
        
        // Start new scene
        sceneCounter++;
        const parsed = parseSceneHeading(trimmed);
        currentScene = {
          sceneNumber: sceneCounter.toString(),
          sceneHeading: trimmed,
          timeOfDay: parsed.timeOfDay,
          location: parsed.location,
        };
        sceneContent = [trimmed];
      } else if (currentScene && trimmed) {
        sceneContent.push(trimmed);
      }
    }
    
    // Save last scene
    if (currentScene) {
      scenes.push({
        ...currentScene,
        content: sceneContent.join('\n').trim(),
        confidence: calculateConfidence(currentScene.sceneHeading),
      });
    }
  } else if (ext === '.pdf') {
    // For PDF, create a simple scene structure since text extraction is complex
    scenes.push({
      sceneNumber: '1',
      sceneHeading: 'PDF Import - Manual Review Required',
      timeOfDay: 'DAY',
      location: 'Unknown',
      content: 'PDF files require manual scene extraction. Please review and match scenes manually.',
      confidence: 'low',
    });
  }
  
  return scenes;
}

function isSceneHeading(line: string): boolean {
  const upper = line.toUpperCase();
  return (
    upper.startsWith('INT.') ||
    upper.startsWith('EXT.') ||
    upper.startsWith('SCENE') ||
    upper.match(/^\d+\s*(INT|EXT)\./)
  );
}

function parseSceneHeading(heading: string) {
  const upper = heading.toUpperCase();
  let timeOfDay = 'DAY';
  let location = 'Unknown';
  
  // Extract time of day
  if (upper.includes('NIGHT')) timeOfDay = 'NIGHT';
  if (upper.includes('DAY')) timeOfDay = 'DAY';
  if (upper.includes('DAWN')) timeOfDay = 'DAWN';
  if (upper.includes('DUSK')) timeOfDay = 'DUSK';
  
  // Extract location (simplified)
  const parts = heading.split('-');
  if (parts.length > 1) {
    location = parts[1].trim().replace(/\s*(DAY|NIGHT|DAWN|DUSK)\s*/gi, '').trim();
  } else {
    // Try to extract location from INT./EXT. format
    const match = heading.match(/(?:INT|EXT)\.\s*([^-]+?)\s*-?\s*(?:DAY|NIGHT|DAWN|DUSK)?/i);
    if (match) {
      location = match[1].trim();
    }
  }
  
  return { timeOfDay, location };
}

function calculateConfidence(heading: string): string {
  const upper = heading.toUpperCase();
  let confidence = 'medium';
  
  if (upper.includes('INT.') || upper.includes('EXT.')) {
    confidence = 'high';
  } else if (upper.includes('SCENE')) {
    confidence = 'medium';
  } else {
    confidence = 'low';
  }
  
  return confidence;
}