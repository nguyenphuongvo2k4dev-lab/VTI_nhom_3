import { create } from 'zustand';
import {
  AuditLog,
  SecurityAlert,
  SystemStats,
  TariffItem,
  StudentInfo,
  StudentBill,
  StudentTicket
} from '../core/types';
import { api } from '../core/api';
import {
  DEMO_STUDENT,
  createPendingStudentInfo,
  createApprovedStudentInfo,
  createInitialStudentBill
} from './studentDefaults';

export type UserRole = 'student' | 'manager' | 'technician' | 'admin';

export interface RegisteredUser {
  fullName: string;
  studentId: string;
  email: string;
  phone: string;
  university?: string;
  dormArea?: string;
  roomType?: string;
  password?: string;
  createdAt?: string;
}

interface StoreState {
  // Auth & Session
  isAuthReady: boolean;
  isAuthenticated: boolean;
  currentRole: UserRole;
  currentStudentId: string | null;
  userName: string;
  userEmail: string;
  lang: 'VIE' | 'ENG';

  // Global Modals
  commandPaletteOpen: boolean;
  notificationDrawerOpen: boolean;
  toastMessage: string | null;

  // Student Modals & Floating
  aiChatOpen: boolean;
  reportFaultOpen: boolean;
  paymentOpen: boolean;
  rulesOpen: boolean;
  meterOpen: boolean;
  leaveOpen: boolean;

  // Admin Modals
  addUserOpen: boolean;
  backupOpen: boolean;
  tariffModalOpen: boolean;
  quickConfigOpen: boolean;
  ticketModalOpen: boolean;
  selectedAuditLog: AuditLog | null;
  selectedBillId: string | null;

  // Mobile navigation drawer
  mobileMenuOpen: boolean;

  // Data
  stats: SystemStats;
  auditLogs: AuditLog[];
  tariffs: TariffItem[];
  securityAlerts: SecurityAlert[];
  studentInfo: StudentInfo;
  studentBills: StudentBill[];
  studentTickets: StudentTicket[];
  studentRoomRequests: Awaited<ReturnType<typeof api.getStudentRoomRequests>>;
  managedRooms: Awaited<ReturnType<typeof api.getManagerRooms>>;
  technicians: Awaited<ReturnType<typeof api.getManagerTechnicians>>;
  managedStudents: Array<Record<string, unknown>>;
  roomRequests: Awaited<ReturnType<typeof api.getManagerRoomRequests>>;
  managedTickets: StudentTicket[];
  technicianTickets: StudentTicket[];

  // Actions
<<<<<<< HEAD
  login: (role: UserRole, account?: { studentId: string; fullName: string; email: string }) => void;
  restoreSession: () => Promise<void>;
=======
  login: (role: UserRole, identifier?: string, password?: string) => boolean;
  registerStudent: (data: RegisteredUser) => boolean;
  setStudentInfo: (info: Partial<StudentInfo>) => void;
  approveStudentRoom: () => void;
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
  logout: () => void;
  setLang: (lang: 'VIE' | 'ENG') => void;
  showToast: (msg: string) => void;
  hideToast: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setNotificationDrawerOpen: (open: boolean) => void;
  setAiChatOpen: (open: boolean) => void;
  setReportFaultOpen: (open: boolean) => void;
  setPaymentOpen: (open: boolean) => void;
  setRulesOpen: (open: boolean) => void;
  setMeterOpen: (open: boolean) => void;
  setLeaveOpen: (open: boolean) => void;
  setAddUserOpen: (open: boolean) => void;
  setBackupOpen: (open: boolean) => void;
  setTariffModalOpen: (open: boolean) => void;
  setQuickConfigOpen: (open: boolean) => void;
  setTicketModalOpen: (open: boolean) => void;
  setSelectedAuditLog: (log: AuditLog | null) => void;
  setSelectedBillId: (id: string | null) => void;
  setTariffs: (tariffs: TariffItem[]) => void;

  // Async data actions
  loadAllData: () => Promise<void>;
  toggleLock: (logId: string) => Promise<void>;
  blockIp: (alertId: string, ip: string) => Promise<void>;
  payStudentBill: (billId: string, method?: string) => Promise<void>;
  updateStudentProfile: (profile: Pick<StudentInfo, 'fullName' | 'phone'> & { email: string }) => Promise<void>;
  createStudentTicket: (category: string, description: string) => Promise<void>;
  createStudentRoomRequest: (type: 'transfer' | 'renewal' | 'overnight' | 'study-room' | 'feedback', detail: string) => Promise<void>;
}

