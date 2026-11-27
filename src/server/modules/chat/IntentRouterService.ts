export type QuerySource = 'rag' | 'mongodb' | 'hybrid' | 'unsupported';

export interface IntendedQuery {
  source: QuerySource;
  intent: string;
  confidence: number;
}

const normalizeText = (value: string): string =>
  value
    .toLocaleLowerCase('vi-VN')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const ragKeywords = [
  'nội quy', 'quy định', 'quy trình', 'huong dan', 'dang ky', 'gia han', 'chuyen phong',
  'thu tuc', 'ho so', 'thanh toan', 'bao hong', 'sua chua', 'may gio', 'gio dong cua',
  'noi quy ktx', 'quy che', 'cong', 'dieu kien', 'luu tru', 'phat', 'tro'
].map(normalizeText);

const mongoKeywords = [
  'hoa don', 'tien', 'thang', 'no', 'thanh toan', 'phong cua toi', 'phong', 'bill', 'bills',
  'hoan thanh', 'trang thai', 'yeu cau', 'hop dong', 'sua chua', 'phieu', 'phan cong',
  'lich su', 'dang o phong', 'cua toi', 'ca nhan', 'duoc duyet', 'da xong'
].map(normalizeText);

export class IntentRouterService {
  route(message: string): IntendedQuery {
    const normalized = normalizeText(message);

    const asksRoomAvailability = (
      normalized.includes('phong') && (
        normalized.includes('phong trong') ||
        normalized.includes('phong con trong') ||
        normalized.includes('con phong') ||
        normalized.includes('con bao nhieu phong') ||
        normalized.includes('con may phong') ||
        normalized.includes('bao nhieu phong con') ||
        normalized.includes('phong con cho')
      )
    ) || normalized.includes('cho trong') ||
      normalized.includes('con bao nhieu cho') ||
      normalized.includes('con may cho');
    if (asksRoomAvailability) {
      return { source: 'mongodb', intent: 'room_availability', confidence: 1 };
    }

    const ragHits = ragKeywords.filter((keyword) => normalized.includes(keyword)).length;
    const mongoHits = mongoKeywords.filter((keyword) => normalized.includes(keyword)).length;

    if (ragHits > 0 && mongoHits > 0) {
      return { source: 'hybrid', intent: 'mixed_query', confidence: 0.82 };
    }

    if (ragHits > 0) {
      if (normalized.includes('hoa don') || normalized.includes('tien') || normalized.includes('thang')) {
        return { source: 'mongodb', intent: 'billing', confidence: 0.81 };
      }
      return { source: 'rag', intent: 'policy_or_process', confidence: 0.88 };
    }

    if (mongoHits > 0) {
      if (normalized.includes('yeu cau') || normalized.includes('da xong') || normalized.includes('trang thai')) {
        return { source: 'mongodb', intent: 'request_status', confidence: 0.87 };
      }
      if (normalized.includes('hoa don') || normalized.includes('tien') || normalized.includes('thang')) {
        return { source: 'mongodb', intent: 'billing', confidence: 0.89 };
      }
      return { source: 'mongodb', intent: 'student_or_room_context', confidence: 0.8 };
    }

    if (normalized.includes('noi quy') || normalized.includes('gia han') || normalized.includes('chuyen phong')) {
      return { source: 'rag', intent: 'policy_or_process', confidence: 0.76 };
    }

    if (normalized.includes('phong') || normalized.includes('hoa don') || normalized.includes('sua chua')) {
      return { source: 'mongodb', intent: 'student_or_room_context', confidence: 0.73 };
    }

    return { source: 'unsupported', intent: 'general_help', confidence: 0.5 };
  }
}
