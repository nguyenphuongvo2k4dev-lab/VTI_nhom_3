import type { Db } from 'mongodb';
import { EmbeddingService } from './EmbeddingService';

export interface RagChunkMatch {
  id: string;
  documentId: string;
  content: string;
  score: number;
  title: string;
  section?: string;
  source?: string;
}

const cosineSimilarity = (a: number[], b: number[]): number => {
  if (!a.length || !b.length || a.length !== b.length) return 0;

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }

  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
};

export class VectorSearchService {
  constructor(
    private readonly db: Db,
    embeddingService?: EmbeddingService
  ) {
    this.embeddingService = embeddingService ?? new EmbeddingService(db);
  }

  private readonly embeddingService: EmbeddingService;

  async search(query: string, topK: number = 5): Promise<RagChunkMatch[]> {
    const activeDocuments = await this.db.collection('ragDocuments')
      .find({ status: 'ready' }, { projection: { _id: 0, id: 1 } })
      .toArray();
    const activeDocumentIds = activeDocuments
      .map((document) => String(document.id || ''))
      .filter(Boolean);

    if (!activeDocumentIds.length) return [];

    const collection = this.db.collection('ragChunks');
    const documents = await collection.find(
      { documentId: { $in: activeDocumentIds } },
      { projection: { _id: 0 } }
    ).toArray();
    if (!documents.length) return [];

    const queryVector = await this.embeddingService.createEmbedding(query, 'RETRIEVAL_QUERY');

    const scored = documents
      .map((chunk) => {
        const embedding = Array.isArray(chunk.embedding) ? chunk.embedding : [];
        const score = cosineSimilarity(queryVector, embedding);
        return {
          id: String(chunk.id || ''),
          documentId: String(chunk.documentId || ''),
          content: String(chunk.content || ''),
          title: String(chunk.title || 'Tài liệu KTX'),
          score,
          section: typeof chunk.section === 'string' ? chunk.section : undefined,
          source: typeof chunk.source === 'string' ? chunk.source : undefined
        };
      })
      .filter((chunk) => chunk.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    return scored;
  }
}
