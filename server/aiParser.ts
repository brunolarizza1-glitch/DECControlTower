import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface SceneData {
  number: string;
  location: string;
  unit: string;
  shootDate?: string;
  pages?: string;
  notes?: string;
}

export async function parseSchedulePDF(fileBuffer: Buffer): Promise<SceneData[]> {
  try {
    // Extract text from PDF
    const pdf = await import('pdf-parse');
    const pdfData = await pdf.default(fileBuffer);
    const extractedText = pdfData.text;

    if (!extractedText.trim()) {
      throw new Error('No text could be extracted from the PDF');
    }

    // Truncate text if too long to avoid request size limits
    const maxTextLength = 8000; // Safe limit for API requests
    let textToProcess = extractedText;
    if (extractedText.length > maxTextLength) {
      textToProcess = extractedText.substring(0, maxTextLength) + "\n\n[Text truncated due to length]";
    }

    // Use AI to intelligently parse the schedule
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `You are an expert at parsing film production schedules. Extract scene information from the provided text and return a JSON object with a "scenes" array. Each scene should have:
- number: Scene number (e.g. "1", "2A", "15")
- location: Filming location 
- unit: Production unit (e.g. "Main", "2nd Unit", "A", "B") - default to "Main" if not specified
- shootDate: Shooting date in YYYY-MM-DD format if available
- pages: Page count (e.g. "2-1/8", "3/4") if available
- notes: Any additional notes or description

Look for common schedule patterns like:
- Scene numbers (Scene 1, Sc. 2A, etc.)
- Locations (INT. HOUSE, EXT. PARK, etc.)
- Dates (formatted as MM/DD/YY, MM-DD-YYYY, etc.)
- Units (Unit A, 2nd Unit, Main Unit, etc.)
- Page counts (1-2/8 pgs, 3/4 page, etc.)

Return format: {"scenes": [{"number": "1", "location": "INT. HOUSE", "unit": "Main", ...}]}
If no scenes found, return {"scenes": []}`
        },
        {
          role: "user",
          content: `Please parse this production schedule and extract scene information:\n\n${textToProcess}`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
      max_tokens: 2000,
    });

    const result = JSON.parse(response.choices[0].message.content || '{"scenes": []}');
    return result.scenes || [];

  } catch (error) {
    console.error('AI parsing error:', error);
    throw new Error('Failed to parse PDF with AI: ' + (error instanceof Error ? error.message : 'Unknown error'));
  }
}