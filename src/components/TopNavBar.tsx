import React, { useEffect, useState } from 'react';
import { Bell, Menu, Settings, UserCheck } from 'lucide-react';
import { COMPANY_INFO } from '../data/employees';
import { useCommandStore } from '../stores/useCommandStore';

export const TopNavBar: React.FC<{ onOpenMobileMenu: () => void }> = ({ onOpenMobileMenu }) => {
  const agentStates = useCommandStore((s) => s.agentStates);
  const tasks = useCommandStore((s) => s.tasks);
  const approvals = useCommandStore((s) => s.approvals);
  const notifications = useCommandStore((s) => s.notifications);
  const settings = useCommandStore((s) => s.settings);
  const geminiConfigured = useCommandStore((s) => s.geminiConfigured);

  const setActiveSection = useCommandStore((s) => s.setActiveSection);
  const updateSettings = useCommandStore((s) => s.updateSettings);
  const markNotificationRead = useCommandStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useCommandStore((s) => s.markAllNotificationsRead);
  const openReportDrawer = useCommandStore((s) => s.openReportDrawer);
  const openApprovalDrawer = useCommandStore((s) => s.openApprovalDrawer);

  const [notifOpen, setNotifOpen] = useState(false);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setClockText(
        new Date().toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const availableCount = Object.values(agentStates).filter((a) => a.isAvailable && !a.isPaused).length;
  const activeTaskCount = tasks.filter(
    (t) => t.status === 'IN_PROGRESS' || t.status === 'UNDER_REVIEW' || t.status === 'WAITING_APPROVAL' || t.status === 'PLANNING'
  ).length;
  const pendingApprovalsCount = approvals.filter((a) => a.status === 'PENDING').length;
  const unreadNotifs = notifications.filter((n) => !n.isRead).length;

  return (
    <header className="h-14 shrink-0 border-b border-[#243044] bg-[#0F172A] px-3 sm:px-5 flex items-center justify-between gap-4 z-30">
      {/* Zone 1: Brand + Mobile Menu Trigger */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-1.5 rounded-md border border-[#243044] text-[#CBD5E1] hover:text-white"
          aria-label="Buka Navigasi"
        >
          <Menu className="w-4 h-4" />
        </button>

        <button
          onClick={() => setActiveSection('virtual-office')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
        >
          <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="24" height="24" rx="5" fill="#111827" stroke="#6366F1" strokeWidth="1.75" />
            <path d="M8 9H20M14 9V20M9 15H19" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="font-display font-bold tracking-tight text-sm sm:text-base text-[#F8FAFC]">
            {COMPANY_INFO.name}
          </span>
        </button>
      </div>

      {/* Zone 2: Clean Operational Status & Tabular Counts (unboxed text with typographic separators) */}
      <div className="hidden md:flex items-center gap-3 text-xs text-[#94A3B8] whitespace-nowrap overflow-hidden">
        <button
          onClick={() => updateSettings({ mode: settings.mode === 'DEMO' ? 'LIVE' : 'DEMO' })}
          className={`font-medium transition-colors hover:underline ${
            settings.mode === 'LIVE'
              ? geminiConfigured
                ? 'text-[#22C55E]'
                : 'text-[#F59E0B]'
              : 'text-[#CBD5E1]'
          }`}
          title="Klik untuk beralih antara Live Gemini AI dan Demo Simulator"
        >
          {settings.mode === 'DEMO' ? 'Demo Mode (Simulated)' : 'Live Gemini AI Mode'}
        </button>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">
          Agen Aktif: <strong className="text-[#22C55E] font-mono">{availableCount}/8</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">
          Tugas Aktif: <strong className="text-[#F8FAFC] font-mono">{activeTaskCount}</strong>
        </span>
        <span aria-hidden="true">·</span>
        <button
          onClick={() => setActiveSection('approvals')}
          className="tabular-nums hover:text-white transition-colors"
        >
          Menunggu Persetujuan:{' '}
          <strong className={`font-mono ${pendingApprovalsCount > 0 ? 'text-[#F59E0B]' : 'text-[#F8FAFC]'}`}>
            {pendingApprovalsCount}
          </strong>
        </button>
      </div>

      {/* Zone 3: Clock, Notifications, CEO Profile, Settings */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <span className="hidden xl:inline text-xs font-mono tabular-nums text-[#94A3B8] whitespace-nowrap">
          {clockText}
        </span>

        {/* Notification Center */}
        <div className="relative">
          <button
            onClick={() => setNotifOpen((v) => !v)}
            className="relative p-2 rounded-lg border border-[#243044] bg-[#111827] text-[#CBD5E1] hover:text-white hover:border-[#6366F1] transition-colors"
            aria-label="Pusat Notifikasi"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifs > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded bg-[#EF4444] text-[10px] font-mono font-semibold text-white flex items-center justify-center tabular-nums">
                {unreadNotifs}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-[#243044] bg-[#0F172A] shadow-2xl z-50 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#243044] flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Notifikasi Eksekutif</span>
                <button
                  onClick={markAllNotificationsRead}
                  className="text-[11px] text-[#6366F1] hover:underline"
                >
                  Tandai semua dibaca
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-[#243044]">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#94A3B8]">Belum ada notifikasi.</div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                        if (n.type === 'REPORT' && n.targetEntityId) {
                          setActiveSection('virtual-office');
                          openReportDrawer(n.targetEntityId);
                        } else if ((n.type === 'APPROVAL' || n.type === 'URGENT') && n.targetEntityId) {
                          setActiveSection('virtual-office');
                          openApprovalDrawer(n.targetEntityId);
                        } else {
                          setActiveSection(n.targetSection);
                        }
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-[#111827] transition-colors ${
                        n.isRead ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
                        <span className="font-mono font-semibold text-[#CBD5E1]">{n.agentId}</span>
                        <span>{n.type}</span>
                      </div>
                      <div className="text-xs font-medium text-[#F8FAFC] mt-0.5">{n.title}</div>
                      <div className="text-[11px] text-[#94A3B8] mt-0.5 line-clamp-2">{n.message}</div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* CEO Profile */}
        <button
          onClick={() => setActiveSection('command-center')}
          className="hidden sm:flex items-center gap-2 rounded-lg border border-[#243044] bg-[#111827] px-2.5 py-1.5 text-xs hover:border-[#6366F1] transition-colors whitespace-nowrap"
          title={`${COMPANY_INFO.ceo.name} (${COMPANY_INFO.ceo.code})`}
        >
          <UserCheck className="w-3.5 h-3.5 text-[#6366F1]" />
          <span className="font-medium text-[#F8FAFC]">{COMPANY_INFO.ceo.name}</span>
          <span className="font-mono text-[11px] text-[#94A3B8]">{COMPANY_INFO.ceo.code}</span>
        </button>

        {/* Settings */}
        <button
          onClick={() => setActiveSection('settings')}
          className="p-2 rounded-lg border border-[#243044] bg-[#111827] text-[#CBD5E1] hover:text-white hover:border-[#6366F1] transition-colors"
          aria-label="Pengaturan Sistem"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
