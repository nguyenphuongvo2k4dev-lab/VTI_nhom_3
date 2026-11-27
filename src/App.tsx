/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { eventBus, EVENTS } from './core/bus';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useStore } from './store/useStore';

// Layouts
import { StudentLayout } from './layouts/StudentLayout';
import { AdminLayout } from './layouts/AdminLayout';

// Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

// Student Views
import { StudentOverviewApp } from './micro-apps/student-overview/StudentOverviewApp';
import {
  StudentProfileView,
  StudentRoomTransferView,
  StudentContractView,
  StudentBillsView,
  StudentFaultsView,
  StudentNotificationsView,
  StudentHistoryView
} from './micro-apps/student-overview/StudentSecondaryViews';

// Admin Views
import { OverviewApp as AdminOverviewApp } from './micro-apps/overview/OverviewApp';
import { AccountsApp } from './micro-apps/accounts/AccountsApp';
import { RolesApp } from './micro-apps/roles/RolesApp';
import { CatalogsApp } from './micro-apps/catalogs/CatalogsApp';
import { TariffsApp } from './micro-apps/tariffs/TariffsApp';
import { AuditApp } from './micro-apps/audit/AuditApp';
import { ReportsApp } from './micro-apps/reports/ReportsApp';
import { ConfigApp } from './micro-apps/config/ConfigApp';
import { RagDocumentsApp } from './micro-apps/rag-documents/RagDocumentsApp';
import { SecurityApp } from './micro-apps/security/SecurityApp';
import { ManagerOperations, TechnicianOperations } from './micro-apps/role-operations/RoleOperations';

const roleHome = (role: ReturnType<typeof useStore.getState>['currentRole']) => {
  if (role === 'admin') return '/admin/overview';
  if (role === 'manager') return '/manager';
  if (role === 'technician') return '/technician';
  return '/student/overview';
};

const ProtectedRoute: React.FC<{
  roles: Array<ReturnType<typeof useStore.getState>['currentRole']>;
  children: React.ReactElement;
}> = ({ roles, children }) => {
  const isAuthReady = useStore((state) => state.isAuthReady);
  const isAuthenticated = useStore((state) => state.isAuthenticated);
  const currentRole = useStore((state) => state.currentRole);
  if (!isAuthReady) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!roles.includes(currentRole)) return <Navigate to={roleHome(currentRole)} replace />;
  return children;
};

// Global Toast Banner
const GlobalToast: React.FC = () => {
  const { toastMessage, hideToast } = useStore();
  if (!toastMessage) return null;

  return (
    <div className="fixed bottom-6 left-6 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-semibold animate-in slide-in-from-bottom-5 duration-200 border border-outline-variant/30 max-w-md">
      <span className="material-symbols-outlined text-[18px] text-secondary">info</span>
      <span>{toastMessage}</span>
      <button onClick={hideToast} className="ml-auto hover:opacity-80">
        <span className="material-symbols-outlined text-[16px]">close</span>
      </button>
    </div>
  );
};

