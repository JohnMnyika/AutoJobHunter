import fs from 'fs/promises';
import path from 'path';
import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import { prisma } from '../config/db.js';
import { extractCvStructure, generateEmbedding } from './aiService.js';

const uploadDir = path.resolve('uploads');

export async function ensureUploadDir() {
  await fs.mkdir(uploadDir, { recursive: true });
}

export async function parseCvFile(file) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ext === '.pdf') {
    const data = await pdf(file.buffer);
    return data.text || '';
  }
  if (ext === '.docx') {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return result.value || '';
  }
  throw new Error('Unsupported file type. Upload PDF or DOCX.');
}

export async function saveCv(organizationId, userId, file, rawText) {
  await ensureUploadDir();
  const fileName = `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`;
  const filePath = path.join(uploadDir, fileName);

  await fs.writeFile(filePath, file.buffer);
  const extracted = await extractCvStructure(rawText);
  const embedding = await generateEmbedding(rawText.slice(0, 10000));

  return prisma.cv.create({
    data: {
      organizationId,
      userId,
      fileName: file.originalname,
      filePath,
      rawText,
      skills: extracted.skills,
      experienceSummary: extracted.experienceSummary,
      educationSummary: extracted.educationSummary,
      jobTitles: extracted.jobTitles,
      embedding
    }
  });
}
