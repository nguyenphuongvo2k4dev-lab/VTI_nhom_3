import { MongoBusinessService } from './MongoBusinessService';
import { RagService } from './RagService';
import { IntentRouterService } from './IntentRouterService';
import { ChatGenerationService } from './ChatGenerationService';

export interface ChatAnswer {
  answer: string;
  sources: Array<Record<string, unknown>>;
  dataSource: 'rag' | 'mongodb' | 'hybrid';
  confidence: number;
}

export class ChatService {
  constructor(
    private readonly intentRouter: IntentRouterService,
    private readonly ragService: RagService,
    private readonly businessService: MongoBusinessService,
    private readonly generationService: ChatGenerationService
  ) {}

  async ask(user: { id: string; role: 'student' | 'manager' | 'technician' | 'admin' }, question: string): Promise<ChatAnswer> {
    const routed = this.intentRouter.route(question);
    const baseQuestion = (question || '').trim();

    if (!baseQuestion) {
      return {
        answer: 'Bạn vui lòng nhập câu hỏi để tôi hỗ trợ.',
        sources: [],
        dataSource: 'rag',
        confidence: 0.5
      };
    }

    if (routed.intent === 'room_availability') {
      const availability = await this.businessService.getRoomAvailability();
      const answer = availability.totalRooms === 0
        ? 'Hiện chưa có dữ liệu phòng để tra cứu. Vui lòng liên hệ Ban quản lý ký túc xá.'
        : `Theo dữ liệu KTX hiện tại, còn ${availability.availableRooms} phòng có chỗ trống, tương đương ${availability.availableBeds} chỗ ở còn trống. Số liệu được tra cứu trực tiếp từ hệ thống phòng.`;
      return {
        answer,
        sources: [{
          type: 'mongodb',
          scope: 'room_availability',
          data: availability
        }],
        dataSource: 'mongodb',
        confidence: routed.confidence
      };
    }

    if (routed.source === 'rag' || routed.source === 'hybrid' || routed.source === 'unsupported') {
      const ragDocs = await this.ragService.retrieveRelevantChunks(baseQuestion);

      if (routed.source === 'rag' || routed.source === 'unsupported') {
        const answer = ragDocs.length > 0
          ? await this.generateWithFallback(
            {
              question: baseQuestion,
              documents: ragDocs.map((doc) => ({
                title: doc.title,
                section: doc.section,
                source: doc.source,
                content: doc.content
              }))
            },
            this.buildRagAnswer(baseQuestion, ragDocs)
          )
          : this.buildRagAnswer(baseQuestion, ragDocs);
        return {
          answer,
          sources: ragDocs.map((doc) => ({
            title: doc.title,
            section: doc.section,
            source: doc.source,
            score: doc.score
          })),
          dataSource: 'rag',
          confidence: routed.confidence
        };
      }

      const businessContext = await this.businessService.getContextForQuestion(user, baseQuestion);
      const answer = ragDocs.length > 0
        ? await this.generateWithFallback(
          {
            question: baseQuestion,
            documents: ragDocs.map((doc) => ({
              title: doc.title,
              section: doc.section,
              source: doc.source,
              content: doc.content
            })),
            businessData: this.getBusinessDataForGeneration(user.role, businessContext)
          },
          this.buildHybridAnswer(baseQuestion, ragDocs, businessContext)
        )
        : this.buildHybridAnswer(baseQuestion, ragDocs, businessContext);
      return {
        answer,
        sources: [
          ...ragDocs.map((doc) => ({
            title: doc.title,
            section: doc.section,
            source: doc.source,
            score: doc.score,
            type: 'rag'
          })),
          {
            type: 'mongodb',
            scope: 'user_context',
            data: businessContext,
            ...this.getBusinessSourceLink(baseQuestion)
          }
        ],
        dataSource: 'hybrid',
        confidence: routed.confidence
      };
    }

    const businessContext = await this.businessService.getContextForQuestion(user, baseQuestion);
    const answer = this.buildMongoAnswer(baseQuestion, businessContext);

    return {
      answer,
      sources: [{
        type: 'mongodb',
        scope: 'user_context',
        data: businessContext,
        ...this.getBusinessSourceLink(baseQuestion)
      }],
      dataSource: 'mongodb',
      confidence: routed.confidence
    };
  }

