import multer from "multer";
import path from "path";
import fs from "fs/promises";

// Simple, clean PDF-only upload configuration
export const pdfUpload = multer({
  storage: multer.memoryStorage(), // Store in memory for direct processing
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  }
});