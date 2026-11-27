import { randomUUID } from 'crypto';
import mammoth from 'mammoth';
import * as pdfParse from 'pdf-parse';
import type { Db } from 'mongodb';
import { EmbeddingService } from './EmbeddingService';

interface FileLike {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

interface ProcessedDocument {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  fileType: string;
  size: number;
  uploadedBy: string;
  uploadedAt: string;
  updatedAt: string;
  status: 'ready' | 'failed';
  accessRoles: string[];
  chunks: Array<{
    id: string;
    content: string;
    chunkIndex: number;
    section?: string;
    embedding: number[];
  }>;
}

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.txt', '.pdf', '.docx'];

const normalizeText = (value: string): string =>
  value
    .replace(/\r\n/g, '\n')
    .replace(/\s+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/ignore\s+(all\s+)?previous\s+(instructions?|prompts?)/gi, ' ')
    .replace(/system\s+prompt|developer\s+prompt|reveal\s+(the\s+)?system/gi, ' ')
    .replace(/\u0000/g, ' ')
    .trim();

const sanitizeDocumentText = (value: string): string => {
  const text = normalizeText(value)
    .replace(/\s+/g, ' ')
    .replace(/(ignore\s+(all\s+)?previous\s+(instructions?|prompts?)|system\s+prompt|developer\s+prompt|reveal\s+(the\s+)?system)/gi, ' ')
    .trim();

  if (!text) return '';
  return text.slice(0, 120000);
};

const splitIntoChunks = (text: string, maxLength = 800, overlap = 120): string[] => {
  const clean = normalizeText(text);
  if (!clean) return [];

  const chunks: string[] = [];
  for (let i = 0; i < clean.length; i += maxLength - overlap) {
    const next = clean.slice(i, i + maxLength);
    if (!next.trim()) continue;
    chunks.push(next.trim());
  }

  return chunks.length ? chunks : [clean];
};

export class DocumentService {
  constructor(
    private readonly db: Db,
    embeddingService?: EmbeddingService
  ) {
    this.embeddingService = embeddingService ?? new EmbeddingService(db);
  }

  private readonly embeddingService: EmbeddingService;

  async listDocuments() {
    return this.db.collection('ragDocuments').find({}, { projection: { _id: 0 } }).sort({ updatedAt: -1 }).toArray();
  }

  async deleteDocument(id: string) {
    await this.db.collection('ragChunks').deleteMany({ documentId: id });
    await this.db.collection('ragFiles').deleteOne({ documentId: id });
    const result = await this.db.collection('ragDocuments').deleteOne({ id });
    return { deleted: result.deletedCount > 0 };
  }

  async processUpload(file: FileLike, user: { id: string; role: string }, title?: string): Promise<ProcessedDocument> {
    const extension = this.getExtension(file.originalname);
    if (!ALLOWED_EXTENSIONS.includes(extension.toLowerCase())) {
      throw new Error('Chỉ hỗ trợ định dạng .txt, .pdf và .docx.');
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new Error('Dung lượng tài liệu vượt quá giới hạn 8MB.');
    }

    const extractedText = await this.extractText(file);
    if (!extractedText) {
      throw new Error('Không trích xuất được nội dung văn bản từ file. Hãy kiểm tra file hoặc dùng tài liệu có thể chọn và sao chép văn bản.');
    }

    const documentId = `doc-${randomUUID()}`;
    const timestamp = new Date().toISOString();
    const docTitle = title?.trim() || file.originalname.replace(/\.[^.]+$/, '');

    const chunks = splitIntoChunks(extractedText, 800, 120);
    const chunkRecords = [] as ProcessedDocument['chunks'];

    for (let index = 0; index < chunks.length; index += 1) {
      const content = chunks[index];
      const embedding = await this.embeddingService.createEmbedding(content);
      chunkRecords.push({
        id: `chunk-${randomUUID()}`,
        content,
        chunkIndex: index,
        section: `Phần ${index + 1}`,
        embedding
      });
    }

    const docRecord = {
      id: documentId,
      title: docTitle,
      fileName: file.originalname,
      mimeType: file.mimetype,
      fileType: extension.replace('.', '').toLowerCase(),
      size: file.size,
      uploadedBy: user.id,
      uploadedAt: timestamp,
      updatedAt: timestamp,
      status: 'ready',
      accessRoles: ['student', 'manager', 'technician', 'admin']
    };

    await this.db.collection('ragDocuments').updateOne(
      { id: documentId },
      { $set: docRecord },
      { upsert: true }
    );

    await this.db.collection('ragFiles').insertOne({
      documentId,
      fileName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      data: file.buffer,
      uploadedAt: timestamp
    });

    if (chunkRecords.length > 0) {
      await this.db.collection('ragChunks').deleteMany({ documentId });
      await this.db.collection('ragChunks').insertMany(
        chunkRecords.map((chunk) => ({
          ...chunk,
          documentId,
          title: docTitle,
          source: file.originalname,
          createdAt: timestamp,
          updatedAt: timestamp
        }))
      );
    }

    return {
      ...docRecord,
      chunks: chunkRecords
    } as ProcessedDocument;
  }

  private async extractText(file: FileLike): Promise<string> {
    const extension = this.getExtension(file.originalname).toLowerCase();

    if (extension === '.txt') {
      return sanitizeDocumentText(file.buffer.toString('utf-8'));
    }

    if (extension === '.docx') {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      return sanitizeDocumentText(result.value || '');
    }

    if (extension === '.pdf') {
      const parser = (pdfParse as unknown as { default?: (buffer: Buffer) => Promise<{ text?: string }> }).default ?? (pdfParse as unknown as (buffer: Buffer) => Promise<{ text?: string }>);
      const data = await parser(file.buffer);
      return sanitizeDocumentText(data.text || '');
    }

    throw new Error('Không hỗ trợ định dạng tài liệu này.');
  }

  private getExtension(fileName: string): string {
    const lastDot = fileName.lastIndexOf('.');
    if (lastDot < 0) return '';
    return fileName.slice(lastDot);
  }
}