  private getBusinessSourceLink(question: string): { href?: string; linkLabel?: string } {
    const normalized = question.toLocaleLowerCase('vi-VN');
    const billingKeywords = ['hóa đơn', 'hoa don', 'tiền', 'tien', 'điện', 'dien', 'nước', 'nuoc', 'thanh toán', 'thanh toan', 'bill'];

    if (billingKeywords.some((keyword) => normalized.includes(keyword))) {
      return {
        href: '/student/bills',
        linkLabel: 'Mở Hóa đơn & Thanh toán'
      };
    }

    return {};
  }

  private async generateWithFallback(
    context: Parameters<ChatGenerationService['generateAnswer']>[0],
    fallbackAnswer: string
  ): Promise<string> {
    try {
      const answer = await this.generationService.generateAnswer(context);
      if (answer) return answer;
      return `Chưa cấu hình API key hợp lệ cho nhà cung cấp LLM đang chọn, đây là câu trả lời dự phòng dựa trên dữ liệu truy xuất. ${fallbackAnswer}`;
    } catch (error) {
      console.warn('Chat answer generation failed; using the deterministic fallback answer:', error);
      return `Nhà cung cấp LLM hiện chưa khả dụng, đây là câu trả lời dự phòng dựa trên dữ liệu truy xuất. ${fallbackAnswer}`;
    }
  }

  private getBusinessDataForGeneration(
    role: 'student' | 'manager' | 'technician' | 'admin',
    context: Record<string, unknown>
  ): Record<string, unknown> {
    if (role === 'student') {
      const profile = context.profile as Record<string, unknown> | null;
      const bill = context.latestBill as Record<string, unknown> | null;
      const request = context.latestRequest as Record<string, unknown> | null;
      return {
        profile: profile ? {
          roomNumber: profile.roomNumber,
          building: profile.building
        } : null,
        latestBill: bill ? {
          month: bill.month,
          amount: bill.amount,
          dueDate: bill.dueDate,
          statusText: bill.statusText
        } : null,
        latestRequest: request ? {
          type: request.type,
          status: request.status,
          createdAt: request.createdAt
        } : null
      };
    }

    const summary = context.roleSummary as Record<string, unknown> | undefined;
    if (!summary) return {};

    if (role === 'manager') {
      return {
        pendingRequests: summary.pendingRequests,
        roomCount: summary.roomCount,
        activeTickets: summary.activeTickets
      };
    }

    if (role === 'technician') {
      return {
        assignedCount: summary.assignedCount,
        openCount: summary.openCount
      };
    }

    return {
      studentCount: summary.studentCount,
      pendingRequests: summary.pendingRequests,
      activeTickets: summary.activeTickets
    };
  }

  private buildRagAnswer(question: string, docs: Array<{ title: string; content: string; section?: string }>): string {
    const doc = docs[0];
    if (!doc) {
      return 'Tôi chưa tìm thấy thông tin phù hợp trong tài liệu KTX đã tải lên. Bạn có thể thử hỏi cụ thể hơn hoặc liên hệ Ban quản lý để được hỗ trợ.';
    }

    const lowerQuestion = question.toLowerCase();
    if (lowerQuestion.includes('giờ') || lowerQuestion.includes('mấy giờ') || lowerQuestion.includes('đóng cửa')) {
      return `Theo ${doc.title}: ${doc.content}`;
    }

    if (lowerQuestion.includes('gia hạn') || lowerQuestion.includes('chuyển phòng')) {
      return `Theo quy trình ${doc.title}: ${doc.content}`;
    }

    return `Từ tài liệu ${doc.title}: ${doc.content}`;
  }

