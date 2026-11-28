import React, { useState } from 'react';
<<<<<<< HEAD
import { useStore } from '../../store/useStore';
import { api } from '../../core/api';
import { useNavigate } from 'react-router-dom';
=======
import { useNavigate } from 'react-router-dom';
import { PortalMode } from '../../core/types';
import { useStore } from '../../store/useStore';
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e

interface StudentHeaderProps {
  onToggleMobileMenu: () => void;
  onOpenNotifications: () => void;
  onLogout: () => void;
  sidebarCollapsed: boolean;
}

export const StudentHeader: React.FC<StudentHeaderProps> = ({
  onToggleMobileMenu,
  onOpenNotifications,
  onLogout,
  sidebarCollapsed
}) => {
  const navigate = useNavigate();
  const { studentInfo, logout } = useStore();
  const [profileDropdown, setProfileDropdown] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordError, setPasswordError] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const navigate = useNavigate();
  const { userName, currentStudentId, studentInfo } = useStore();
  const initials = userName.split(/\s+/).slice(-2).map((part) => part[0]).join('').toUpperCase();

  // Compute initials from current student full name
  const initials = studentInfo?.fullName
    ? studentInfo.fullName
        .trim()
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .join('')
        .slice(-2)
        .toUpperCase()
    : 'SV';

  const handleLogout = () => {
    setProfileDropdown(false);
    logout();
    navigate('/login');
  };

  return (
    <header className={`fixed top-0 left-0 ${sidebarCollapsed ? 'lg:left-20' : 'lg:left-72'} right-0 h-16 bg-surface-container-lowest/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-40 px-4 sm:px-8 flex items-center justify-between gap-4 border-b border-outline-variant/30 transition-[left] duration-300`}>
      {/* Mobile Hamburger + Search Input */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          onClick={onToggleMobileMenu}
          className="lg:hidden p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low rounded-lg transition-colors shrink-0"
          aria-label="Mở menu"
        >
          <span className="material-symbols-outlined text-[24px]">menu</span>
        </button>

        <div className="relative w-full">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px] pointer-events-none">
            search
          </span>
          <input
            className="w-full h-10 pl-10 pr-4 bg-surface-container-low rounded-lg text-xs sm:text-sm text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 transition-all border border-transparent hover:border-outline-variant/30"
            placeholder="Tìm kiếm thông báo, hóa đơn, quy định KTX..."
            type="text"
          />
        </div>
      </div>

      {/* Right User info cluster */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-high text-primary text-xs font-semibold">
          <span className="material-symbols-outlined text-[16px]">school</span>
          <span>Học kỳ 1 - 2024/2025</span>
        </div>

        {/* Notifications trigger */}
        <button
          onClick={onOpenNotifications}
          aria-label="Thông báo sinh viên"
          className="relative p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
        >
          <span className="material-symbols-outlined text-[22px]">notifications</span>
          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-error text-on-error text-[10px] flex items-center justify-center font-bold">
            3
          </span>
        </button>

        {/* Profile Card */}
        <div className="relative">
          <div
            onClick={() => setProfileDropdown(!profileDropdown)}
            className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-outline-variant/40 cursor-pointer select-none group"
          >
            <div className="flex flex-col text-right hidden sm:flex">
<<<<<<< HEAD
              <span className="text-xs font-bold text-on-surface">{userName}</span>
              <span className="text-[11px] text-on-surface-variant">
                MSSV: {currentStudentId} • {studentInfo.room}
=======
              <span className="text-xs font-bold text-on-surface">{studentInfo.fullName}</span>
              <span className="text-[11px] text-on-surface-variant">
                MSSV: {studentInfo.studentId} • {studentInfo.roomNumber ? `P.${studentInfo.roomNumber}` : 'Chưa xếp phòng'}
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
              </span>
            </div>

            <div className="w-9 h-9 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs ring-2 ring-primary/20 shrink-0">
              {initials}
            </div>
            <span className="material-symbols-outlined text-outline text-[18px]">expand_more</span>
          </div>

          {/* Profile Dropdown */}
          {profileDropdown && (
            <div className="absolute right-0 top-full mt-2 w-56 py-1.5 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/30 z-50">
              <div className="px-4 py-2 border-b border-surface-container-high">
<<<<<<< HEAD
                <p className="text-xs font-bold text-on-surface">{userName}</p>
                <p className="text-[11px] text-outline font-mono">MSSV: {currentStudentId}</p>
                <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full bg-primary-fixed text-primary font-bold">
                  {studentInfo.room} {studentInfo.isLeader ? '• Trưởng phòng' : ''}
=======
                <p className="text-xs font-bold text-on-surface">{studentInfo.fullName}</p>
                <p className="text-[11px] text-outline font-mono">MSSV: {studentInfo.studentId}</p>
                <span className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full font-bold ${
                  studentInfo.roomNumber ? 'bg-primary-fixed text-primary' : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                }`}>
                  {studentInfo.roomNumber
                    ? `Phòng ${studentInfo.roomNumber} - Tòa ${studentInfo.building} (${studentInfo.isLeader ? 'Trưởng phòng' : 'Thành viên'})`
                    : 'Chờ Ban Quản lý xếp phòng'}
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
                </span>
              </div>

              <div className="py-1 text-xs text-on-surface">
                <button
<<<<<<< HEAD
                  onClick={() => { setProfileDropdown(false); navigate('/student/profile'); }}
=======
                  onClick={() => {
                    setProfileDropdown(false);
                    navigate('/student/profile');
                  }}
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
                  className="w-full text-left px-4 py-2 hover:bg-surface-container flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px] text-outline">account_circle</span>
                  Hồ sơ cá nhân
                </button>
                <button
                  onClick={() => {
                    setProfileDropdown(false);
<<<<<<< HEAD
                    setPasswordError('');
                    setPasswordOpen(true);
=======
                    navigate('/student/room');
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-surface-container flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px] text-outline">meeting_room</span>
                  Phòng ở hiện tại
                </button>
                <button
                  onClick={() => {
                    setProfileDropdown(false);
                    alert('Chức năng đổi mật khẩu gửi mã OTP qua email sinh viên VNU.');
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-surface-container flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px] text-outline">lock_reset</span>
                  Đổi mật khẩu
                </button>
              </div>

              <div className="h-px bg-outline-variant/30 my-1" />

              <button
<<<<<<< HEAD
                onClick={() => {
                  setProfileDropdown(false);
                  onLogout();
                }}
=======
                onClick={handleLogout}
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
                className="w-full text-left px-4 py-2 text-xs font-semibold text-error hover:bg-error-container/40 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
                Đăng xuất
              </button>
            </div>
          )}
        </div>
      </div>

      {passwordOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <form
            className="w-full max-w-sm space-y-3 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-6 shadow-2xl"
            onSubmit={async (event) => {
              event.preventDefault();
              setPasswordError('');
              if (passwordForm.newPassword !== passwordForm.confirmPassword) {
                setPasswordError('Mật khẩu xác nhận không khớp.');
                return;
              }
              setChangingPassword(true);
              try {
                await api.changeStudentPassword(passwordForm.currentPassword, passwordForm.newPassword);
                setPasswordOpen(false);
                setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                useStore.getState().showToast('Đổi mật khẩu thành công.');
              } catch (error) {
                setPasswordError(error instanceof Error ? error.message : 'Không thể đổi mật khẩu.');
              } finally {
                setChangingPassword(false);
              }
            }}
          >
            <h3 className="text-base font-bold text-on-surface">Đổi mật khẩu</h3>
            {(['currentPassword', 'newPassword', 'confirmPassword'] as const).map((field) => (
              <label key={field} className="block text-xs font-semibold text-on-surface">
                {field === 'currentPassword' ? 'Mật khẩu hiện tại' : field === 'newPassword' ? 'Mật khẩu mới' : 'Xác nhận mật khẩu mới'}
                <input
                  type="password"
                  required
                  value={passwordForm[field]}
                  onChange={(event) => setPasswordForm((old) => ({ ...old, [field]: event.target.value }))}
                  className="mt-1 h-10 w-full rounded-lg border border-outline-variant/40 bg-surface-container-low px-3"
                />
              </label>
            ))}
            {passwordError && <p className="text-xs text-error">{passwordError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPasswordOpen(false)} className="rounded-lg bg-surface-container px-4 py-2 text-xs font-semibold">Hủy</button>
              <button disabled={changingPassword} className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{changingPassword ? 'Đang lưu...' : 'Xác nhận'}</button>
            </div>
          </form>
        </div>
      )}
    </header>
  );
};
