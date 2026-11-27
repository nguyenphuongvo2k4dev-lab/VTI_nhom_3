import type { Request, Response } from 'express';
import { ChatService } from './ChatService';
import { IntentRouterService } from './IntentRouterService';
import { RagService } from './RagService';
import { MongoBusinessService } from './MongoBusinessService';
import { ChatGenerationService } from './ChatGenerationService';

export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  async ask(req: Request, res: Response) {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Vui lòng nhập câu hỏi.' });
      return;
    }

    const identity = (req as Request & { user?: { id: string; role: string } }).user;
    if (!identity) {
      res.status(401).json({ error: 'Vui lòng đăng nhập để sử dụng chatbot.' });
      return;
    }

    const result = await this.chatService.ask(
      {
        id: identity.id,
        role: (identity.role as 'student' | 'manager' | 'technician' | 'admin') || 'student'
      },
      message
    );

    res.json({
      answer: result.answer,
      sources: result.sources,
      dataSource: result.dataSource,
      confidence: result.confidence
    });

    return result;
  }
}

export const createChatController = (db: any) => {
  const controller = new ChatController(
    new ChatService(
      new IntentRouterService(),
      new RagService(db),
      new MongoBusinessService(db),
      new ChatGenerationService(db)
    )
  );

  return controller;
};