  private buildMongoAnswer(question: string, businessContext: Record<string, unknown>): string {
    const lower = question.toLowerCase();
    const user = businessContext.user as { role?: string } | undefined;
    const profile = businessContext.profile as Record<string, unknown> | null;
    const latestBill = businessContext.latestBill as Record<string, unknown> | null;
    const latestRequest = businessContext.latestRequest as Record<string, unknown> | null;
    const roleSummary = businessContext.roleSummary as Record<string, unknown> | undefined;

    if (user?.role === 'manager') {
      const pendingRequests = Number(roleSummary?.pendingRequests ?? 0);
      const roomCount = Number(roleSummary?.roomCount ?? 0);
      const activeTickets = Number(roleSummary?.activeTickets ?? 0);
      return `Theo dữ liệu quản lý hiện tại: ${pendingRequests} yêu cầu đang chờ xử lý, ${roomCount} phòng đang được quản lý và ${activeTickets} phiếu sửa chữa chưa hoàn tất. Tôi có thể hỗ trợ bạn tra cứu yêu cầu chuyển phòng, tình trạng phòng và tiến độ xử lý sự cố.`;
    }

    if (user?.role === 'technician') {
      const assignedCount = Number(roleSummary?.assignedCount ?? 0);
      const openCount = Number(roleSummary?.openCount ?? 0);
      return `Bạn đang phụ trách ${assignedCount} phiếu sửa chữa, trong đó ${openCount} phiếu vẫn đang xử lý. Tôi có thể hỗ trợ bạn tra cứu tiến độ, ưu tiên và thông tin chi tiết từng phiếu được giao.`;
    }

    if (user?.role === 'admin') {
      const studentCount = Number(roleSummary?.studentCount ?? 0);
      const pendingRequests = Number(roleSummary?.pendingRequests ?? 0);
      const activeTickets = Number(roleSummary?.activeTickets ?? 0);
      return `Tổng quan hệ thống hiện tại: ${studentCount} sinh viên, ${pendingRequests} yêu cầu đang chờ xử lý, ${activeTickets} phiếu sự cố đang hoạt động. Đây là dữ liệu hệ thống để ban quản trị theo dõi và quyết định tác vụ.`;
    }

    if (lower.includes('hóa đơn') || lower.includes('tiền') || lower.includes('tháng')) {
      if (!latestBill) return 'Hiện chưa có hóa đơn nào được ghi nhận cho tài khoản của bạn.';
      const amount = Number(latestBill.amount ?? 0);
      const dueDate = String(latestBill.dueDate ?? 'chưa xác định');
      const statusText = String(latestBill.statusText ?? 'chưa xác định');
      return `Hóa đơn gần nhất của bạn là ${amount.toLocaleString('vi-VN')} đ, hạn nộp ${dueDate}. Trạng thái: ${statusText}.`;
    }

    if (lower.includes('phòng') || lower.includes('ở đâu')) {
      if (!profile) return 'Hiện chưa có thông tin phòng được ghi nhận cho tài khoản của bạn.';
      const room = String(profile.room ?? 'chưa xác định');
      const roomNumber = String(profile.roomNumber ?? '');
      return `Thông tin phòng của bạn là ${room}${roomNumber ? ` (Phòng ${roomNumber})` : ''}.`;
    }

    if (lower.includes('yêu cầu') || lower.includes('trạng thái')) {
      if (!latestRequest) return 'Bạn chưa gửi yêu cầu chuyển phòng hoặc gia hạn nào.';
      return `Yêu cầu gần nhất của bạn đang ở trạng thái: ${String(latestRequest.status ?? 'chưa xác định')}.`;
    }

    const studentName = profile?.fullName ? String(profile.fullName) : 'bạn';
    return `Dựa trên dữ liệu của ${studentName}, tôi có thể hỗ trợ bạn tra cứu hóa đơn, phòng ở, yêu cầu và phiếu sửa chữa của bạn.`;
  }

  private buildHybridAnswer(
    question: string,
    docs: Array<{ title: string; content: string; section?: string }>,
    businessContext: Record<string, unknown>
  ): string {
    const doc = docs[0];
    const profile = businessContext.profile as Record<string, unknown> | null;
    const studentName = profile?.fullName ? String(profile.fullName) : 'bạn';

    if (question.toLowerCase().includes('gia hạn') || question.toLowerCase().includes('chuyển phòng')) {
      const latestRequest = businessContext.latestRequest as Record<string, unknown> | null;
      const requestStatus = latestRequest ? String(latestRequest.status ?? 'chưa xác định') : 'chưa có yêu cầu';
      return `Theo quy trình ${doc?.title ?? 'quy trình KTX'}: ${doc?.content ?? 'Mời bạn xem quy trình liên quan.'} Ngoài ra, yêu cầu gần nhất của ${studentName} đang ở trạng thái: ${requestStatus}.`;
    }

    return `Theo tài liệu ${doc?.title ?? 'quy định KTX'}: ${doc?.content ?? 'Mời bạn xem nội dung chi tiết.'} Dựa trên dữ liệu cá nhân, tôi cũng có thể hỗ trợ thêm theo hồ sơ của bạn.`;
  }
}
