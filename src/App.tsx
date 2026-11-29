import { useEffect, useState } from 'react';
import { ActivityFeedPanel } from './components/ActivityFeedPanel';
import { LeftSidebar } from './components/LeftSidebar';
import { RightContextualDrawer } from './components/RightContextualDrawer';
import { TopNavBar } from './components/TopNavBar';
import { VirtualOfficeCanvas } from './components/VirtualOfficeCanvas';
import { CommandCenterView } from './features/CommandCenterView';
import { ConversationsView } from './features/ConversationsView';
import { AIEmployeesView, ProjectsView } from './features/EmployeesAndProjectsView';
import {
  AnalyticsView,
  AuditRiskView,
  IntegrationsView,
  KnowledgeBaseView,
  SettingsView,
} from './features/KnowledgeAnalyticsAuditView';
import { ApprovalsView, ReportsView } from './features/ReportsAndApprovalsView';
import { TaskManagementView } from './features/TaskManagementView';
import { useCommandStore } from './stores/useCommandStore';

export default function App() {
  const activeSection = useCommandStore((s) => s.activeSection);
  const runSimulationStep = useCommandStore((s) => s.runSimulationStep);
  const checkServerAiStatus = useCommandStore((s) => s.checkServerAiStatus);
  const settingsMode = useCommandStore((s) => s.settings.mode);
  const autoSimulationTick = useCommandStore((s) => s.settings.autoSimulationTick);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showActivityFeed, setShowActivityFeed] = useState(false);

  useEffect(() => {
    void checkServerAiStatus();
  }, [checkServerAiStatus]);

  // Ambient office life & DEMO task progression tick every 6 seconds when enabled
  useEffect(() => {
    if (!autoSimulationTick) return;
    const timer = window.setInterval(() => {
      runSimulationStep();
    }, 6000);
    return () => clearInterval(timer);
  }, [settingsMode, autoSimulationTick, runSimulationStep]);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#080C14] text-[#F8FAFC]">
      <TopNavBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        <LeftSidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden relative">
          {activeSection === 'virtual-office' ? (
            <>
              <div className="flex-1 min-h-0 relative">
                <VirtualOfficeCanvas
                  showActivityFeed={showActivityFeed}
                  onToggleActivityFeed={() => setShowActivityFeed((v) => !v)}
                />
              </div>
              {showActivityFeed && <ActivityFeedPanel onClose={() => setShowActivityFeed(false)} />}
            </>
          ) : activeSection === 'command-center' ? (
            <CommandCenterView />
          ) : activeSection === 'ai-employees' ? (
            <AIEmployeesView />
          ) : activeSection === 'task-management' ? (
            <TaskManagementView />
          ) : activeSection === 'projects' ? (
            <ProjectsView />
          ) : activeSection === 'conversations' ? (
            <ConversationsView />
          ) : activeSection === 'reports' ? (
            <ReportsView />
          ) : activeSection === 'approvals' ? (
            <ApprovalsView />
          ) : activeSection === 'knowledge-base' ? (
            <KnowledgeBaseView />
          ) : activeSection === 'analytics' ? (
            <AnalyticsView />
          ) : activeSection === 'audit-risk' ? (
            <AuditRiskView />
          ) : activeSection === 'integrations' ? (
            <IntegrationsView />
          ) : (
            <SettingsView />
          )}
        </main>

        <RightContextualDrawer />
      </div>
    </div>
  );
}

