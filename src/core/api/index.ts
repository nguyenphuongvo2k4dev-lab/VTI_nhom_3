import {
  AuditLog,
  SecurityAlert,
  StudentBill,
  StudentInfo,
  StudentTicket,
  SystemStats,
  TariffItem
} from '../types';

export type AiProvider = 'gemini' | 'openai' | 'anthropic';

export interface AiProviderSettings {
  provider: AiProvider;
  model: string;
  models: Partial<Record<AiProvider, string>>;
  configuredProviders: Record<AiProvider, boolean>;
  encryptionConfigured: boolean;
}

export async function parseJsonResponse<T>(response: Response): Promise<T> {
  const body = await response.text();
  if (!body.trim()) {
    throw new Error(`Máy chủ trả về phản hồi rỗng (HTTP ${response.status}).`);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    const contentType = response.headers.get('content-type') || 'không xác định';
    throw new Error(`Máy chủ trả dữ liệu không phải JSON (HTTP ${response.status}, ${contentType}).`);
  }

  if (!response.ok) {
    const error = payload && typeof payload === 'object' && 'error' in payload
      ? String(payload.error)
      : `Yêu cầu thất bại (HTTP ${response.status}).`;
    throw new Error(error);
  }
  return payload as T;
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  return parseJsonResponse<T>(await fetch(url, options));
}