const getInitialSession = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('smartdorm_current_user');
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return null;
};

const initialSession = getInitialSession();

const createStudentInfoForUser = (user: RegisteredUser, baseInfo: StudentInfo): StudentInfo => {
  const isApproved = typeof window !== 'undefined' && localStorage.getItem(`smartdorm_user_approved_${user.studentId}`) === 'true';
  const pending = createPendingStudentInfo(user, baseInfo);
  return isApproved ? createApprovedStudentInfo(pending) : pending;
};

export const useStore = create<StoreState>((set, get) => ({
  // Defaults
  isAuthReady: false,
  isAuthenticated: false,
  currentRole: 'student',
<<<<<<< HEAD
  currentStudentId: null,
  userName: '',
  userEmail: '',
=======
  userName: initialSession?.userName || 'Đặng Hoàng Nam',
  userEmail: initialSession?.userEmail || 'nam.dh@student.vnu.edu.vn',
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
  lang: 'VIE',

  commandPaletteOpen: false,
  notificationDrawerOpen: false,
  toastMessage: null,

  aiChatOpen: false,
  reportFaultOpen: false,
  paymentOpen: false,
  rulesOpen: false,
  meterOpen: false,
  leaveOpen: false,

  addUserOpen: false,
  backupOpen: false,
  tariffModalOpen: false,
  quickConfigOpen: false,
  ticketModalOpen: false,
  selectedAuditLog: null,
  selectedBillId: null,

  mobileMenuOpen: false,

  stats: {
    accounts: { total: 0, newThisWeek: 0, students: 0, studentsPercent: '0%', staff: 0, technicians: 0, admins: 0 },
    occupancy: { occupied: 0, totalSlots: 0, rate: '0%', totalRooms: 0, zones: 'Chưa có dữ liệu', availableRooms: 0 },
    infrastructure: { uptime: 'Chưa có dữ liệu', uptimeDays: 0, cluster: 'Chưa có dữ liệu', cpuLoad: 0, ramUsed: 'Chưa có dữ liệu', ramPercent: 0, dbQueries: 'Chưa có dữ liệu', apiLatency: 'Chưa có dữ liệu' },
    iot: {
      electricityMeters: { total: 0, online: 0, percent: '0%', disconnectedArea: 'Chưa có dữ liệu' },
      waterMeters: { total: 0, online: 0, percent: '0%', warning: 'Chưa có dữ liệu' },
      rfidGates: { total: 0, online: 0, percent: '0%', delay: 'Chưa có dữ liệu' }
    },
    cronJobs: []
  },
  auditLogs: [],
  tariffs: [],
  securityAlerts: [],

<<<<<<< HEAD
  studentInfo: {
    fullName: '',
    studentId: '',
    faculty: '',
    className: '',
    cohort: '',
    phone: '',
    room: 'Chưa có dữ liệu',
    roomNumber: '-',
    building: '-',
    zone: 'Chưa có dữ liệu',
    bedSlot: '-',
    isLeader: false,
    contract: {
      id: 'Chưa có dữ liệu',
      daysLeft: 0,
      expiryDate: '',
      renewalStartDate: ''
    },
    roommates: [],
    roomSpecs: {
      airConditioner: 'Chưa có dữ liệu',
      waterHeater: 'Chưa có dữ liệu',
      electricMeter: 'Chưa có dữ liệu',
      waterMeter: 'Chưa có dữ liệu'
    }
  },
=======
  studentInfo: initialSession?.studentInfo || DEMO_STUDENT,
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
  studentBills: [],
  studentTickets: [],
  studentRoomRequests: [],
  managedRooms: [],
  technicians: [],
  managedStudents: [],
  roomRequests: [],
  managedTickets: [],
  technicianTickets: [],

<<<<<<< HEAD
  login: (role, account) => {
=======
  login: (role, identifier, password) => {
    if (typeof window !== 'undefined' && identifier) {
      const savedUsersStr = localStorage.getItem('smartdorm_users');
      if (savedUsersStr) {
        try {
          const users: RegisteredUser[] = JSON.parse(savedUsersStr);
          const found = users.find(u => 
            (u.studentId && u.studentId.toLowerCase() === identifier.toLowerCase().trim()) ||
            (u.email && u.email.toLowerCase() === identifier.toLowerCase().trim())
          );
          if (found) {
            if (password && found.password && found.password !== password) {
              get().showToast('Mật khẩu không chính xác. Vui lòng thử lại!');
              return false;
            }
            const updatedInfo = createStudentInfoForUser(found, get().studentInfo);
            const isApproved = updatedInfo.status === 'active';
            const userBills: StudentBill[] = isApproved ? [createInitialStudentBill(found.studentId)] : [];

            set({
              isAuthenticated: true,
              currentRole: 'student',
              userName: found.fullName,
              userEmail: found.email,
              studentInfo: updatedInfo,
              studentBills: userBills,
              studentTickets: []
            });

            localStorage.setItem('smartdorm_current_user', JSON.stringify({
              userName: found.fullName,
              userEmail: found.email,
              studentInfo: updatedInfo
            }));

            get().showToast(`Đăng nhập thành công! Chào mừng ${found.fullName}`);
            return true;
          }
        } catch (e) {
          console.error(e);
        }
      }
    }

    let name = 'Đặng Hoàng Nam';
    let email = 'nam.dh@student.vnu.edu.vn';
    if (role === 'admin') {
      name = 'TS. Trần Minh Khoa';
      email = 'root@dorm.edu.vn';
    } else if (role === 'manager') {
      name = 'Nguyễn Văn Hoàng';
      email = 'hoang.nv@dorm.edu.vn';
    } else if (role === 'technician') {
      name = 'Nguyễn Văn Hùng';
      email = 'hung.nv@tech.dorm.edu.vn';
    } else if (identifier) {
      name = identifier.includes('@') ? identifier.split('@')[0] : identifier;
    }

>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
    set({
      isAuthenticated: true,
      isAuthReady: true,
      currentRole: role,
      currentStudentId: role === 'student' ? account?.studentId || null : null,
      userName: account?.fullName || '',
      userEmail: account?.email || ''
    });
    get().showToast(`Đăng nhập thành công với vai trò ${role.toUpperCase()}!`);
    return true;
  },

  registerStudent: (data) => {
    try {
      if (typeof window !== 'undefined') {
        const savedUsersStr = localStorage.getItem('smartdorm_users');
        let users: RegisteredUser[] = [];
        if (savedUsersStr) {
          try {
            users = JSON.parse(savedUsersStr);
          } catch {
            users = [];
          }
        }
        users = users.filter(u => u.studentId !== data.studentId && u.email !== data.email);
        users.unshift(data);
        localStorage.setItem('smartdorm_users', JSON.stringify(users));
      }

      const updatedInfo = createStudentInfoForUser(data, get().studentInfo);

      set({
        isAuthenticated: true,
        currentRole: 'student',
        userName: data.fullName,
        userEmail: data.email,
        studentInfo: updatedInfo,
        studentBills: [],
        studentTickets: []
      });

      if (typeof window !== 'undefined') {
        localStorage.setItem('smartdorm_current_user', JSON.stringify({
          userName: data.fullName,
          userEmail: data.email,
          studentInfo: updatedInfo
        }));
        localStorage.setItem('smartdorm_last_registered', JSON.stringify({
          identifier: data.studentId,
          password: data.password
        }));
      }

      get().showToast(`Đăng ký tài khoản thành công! Chào mừng ${data.fullName}`);
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  },

  setStudentInfo: (info) => {
    const updated = { ...get().studentInfo, ...info };
    set({ studentInfo: updated });
    if (typeof window !== 'undefined') {
      localStorage.setItem('smartdorm_current_user', JSON.stringify({
        userName: get().userName,
        userEmail: get().userEmail,
        studentInfo: updated
      }));
    }
  },

  approveStudentRoom: async () => {
    const cur = get().studentInfo;
    const approvedInfo = createApprovedStudentInfo(cur);
    const initialBills = [createInitialStudentBill(cur.studentId)];

    set({
      studentInfo: approvedInfo,
      studentBills: initialBills
    });

    if (typeof window !== 'undefined') {
      localStorage.setItem(`smartdorm_user_approved_${cur.studentId}`, 'true');
      localStorage.setItem('smartdorm_current_user', JSON.stringify({
        userName: get().userName,
        userEmail: get().userEmail,
        studentInfo: approvedInfo
      }));
    }

    try {
      await api.approveStudentRoom();
    } catch {
      // offline fallback
    }

    get().showToast(`🎉 Ban Quản lý đã duyệt hồ sơ! Đã xếp bạn vào Phòng ${approvedInfo.roomNumber} - Nhà ${approvedInfo.building}`);
  },

<<<<<<< HEAD
  restoreSession: async () => {
    try {
      const account = await api.getSession();
      if (!account) {
        if (!get().isAuthenticated) set({ isAuthenticated: false });
        return;
      }
      if (get().isAuthenticated) return;
      set({
        isAuthenticated: true,
        currentRole: account.role,
        currentStudentId: account.role === 'student' ? account.studentId : null,
        userName: account.fullName,
        userEmail: account.email
      });
      await get().loadAllData();
    } catch (error) {
      console.error('Session restore failed', error);
      if (!get().isAuthenticated) {
        set({ isAuthenticated: false });
        get().showToast(error instanceof Error ? error.message : 'Không thể khôi phục phiên đăng nhập.');
      }
    } finally {
      set({ isAuthReady: true });
    }
=======
  logout: () => {
    set({ isAuthenticated: false });
    if (typeof window !== 'undefined') {
      localStorage.removeItem('smartdorm_current_user');
    }
    get().showToast('Đã đăng xuất khỏi hệ thống SmartDorm.');
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
  },

  logout: () => {
    void api.logout().catch((error: unknown) => {
      console.error('Logout request failed', error);
    });
    set({
      isAuthenticated: false,
      isAuthReady: true,
      currentRole: 'student',
      currentStudentId: null,
      userName: '',
      userEmail: ''
    });
    get().showToast('Đã đăng xuất khỏi hệ thống SmartDorm.');
  },

  setLang: (lang) => {
    set({ lang });
  },

  showToast: (msg) => {
    set({ toastMessage: msg });
    setTimeout(() => {
      if (get().toastMessage === msg) {
        set({ toastMessage: null });
      }
    }, 3500);
  },

  hideToast: () => set({ toastMessage: null }),

  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setNotificationDrawerOpen: (open) => set({ notificationDrawerOpen: open }),
  setAiChatOpen: (open) => set({ aiChatOpen: open }),
  setReportFaultOpen: (open) => set({ reportFaultOpen: open }),
  setPaymentOpen: (open) => set({ paymentOpen: open }),
  setRulesOpen: (open) => set({ rulesOpen: open }),
  setMeterOpen: (open) => set({ meterOpen: open }),
  setLeaveOpen: (open) => set({ leaveOpen: open }),
  setAddUserOpen: (open) => set({ addUserOpen: open }),
  setBackupOpen: (open) => set({ backupOpen: open }),
  setTariffModalOpen: (open) => set({ tariffModalOpen: open }),
  setQuickConfigOpen: (open) => set({ quickConfigOpen: open }),
  setTicketModalOpen: (open) => set({ ticketModalOpen: open }),
  setSelectedAuditLog: (log) => set({ selectedAuditLog: log }),
  setSelectedBillId: (id) => set({ selectedBillId: id }),
  setTariffs: (tariffs) => set({ tariffs }),

  loadAllData: async () => {
    const role = get().currentRole;
    if (!get().isAuthenticated) return;
    try {
      const studentId = get().currentStudentId;
      const [s, l, t, a, sInfo, sBills, sTickets, studentRequests, rooms, technicians, students, requests, managerTickets, techTickets] = await Promise.all([
        role === 'admin' || role === 'manager' ? api.getStats() : Promise.resolve(get().stats),
        role === 'admin' ? api.getAuditLogs() : Promise.resolve({ total: 0, displayCount: 0, items: get().auditLogs }),
        role === 'admin' || role === 'manager' ? api.getTariffs() : Promise.resolve(get().tariffs),
        role === 'admin' ? api.getSecurityAlerts() : Promise.resolve(get().securityAlerts),
        role === 'student' && studentId ? api.getStudentInfo() : Promise.resolve(get().studentInfo),
        role === 'student' && studentId ? api.getStudentBills() : Promise.resolve(get().studentBills),
        role === 'student' && studentId ? api.getStudentTickets() : Promise.resolve(get().studentTickets),
        role === 'student' && studentId ? api.getStudentRoomRequests() : Promise.resolve(get().studentRoomRequests),
        role === 'admin' || role === 'manager' ? api.getManagerRooms() : Promise.resolve(get().managedRooms),
        role === 'admin' || role === 'manager' ? api.getManagerTechnicians() : Promise.resolve(get().technicians),
        role === 'admin' || role === 'manager' ? api.getManagerStudents() : Promise.resolve({ items: get().managedStudents }),
        role === 'admin' || role === 'manager' ? api.getManagerRoomRequests() : Promise.resolve(get().roomRequests),
        role === 'admin' || role === 'manager' ? api.getManagerTickets() : Promise.resolve(get().managedTickets),
        role === 'admin' || role === 'technician' ? api.getTechnicianTickets() : Promise.resolve(get().technicianTickets)
      ]);

      let savedStudentInfo = null;
      let savedUserName = null;
      let savedUserEmail = null;
      if (typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem('smartdorm_current_user');
          if (raw) {
            const parsed = JSON.parse(raw);
            savedStudentInfo = parsed.studentInfo;
            savedUserName = parsed.userName;
            savedUserEmail = parsed.userEmail;
          }
        } catch {}
      }

      const activeInfo = savedStudentInfo || sInfo || get().studentInfo;
      const isPending = activeInfo?.status === 'pending' || !activeInfo?.roomNumber;

      set({
        stats: s || get().stats,
        auditLogs: l?.items || get().auditLogs,
        tariffs: t || get().tariffs,
        securityAlerts: a || get().securityAlerts,
<<<<<<< HEAD
        studentInfo: sInfo || get().studentInfo,
        studentBills: sBills || get().studentBills,
        studentTickets: sTickets || get().studentTickets,
        studentRoomRequests: studentRequests || get().studentRoomRequests,
        managedRooms: rooms || get().managedRooms,
        technicians: technicians || get().technicians,
        managedStudents: students.items || get().managedStudents,
        roomRequests: requests || get().roomRequests,
        managedTickets: managerTickets || get().managedTickets,
        technicianTickets: techTickets || get().technicianTickets
=======
        studentInfo: activeInfo,
        studentBills: isPending ? [] : (sBills || get().studentBills),
        studentTickets: isPending ? [] : (sTickets || get().studentTickets),
        userName: savedUserName || get().userName,
        userEmail: savedUserEmail || get().userEmail
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
      });
    } catch (e) {
      console.error('Zustand loadAllData error', e);
      get().showToast('Không tải được dữ liệu từ máy chủ. Vui lòng kiểm tra kết nối MongoDB.');
    }
  },

  toggleLock: async (logId: string) => {
    await api.toggleLock(logId);
    await get().loadAllData();
    get().showToast('Đã cập nhật trạng thái khóa tài khoản!');
  },

  blockIp: async (alertId: string, ip: string) => {
    await api.blockIp(alertId, ip);
    set((state) => ({
      securityAlerts: state.securityAlerts.map((a) =>
        a.id === alertId ? { ...a, status: 'resolved', actionTaken: `Đã chặn IP ${ip} trên WAF` } : a
      )
    }));
    get().showToast(`Đã chặn vĩnh viễn IP ${ip} trên tường lửa WAF!`);
  },

  payStudentBill: async (billId: string, method: string = 'VNPay') => {
    await api.payBill(billId, method);
    set((state) => ({
      studentBills: state.studentBills.map((b) =>
        b.id === billId ? { ...b, status: 'paid', statusText: 'Đã nộp' } : b
      )
    }));
    get().showToast(`Thanh toán hóa đơn thành công qua ${method}!`);
  },

  updateStudentProfile: async (profile) => {
    const updatedProfile = await api.updateStudentProfile(profile);
    set({
      studentInfo: updatedProfile,
      userName: updatedProfile.fullName,
      userEmail: updatedProfile.email || get().userEmail
    });
    get().showToast('Đã lưu thông tin hồ sơ sinh viên.');
  },

  createStudentTicket: async (category: string, description: string) => {
    const res = await api.createStudentTicket(category, description);
    if (res?.ticket) {
      set((state) => ({
        studentTickets: [res.ticket, ...state.studentTickets]
      }));
    }
    get().showToast('Đã gửi báo hỏng thiết bị tới kỹ thuật viên KTX!');
  },

  createStudentRoomRequest: async (type: 'transfer' | 'renewal' | 'overnight' | 'study-room' | 'feedback', detail: string) => {
    await api.createStudentRoomRequest(type, detail);
    await get().loadAllData();
    get().showToast('Đã gửi yêu cầu đến Ban Quản lý KTX.');
  }
}));
