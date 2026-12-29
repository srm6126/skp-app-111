import React, { useMemo, useState } from 'react';
import {
  Bell,
  ChevronRight,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { ADMIN_SECTIONS, type SectionId } from '../types/admin';
import { signInWithGoogle } from '../lib/firebase';
import {
  AuthPagesSection,
  BrandingSection,
  DashboardSection,
  HomePageSection,
  InstallNotificationSection,
} from './sections/OverviewAndAppearance';
import {
  BulkActionsSection,
  DepositManagementSection,
  FinanceRulesSection,
  KycManagementSection,
  PaymentMethodsSection,
  ReferralSection,
  UserManagementSection,
  WithdrawalManagementSection,
} from './sections/UsersAndFinance';
import {
  BoostSystemSection,
  CallControlSection,
  ChatControlSection,
  GamingControlSection,
  GiftManagementSection,
  LiveControlSection,
  ProfileControlSection,
  ShoppingControlSection,
} from './sections/ProductsAndMedia';
import {
  ContentDetectionSection,
  FaqTemplatesSection,
  LanguageCurrencySection,
  LanguageMediaFilterSection,
  NotificationsBannerSection,
  SupportReportsSection,
} from './sections/SafetyAndComms';
import {
  ApiConfigSection,
  AuditLogsSection,
  ExportImportSection,
  FeatureTogglesSection,
  MaintenanceSection,
  SecuritySection,
  SessionControlSection,
  SystemBackupSection,
} from './sections/SystemAndSecurity';

const SECTION_GROUPS = [
  'Overview',
  'Appearance & Growth',
  'Users & Finance',
  'Products & Media',
  'Trust & Safety',
  'Communications',
  'System & Security',
];

const renderActiveSection = (id: SectionId) => {
  switch (id) {
    case 'dashboard': return <DashboardSection />;
    case 'branding': return <BrandingSection />;
    case 'auth': return <AuthPagesSection />;
    case 'home': return <HomePageSection />;
    case 'install': return <InstallNotificationSection />;
    case 'users': return <UserManagementSection />;
    case 'deposits': return <DepositManagementSection />;
    case 'withdrawals': return <WithdrawalManagementSection />;
    case 'kyc': return <KycManagementSection />;
    case 'gaming': return <GamingControlSection />;
    case 'shopping': return <ShoppingControlSection />;
    case 'live': return <LiveControlSection />;
    case 'profile': return <ProfileControlSection />;
    case 'call': return <CallControlSection />;
    case 'chat': return <ChatControlSection />;
    case 'gifts': return <GiftManagementSection />;
    case 'payments': return <PaymentMethodsSection />;
    case 'finance': return <FinanceRulesSection />;
    case 'contentDetection': return <ContentDetectionSection />;
    case 'languageFilter': return <LanguageMediaFilterSection />;
    case 'support': return <SupportReportsSection />;
    case 'faqTemplates': return <FaqTemplatesSection />;
    case 'notifications': return <NotificationsBannerSection />;
    case 'features': return <FeatureTogglesSection />;
    case 'security': return <SecuritySection />;
    case 'session': return <SessionControlSection />;
    case 'languageCurrency': return <LanguageCurrencySection />;
    case 'referral': return <ReferralSection />;
    case 'boost': return <BoostSystemSection />;
    case 'maintenance': return <MaintenanceSection />;
    case 'bulkActions': return <BulkActionsSection />;
    case 'exportImport': return <ExportImportSection />;
    case 'systemBackup': return <SystemBackupSection />;
    case 'auditLogs': return <AuditLogsSection />;
    case 'apiConfig': return <ApiConfigSection />;
    default: return <DashboardSection />;
  }
};

export const AdminShell: React.FC<{ onOpenPortal: () => void }> = ({ onOpenPortal }) => {
  const {
    activeSection,
    setActiveSection,
    adminUser,
    firebaseUser,
    darkMode,
    toggleDarkMode,
    logoutAdmin,
    settings,
    toast,
  } = useAdmin();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [navQuery, setNavQuery] = useState('');

  const currentMeta = ADMIN_SECTIONS.find((s) => s.id === activeSection) || ADMIN_SECTIONS[0];

  const groupedSections = useMemo(() => {
    const q = navQuery.trim().toLowerCase();
    return SECTION_GROUPS.map((group) => ({
      group,
      items: ADMIN_SECTIONS.filter(
        (s) =>
          s.group === group &&
          (!q || s.label.toLowerCase().includes(q) || String(s.number).includes(q)),
      ),
    })).filter((g) => g.items.length > 0);
  }, [navQuery]);

  const handleSelect = (id: SectionId) => {
    setActiveSection(id);
    setMobileOpen(false);
    const slugMap: Partial<Record<SectionId, string>> = {
      branding: 'settings',
      apiConfig: 'api-config',
      auditLogs: 'audit-logs',
    };
    const slug = slugMap[id] || id;
    window.history.replaceState({}, '', `/admin612600/${slug}`);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 font-display text-sm font-bold text-white shrink-0">
            {settings.branding.appName.slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {settings.branding.appName} Admin
            </span>
            <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
              35 control sections
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={navQuery}
            onChange={(e) => setNavQuery(e.target.value)}
            placeholder="Jump to section…"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 pb-4" aria-label="Admin sections">
        {groupedSections.map(({ group, items }) => (
          <div key={group} className="mb-3">
            <div className="px-2.5 pb-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              {group}
            </div>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active = item.id === activeSection;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-violet-600 font-medium text-white'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <span
                        className={`w-5 shrink-0 font-mono text-[11px] tabular-nums ${
                          active ? 'text-violet-200' : 'text-slate-400'
                        }`}
                      >
                        {String(item.number).padStart(2, '0')}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        {!firebaseUser ? (
          <button
            type="button"
            onClick={async () => {
              try {
                await signInWithGoogle();
                toast('Connected Google Admin for Firestore persistence.');
              } catch (err) {
                toast(err instanceof Error ? err.message : 'Google sign-in cancelled.', 'error');
              }
            }}
            className="mb-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            Connect Firestore Sync
          </button>
        ) : (
          <div className="mb-2 truncate px-1 text-[11px] text-emerald-700 dark:text-emerald-400">
            Synced: {firebaseUser.email}
          </div>
        )}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <div className="truncate font-mono text-xs font-medium text-slate-900 dark:text-slate-100">
              {adminUser?.username || 'admin'}
            </div>
            <div className="text-[11px] text-slate-500">
              {settings.session.autoLogoutEnable
                ? `Auto-logout ${settings.session.inactivityTimeoutMinutes}m`
                : 'Persistent session'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => logoutAdmin('Signed out from admin console.')}
            aria-label="Sign out"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-xs lg:px-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden text-slate-500 sm:inline whitespace-nowrap">SKP Admin</span>
            <ChevronRight className="hidden h-4 w-4 text-slate-400 sm:inline shrink-0" />
            <span className="truncate font-display font-semibold text-slate-900 dark:text-slate-100">
              {currentMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {settings.maintenance.maintenanceMode && (
              <span className="hidden rounded-md bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 sm:inline whitespace-nowrap dark:bg-rose-950 dark:text-rose-300">
                Maintenance ON
              </span>
            )}
            <button
              type="button"
              onClick={() => handleSelect('notifications')}
              aria-label="Notifications"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Bell className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle theme"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenPortal}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              View User Portal
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-6">
          {renderActiveSection(activeSection)}
        </main>
      </div>
    </div>
  );
};