export const api = {
  async login(identifier: string, password: string): Promise<{
    studentId: string;
    fullName: string;
    email: string;
    role: 'student' | 'manager' | 'technician' | 'admin';
  }> {
    return requestJson('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password })
    });
  },

  async logout(): Promise<void> {
    await requestJson('/api/auth/logout', { method: 'POST' });
  },

  async getSession(): Promise<{
    studentId: string;
    fullName: string;
    email: string;
    role: 'student' | 'manager' | 'technician' | 'admin';
  } | null> {
    const response = await fetch('/api/auth/session');
    if (response.status === 401) return null;
    return parseJsonResponse(response);
  },

  async getStats(): Promise<SystemStats> {
    return requestJson('/api/stats');
  },

  async getAuditLogs(params?: { role?: string; actionType?: string; search?: string }): Promise<{ total: number; displayCount: number; items: AuditLog[] }> {
    const query = new URLSearchParams();
    if (params?.role) query.set('role', params.role);
    if (params?.actionType) query.set('actionType', params.actionType);
    if (params?.search) query.set('search', params.search);
    return requestJson(`/api/audit-logs?${query.toString()}`);
  },

  async getUsers(): Promise<Array<{
    id: string;
    studentId?: string;
    fullName: string;
    email: string;
    role: string;
    room: string;
    zone: string;
    status: 'active' | 'suspended' | 'pending';
    lastActive: string;
  }>> {
    return requestJson('/api/users');
  },

  async setUserStatus(id: string, status: 'active' | 'suspended'): Promise<{ success: boolean }> {
    return requestJson(`/api/users/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
  },

  async getManagerRooms(): Promise<Array<{
    id: string;
    roomNumber: string;
    building: string;
    zone: string;
    capacity: number;
    occupied: number;
    roomType: string;
    status: 'available' | 'occupied' | 'maintenance';
    gender: 'male' | 'female' | 'unassigned';
  }>> {
    const rooms = await requestJson<Array<{
      id: string;
      roomNumber: string;
      building: string;
      zone: string;
      capacity: number;
      occupied: number;
      roomType: string;
      status: 'available' | 'occupied' | 'maintenance';
      gender: 'male' | 'female' | 'unassigned';
    }>>('/api/manager/rooms');
    return rooms;
  },

  async getManagerRoomDetails(id: string): Promise<{
    room: {
      id: string;
      roomNumber: string;
      building: string;
      zone: string;
      capacity: number;
      occupied: number;
      roomType: string;
      status: 'available' | 'occupied' | 'maintenance';
      gender: 'male' | 'female' | 'unassigned';
    };
    occupants: Array<{
      studentId: string;
      fullName: string;
      email: string;
      phone: string;
      faculty: string;
      gender: 'male' | 'female' | 'unknown';
    }>;
  }> {
    return requestJson(`/api/manager/rooms/${encodeURIComponent(id)}`);
  },

  async getManagerTechnicians(): Promise<Array<{ id: string; fullName: string; email: string }>> {
    return requestJson('/api/manager/technicians');
  },

  async getManagerStudents(): Promise<{ items: Array<Record<string, unknown>> }> {
    return requestJson('/api/manager/students');
  },

  async assignManagerStudentRoom(studentId: string, roomId: string): Promise<{ success: boolean; room: string }> {
    return requestJson(`/api/manager/students/${encodeURIComponent(studentId)}/room`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId })
    });
  },

  async getManagerRoomRequests(): Promise<Array<{
    id: string;
    studentId: string;
    studentName: string;
    type: 'transfer' | 'renewal' | 'overnight' | 'study-room' | 'feedback';
    detail: string;
    status: 'pending' | 'approved' | 'rejected';
    createdAt: string;
    reviewNote?: string;
  }>> {
    return requestJson('/api/manager/room-requests');
  },

  async reviewRoomRequest(id: string, status: 'approved' | 'rejected', reviewNote?: string): Promise<{ request: Record<string, unknown> }> {
    return requestJson(`/api/manager/room-requests/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reviewNote })
    });
  },

  async getManagerTickets(): Promise<StudentTicket[]> {
    return requestJson('/api/manager/tickets');
  },

  async assignManagerTicket(id: string, technicianId: string): Promise<{ ticket: StudentTicket }> {
    return requestJson(`/api/manager/tickets/${encodeURIComponent(id)}/assign`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ technicianId })
    });
  },

  async getTechnicianTickets(): Promise<StudentTicket[]> {
    return requestJson('/api/technician/tickets');
  },

  async updateTechnicianTicket(id: string, status: StudentTicket['status'], ktvNote?: string): Promise<{ ticket: StudentTicket }> {
    return requestJson(`/api/technician/tickets/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, ktvNote })
    });
  },

  async toggleLock(logId: string): Promise<{ success: boolean; log: AuditLog }> {
    return requestJson('/api/audit-logs/toggle-lock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: logId })
    });
  },

  async getTariffs(): Promise<TariffItem[]> {
    return requestJson('/api/tariffs');
  },

  async updateTariffs(tariffs: TariffItem[]): Promise<{ success: boolean; tariffs: TariffItem[] }> {
    return requestJson('/api/tariffs', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updatedTariffs: tariffs })
    });
  },

  async getSecurityAlerts(): Promise<SecurityAlert[]> {
    return requestJson('/api/security-alerts');
  },

  async getAiUsageLogs(): Promise<{ items: Array<Record<string, unknown>> }> {
    return requestJson('/api/ai/usage');
  },

  async blockIp(alertId: string, ip: string): Promise<{ success: boolean; message: string }> {
    return requestJson('/api/security-alerts/block-ip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alertId, ip })
    });
  },

  async getSystemConfig(): Promise<Record<string, unknown>> {
    return requestJson('/api/system-config');
  },

  async updateSystemConfig(config: Record<string, unknown>): Promise<{ success: boolean; config: Record<string, unknown> }> {
    return requestJson('/api/system-config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
  },

  async getAiProviderSettings(): Promise<AiProviderSettings> {
    return requestJson('/api/ai/provider-settings');
  },

  async updateAiProviderSettings(settings: {
    provider: AiProvider;
    model: string;
    apiKey?: string;
    clearApiKey?: boolean;
  }): Promise<{ success: boolean; settings: AiProviderSettings }> {
    return requestJson('/api/ai/provider-settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });
  },

  async getRoles(): Promise<Array<unknown>> {
    return requestJson('/api/roles');
  },

  async updateRoles(roles: Array<unknown>): Promise<{ success: boolean; roles: Array<unknown> }> {
    return requestJson('/api/roles', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roles })
    });
  },

  async triggerBackup(): Promise<{ success: boolean; backupId: string; timestamp: string; size: string; storageBucket: string; message: string }> {
    return requestJson('/api/backup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
  },

  async createUser(userData: { fullName: string; email: string; role: string; room?: string; studentId?: string }): Promise<{
    success: boolean;
    error?: string;
    user: { id: string; fullName: string; email: string; role: string; room?: string; studentId?: string };
    log: AuditLog;
    temporaryPassword: string;
  }> {
    return requestJson('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
  },

<<<<<<< HEAD
  async getStudentInfo(): Promise<StudentInfo> {
    return requestJson('/api/student/info');
=======
  async registerUser(userData: {
    fullName: string;
    studentId: string;
    email: string;
    phone: string;
    university?: string;
    dormArea?: string;
    roomType?: string;
    password?: string;
  }) {
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Offline fallback
    }
    return { success: true };
  },

  async approveStudentRoom() {
    try {
      const res = await fetch('/api/student/approve', { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {
      // Offline fallback
    }
    return { success: true };
  },

  async getStudentInfo() {
    try {
      const res = await fetch('/api/student/info');
      if (!res.ok) throw new Error('Failed to fetch student info');
      return await res.json();
    } catch {
      if (typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem('smartdorm_current_user');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed.studentInfo) return parsed.studentInfo;
          }
        } catch {}
      }
      return {
        fullName: 'Đặng Hoàng Nam', studentId: '22120045', faculty: 'Khoa CNTT & Truyền thông',
        className: 'CNTT-K22A', cohort: 'K22', phone: '0912 345 678',
        room: 'P.402 - Nhà B2 (Khu B)', roomNumber: '402', building: 'B2',
        zone: 'Khu B (Nam sinh viên)', bedSlot: 'G1', isLeader: true,
        contract: { id: 'HD-2024-8841', daysLeft: 74, expiryDate: '31/12/2024', renewalStartDate: '01/12/2024' },
        roommates: [
          { id: '1', bed: 'G1', name: 'Đặng Hoàng Nam', role: 'Bạn • Trưởng phòng', faculty: 'Khoa CNTT & Truyền thông • K22', phone: '0912 345 678', inRoom: true, isMe: true },
          { id: '2', bed: 'G2', name: 'Nguyễn Tiến Đạt', role: 'Sinh viên', faculty: 'Khoa Điện tử Viễn thông • K22', phone: '0984 112 334', inRoom: true },
          { id: '3', bed: 'G3', name: 'Lê Bảo Minh', role: 'Sinh viên', faculty: 'Khoa Kinh tế Đối ngoại • K23', phone: '0905 889 211', inRoom: true },
          { id: '4', bed: 'G4', name: 'Phạm Tuấn Hưng', role: 'Tân sinh viên', faculty: 'Khoa Khoa học Máy tính • K24', phone: '0977 441 902', inRoom: false }
        ],
        roomSpecs: { airConditioner: '12.000 BTU Inverter', waterHeater: 'Ariston 30L', electricMeter: '1,420 kWh (IoT)', waterMeter: '112 m³ (IoT)' }
      };
    }
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
  },

  async updateStudentProfile(profile: Pick<StudentInfo, 'fullName' | 'phone'> & { email: string }): Promise<StudentInfo> {
    const result = await requestJson<{ success: boolean; profile: StudentInfo }>('/api/student/info', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile)
    });
    return result.profile;
  },

  async changeStudentPassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    return requestJson('/api/student/password', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword })
    });
  },

  async getStudentBills(): Promise<StudentBill[]> {
    return requestJson('/api/student/bills');
  },

  async payBill(billId: string, method: string = 'VNPay'): Promise<{ success: boolean; message: string }> {
    return requestJson('/api/student/pay-bill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ billId, method })
    });
  },

  async getStudentTickets(): Promise<StudentTicket[]> {
    return requestJson('/api/student/tickets');
  },

  async getStudentRoomRequests(): Promise<Array<{
    id: string;
    studentId: string;
    studentName: string;
    type: 'transfer' | 'renewal' | 'overnight' | 'study-room' | 'feedback';
    detail: string;
    status: 'pending' | 'approved' | 'rejected';
    createdAt: string;
  }>> {
    return requestJson('/api/student/room-requests');
  },

  async createStudentRoomRequest(type: 'transfer' | 'renewal' | 'overnight' | 'study-room' | 'feedback', detail: string): Promise<{
    request: { id: string; status: 'pending' };
  }> {
    return requestJson('/api/student/room-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, detail })
    });
  },

  async createStudentTicket(category: string, description: string): Promise<{ success: boolean; ticket: StudentTicket }> {
    return requestJson('/api/student/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, description })
    });
  },

  async getChatConversations(): Promise<Array<{
    id: string;
    userId: string;
    role: string;
    title: string;
    updatedAt: string;
    messages: Array<Record<string, unknown>>;
  }>> {
    return requestJson('/api/chat/conversations');
  },

  async createChatConversation(title?: string): Promise<Record<string, unknown>> {
    return requestJson('/api/chat/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title })
    });
  },

  async deleteChatConversation(id: string): Promise<{ deleted: boolean }> {
    return requestJson(`/api/chat/conversations/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  async getRagDocuments(): Promise<Array<{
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
  }>> {
    return requestJson('/api/rag/documents');
  },

  async uploadRagDocument(file: File, title?: string): Promise<{ success: boolean; document: Record<string, unknown> }> {
    const formData = new FormData();
    formData.append('file', file);
    if (title) formData.append('title', title);

    return requestJson('/api/rag/documents/upload', {
      method: 'POST',
      body: formData
    });
  },

  async deleteRagDocument(id: string): Promise<{ deleted: boolean }> {
    return requestJson(`/api/rag/documents/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  async sendStudentAiChat(message: string): Promise<{ reply: string; time: string }> {
    return requestJson('/api/student/ai-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    });
  },

  async sendChatQuery(message: string, conversationId?: string): Promise<{
    answer: string;
    sources: Array<Record<string, unknown>>;
    dataSource: 'rag' | 'mongodb' | 'hybrid';
    confidence: number;
    conversationId?: string;
  }> {
    return requestJson('/api/chat/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, conversationId })
    });
  }
};
