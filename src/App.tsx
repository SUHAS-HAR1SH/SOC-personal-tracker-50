/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DailyMissionView } from './components/DailyMissionView';
import { JobModeView } from './components/JobModeView';
import { MobileBottomNav, MobileTopBar } from './components/MobileNav';
import { ResourceVaultView } from './components/ResourceVaultView';
import { Sidebar } from './components/Sidebar';
import { SkillsAndProjectsView } from './components/SkillsAndProjectsView';
import { SocMentorView } from './components/SocMentorView';
import { SundayReviewView } from './components/SundayReviewView';
import { TopTelemetryHeader } from './components/TopTelemetryHeader';
import { AuthProvider } from './context/AuthContext';
import { Soc50Provider, useSoc50 } from './context/Soc50Context';

function Soc50Workspace() {
  const { activeTab, syncError } = useSoc50();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface text-light-on-surface">
      {/* Persistent Left Navigation Rail (Desktop) */}
      <Sidebar />

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Mobile Top Bar */}
        <MobileTopBar />

        {/* Sticky Desktop Telemetry Header */}
        <TopTelemetryHeader />

        {syncError && (
          <div
            role="status"
            className="mx-gutter-md lg:mx-gutter-lg mt-gutter-sm px-gutter-md py-gutter-sm rounded border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-md"
          >
            {syncError}
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 pb-gutter-xl lg:pb-gutter-lg">
          {activeTab === 'mission' && <DailyMissionView />}
          {activeTab === 'skills' && <SkillsAndProjectsView />}
          {activeTab === 'jobs' && <JobModeView />}
          {activeTab === 'review' && <SundayReviewView />}
          {activeTab === 'mentor' && <SocMentorView />}
          {activeTab === 'vault' && <ResourceVaultView />}
        </main>

        {/* Sticky Mobile Bottom Navigation */}
        <MobileBottomNav />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Soc50Provider>
        <Soc50Workspace />
      </Soc50Provider>
    </AuthProvider>
  );
}
