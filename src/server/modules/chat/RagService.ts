import type { Db } from 'mongodb';
import { VectorSearchService } from '../rag/VectorSearchService';

export interface RetrievedDocumentChunk {
  id: string;
  documentId: string;
  title: string;
  content: string;
  score: number;
  source: string;
  section?: string;
}

export class RagService {
  constructor(private readonly db?: Db) {}

  async retrieveRelevantChunks(question: string): Promise<RetrievedDocumentChunk[]> {
    if (!question || !question.trim()) return [];

    if (this.db) {
      const vectorSearch = new VectorSearchService(this.db);
      const matches = await vectorSearch.search(question, 5);
      return matches.map((match) => ({
        id: match.id,
        documentId: match.documentId,
        title: match.title,
        content: match.content,
        score: match.score,
        source: match.source ?? 'rag-document',
        section: match.section
      }));
    }

    return [];
  }
}