export default function App() {
  const {
    restoreSession,
    loadAllData,
    stats,
    auditLogs,
    tariffs,
    securityAlerts,
    setSelectedAuditLog,
    studentInfo,
    updateStudentProfile,
    studentBills,
    studentTickets,
    studentRoomRequests,
    createStudentRoomRequest,
    setSelectedBillId,
    setPaymentOpen,
    setReportFaultOpen,
    showToast,
    setRulesOpen,
    setMeterOpen,
    setLeaveOpen,
    blockIp
  } = useStore();

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    const unsubToast = eventBus.on(EVENTS.SHOW_TOAST, (message) => {
      if (typeof message === 'string') showToast(message);
    });
    return unsubToast;
  }, [showToast]);

  const openFirstPendingBill = () => {
    const bill = studentBills.find((item) => item.status === 'pending');
    if (!bill) {
      showToast('Bạn không có hóa đơn nào đang chờ thanh toán.');
      return;
    }
    setSelectedBillId(bill.id);
    setPaymentOpen(true);
  };

  return (
    <BrowserRouter>
      <GlobalToast />
      <Routes>
        {/* Public pages */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/landing" element={<LandingPage />} />
        {/* Authentication Route (code_0e6eb243.html) */}
        <Route path="/login" element={<LoginPage />} />
        {/* Registration & Activation Route (code_2eb1172b.html) */}
        <Route path="/register" element={<RegisterPage />} />

        {/* Student Portal Routes (code_e4ce4486.html) */}
        <Route path="/student" element={<ProtectedRoute roles={['student']}><StudentLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/student/overview" replace />} />
          <Route
            path="overview"
            element={
              <StudentOverviewApp
                info={studentInfo}
                bills={studentBills}
                tickets={studentTickets}
                onOpenReportFault={() => setReportFaultOpen(true)}
                onOpenPayBill={openFirstPendingBill}
                onOpenRules={() => setRulesOpen(true)}
                onOpenMeter={() => setMeterOpen(true)}
                onOpenLeave={() => setLeaveOpen(true)}
              />
            }
          />
          <Route path="profile" element={<StudentProfileView info={studentInfo} onSave={updateStudentProfile} />} />
          <Route
            path="room"
            element={
              <StudentOverviewApp
                info={studentInfo}
                bills={studentBills}
                tickets={studentTickets}
                onOpenReportFault={() => setReportFaultOpen(true)}
                onOpenPayBill={openFirstPendingBill}
                onOpenRules={() => setRulesOpen(true)}
                onOpenMeter={() => setMeterOpen(true)}
                onOpenLeave={() => setLeaveOpen(true)}
              />
            }
          />
          <Route
            path="transfer"
            element={
              <StudentRoomTransferView
                requests={studentRoomRequests}
                onRequestCreated={createStudentRoomRequest}
              />
            }
          />
          <Route path="contract" element={<StudentContractView info={studentInfo} />} />
          <Route
            path="bills"
            element={
              <StudentBillsView
                bills={studentBills}
                onOpenPayBill={(bill) => {
                  setSelectedBillId(bill.id);
                  setPaymentOpen(true);
                }}
              />
            }
          />
          <Route
            path="faults"
            element={
              <StudentFaultsView
                tickets={studentTickets}
                onOpenReportFault={() => setReportFaultOpen(true)}
              />
            }
          />
          <Route path="notifications" element={<StudentNotificationsView />} />
          <Route path="history" element={<StudentHistoryView tickets={studentTickets} requests={studentRoomRequests} />} />
        </Route>

        {/* Admin Console Routes (code_c9b2d1a9.html) */}
        <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/admin/overview" replace />} />
          <Route
            path="overview"
            element={
              <AdminOverviewApp
                stats={stats}
                auditLogs={auditLogs}
                tariffs={tariffs}
                securityAlerts={securityAlerts}
                onOpenAuditDetail={(log) => setSelectedAuditLog(log)}
                onRefreshLogs={loadAllData}
              />
            }
          />
          <Route path="accounts" element={<AccountsApp />} />
          <Route path="roles" element={<RolesApp />} />
          <Route path="catalogs" element={<CatalogsApp />} />
          <Route path="tariffs" element={<TariffsApp tariffs={tariffs} />} />
          <Route
            path="audit"
            element={
              <AuditApp
                auditLogs={auditLogs}
                onOpenAuditDetail={(log) => setSelectedAuditLog(log)}
                onRefreshLogs={loadAllData}
              />
            }
          />
          <Route path="reports" element={<ReportsApp />} />
          <Route path="config" element={<ConfigApp />} />
          <Route path="rag-documents" element={<RagDocumentsApp />} />
          <Route
            path="security"
            element={<SecurityApp alerts={securityAlerts} onBlockIp={blockIp} onRefresh={loadAllData} />}
          />
        </Route>

        <Route path="/manager" element={<ProtectedRoute roles={['manager', 'admin']}><ManagerOperations /></ProtectedRoute>} />
        <Route path="/technician" element={<ProtectedRoute roles={['technician', 'admin']}><TechnicianOperations /></ProtectedRoute>} />

        <Route path="*" element={<RoleHomeRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}

const RoleHomeRedirect: React.FC = () => {
  const isAuthReady = useStore((state) => state.isAuthReady);
  const isAuthenticated = useStore((state) => state.isAuthenticated);
  const currentRole = useStore((state) => state.currentRole);
  if (!isAuthReady) return null;
  return <Navigate to={isAuthenticated ? roleHome(currentRole) : '/login'} replace />;
};
