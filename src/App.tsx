import React, { useState } from 'react';
import {
  Container as ContainerIcon,
  LayoutDashboard,
  Database,
  ArrowLeftRight,
  FileBarChart2,
  LogOut,
  Menu,
  X,
  RefreshCw,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LoginPage } from './components/LoginPage';
import { OverviewPage } from './components/OverviewPage';
import { MasterDataPage, MasterTab } from './components/MasterDataPage';
import { TransactionsPage } from './components/TransactionsPage';
import { ReportsPage } from './components/ReportsPage';
import { useTerminalData } from './hooks/useTerminalData';

type AppSection = 'overview' | 'master' | 'transactions' | 'reports';

function TerminalWorkspace() {
  const { user, isBootstrappedAdmin, loading: authLoading, logout } = useAuth();
  const [section, setSection] = useState<AppSection>('overview');
  const [masterTab, setMasterTab] = useState<MasterTab>('containers');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const {
    vessels,
    yardBlocks,
    containers,
    transactions,
    loading: dataLoading,
    syncStatus,
    lastSyncedAt,
    createVessel,
    updateVessel,
    deleteVessel,
    createYardBlock,
    updateYardBlock,
    deleteYardBlock,
    createContainer,
    updateContainer,
    deleteContainer,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    seedSampleTerminalData,
  } = useTerminalData();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <RefreshCw className="w-4 h-4 animate-spin text-sky-700" />
          <span>Memeriksa sesi autentikasi...</span>
        </div>
      </div>
    );
  }

  // Initial screen is always Admin Login form when unauthenticated
  if (!user) {
    return <LoginPage />;
  }

  const handleNavigate = (nextSection: AppSection, nextMasterTab?: MasterTab) => {
    setSection(nextSection);
    if (nextMasterTab) {
      setMasterTab(nextMasterTab);
    }
    setMobileMenuOpen(false);
  };

  const sectionBreadcrumb =
    section === 'overview'
      ? 'Operasional / Ringkasan Terminal'
      : section === 'master'
      ? `Operasional / Master Data / ${
          masterTab === 'containers'
            ? 'Peti Kemas'
            : masterTab === 'vessels'
            ? 'Kapal & Sandar'
            : 'Blok Yard'
        }`
      : section === 'transactions'
      ? 'Operasional / Transaksi Gate & Yard'
      : 'Operasional / Laporan & Ekspor';

  const navItems: { id: AppSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'master', label: 'Master Data', icon: Database },
    { id: 'transactions', label: 'Transaksi Data', icon: ArrowLeftRight },
    { id: 'reports', label: 'Laporan', icon: FileBarChart2 },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 no-print">
        <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
            <ContainerIcon className="w-4 h-4" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            TerminalOps
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="text-xs font-medium text-white truncate">
            {user.displayName || user.email}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 truncate">
            {isBootstrappedAdmin ? 'Super Admin' : 'Operator Terminal'} · {user.email}
          </div>
          <button
            type="button"
            onClick={logout}
            className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] bg-slate-900 text-slate-100 flex flex-col z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center">
                  <ContainerIcon className="w-4 h-4" />
                </div>
                <span className="font-display text-base font-bold text-white">TerminalOps</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      active ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-800">
              <div className="text-xs font-medium text-white truncate">{user.email}</div>
              <button
                type="button"
                onClick={logout}
                className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka navigasi"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-slate-700 truncate">
              {sectionBreadcrumb}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
              <span
                className={`font-medium ${
                  syncStatus === 'synced'
                    ? 'text-emerald-700'
                    : syncStatus === 'syncing'
                    ? 'text-sky-700'
                    : 'text-amber-700'
                }`}
              >
                {syncStatus === 'synced'
                  ? 'Sinkronisasi Real-Time Aktif'
                  : syncStatus === 'syncing'
                  ? 'Menyinkronkan...'
                  : 'Mode Offline Cache'}
              </span>
              {lastSyncedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {lastSyncedAt.toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                </>
              )}
            </div>

            {section !== 'transactions' && (
              <button
                type="button"
                onClick={() => handleNavigate('transactions')}
                className="px-3.5 py-2 text-xs font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Catat Transaksi
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {section === 'overview' && (
            <OverviewPage
              vessels={vessels}
              yardBlocks={yardBlocks}
              containers={containers}
              transactions={transactions}
              loading={dataLoading}
              onSeedSample={seedSampleTerminalData}
              onNavigate={handleNavigate}
            />
          )}

          {section === 'master' && (
            <MasterDataPage
              activeTab={masterTab}
              onTabChange={setMasterTab}
              containers={containers}
              vessels={vessels}
              yardBlocks={yardBlocks}
              loading={dataLoading}
              onCreateContainer={createContainer}
              onUpdateContainer={updateContainer}
              onDeleteContainer={deleteContainer}
              onCreateVessel={createVessel}
              onUpdateVessel={updateVessel}
              onDeleteVessel={deleteVessel}
              onCreateYardBlock={createYardBlock}
              onUpdateYardBlock={updateYardBlock}
              onDeleteYardBlock={deleteYardBlock}
            />
          )}

          {section === 'transactions' && (
            <TransactionsPage
              transactions={transactions}
              containers={containers}
              vessels={vessels}
              yardBlocks={yardBlocks}
              loading={dataLoading}
              onCreateTransaction={createTransaction}
              onUpdateTransaction={updateTransaction}
              onDeleteTransaction={deleteTransaction}
            />
          )}

          {section === 'reports' && (
            <ReportsPage
              containers={containers}
              vessels={vessels}
              yardBlocks={yardBlocks}
              transactions={transactions}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <TerminalWorkspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
