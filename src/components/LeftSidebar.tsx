import React from 'react';
import {
  BarChart3,
  BookOpen,
  Box,
  CheckSquare,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  Plug,
  Settings,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { useCommandStore } from '../stores/useCommandStore';
import { NavSection } from '../types/domain';

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'command-center', label: 'Command Center', icon: LayoutDashboard },
  { id: 'virtual-office', label: 'Virtual Office 3D', icon: Box },
  { id: 'ai-employees', label: 'AI Employees', icon: Users },
  { id: 'task-management', label: 'Task Management', icon: ListChecks },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'conversations', label: 'Conversations', icon: MessageSquare },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'approvals', label: 'Approvals', icon: CheckSquare },
  { id: 'knowledge-base', label: 'Knowledge Base', icon: BookOpen },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'audit-risk', label: 'Audit & Risk', icon: ShieldAlert },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const LeftSidebar: React.FC<{ mobileOpen: boolean; onCloseMobile: () => void }> = ({
  mobileOpen,
  onCloseMobile,
}) => {
  const activeSection = useCommandStore((s) => s.activeSection);
  const setActiveSection = useCommandStore((s) => s.setActiveSection);
  const approvals = useCommandStore((s) => s.approvals);
  const reports = useCommandStore((s) => s.reports);

  const pendingApprovals = approvals.filter((a) => a.status === 'PENDING').length;
  const unreadReports = reports.filter((r) => !r.isRead).length;

  const content = (
    <nav className="flex flex-col h-full bg-[#0F172A] border-r border-[#243044] w-60 shrink-0">
      <div className="px-4 py-3 border-b border-[#243044] flex items-center justify-between lg:hidden">
        <span className="text-xs font-semibold text-[#F8FAFC]">Navigasi Command Center</span>
        <button onClick={onCloseMobile} className="p-1 text-[#94A3B8] hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-3 px-2.5 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          const badge =
            item.id === 'approvals' && pendingApprovals > 0
              ? pendingApprovals
              : item.id === 'reports' && unreadReports > 0
                ? unreadReports
                : null;

          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveSection(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#6366F1] text-white'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#111827]'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {badge !== null && (
                <span
                  className={`ml-2 font-mono text-[11px] tabular-nums ${
                    active ? 'text-white' : item.id === 'approvals' ? 'text-[#F59E0B]' : 'text-[#38BDF8]'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="p-3 border-t border-[#243044] text-[11px] text-[#94A3B8] space-y-1">
        <div className="font-medium text-[#CBD5E1]">TENANG ADA BAYU · v0.1.0</div>
        <div className="leading-relaxed">Think Strategically. Work Intelligently. Deliver Precisely.</div>
      </div>
    </nav>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block h-full shrink-0">{content}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
