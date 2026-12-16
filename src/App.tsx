import { useState } from 'react';
import {
  Bell,
  Clock,
  Home,
  Receipt,
  RotateCcw,
  School,
  ShieldCheck,
  ShoppingBag,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { CanteenProvider, useCanteen } from './context/CanteenContext';
import { TabId } from './types/canteen';
import { AdminView } from './views/AdminView';
import { BillView } from './views/BillView';
import { HomeView } from './views/HomeView';
import { MenuView } from './views/MenuView';
import { QueueView } from './views/QueueView';
import { SlotsView } from './views/SlotsView';

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'menu', label: 'Menu', icon: Utensils },
  { id: 'slots', label: 'Slots', icon: Clock },
  { id: 'queue', label: 'Queue', icon: Users },
  { id: 'bill', label: 'Bill', icon: Receipt },
  { id: 'admin', label: 'Admin', icon: ShieldCheck },
];

const CAMPUS_OUTLETS = [
  'Main Campus Canteen',
  'Engineering Block Annexe',
  'Ground Floor Juice & Tea Bar',
];

function CanteenShell() {
  const {
    tab,
    setTab,
    cartCount,
    grandTotal,
    campusBlock,
    setCampusBlock,
    notifications,
    unreadNotifCount,
    markAllNotificationsRead,
    toast,
    clearToast,
    resetDemo,
  } = useCanteen();

  const [notifOpen, setNotifOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((n) => n.id === tab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-background text-ink flex flex-col lg:flex-row">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-surface border-r border-line p-4 justify-between z-30">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1 px-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-lg font-bold tracking-tight text-primary whitespace-nowrap">
                TIU Smart Canteen
              </span>
              <span className="px-2 py-0.5 rounded-full bg-tertiary text-on-tertiary text-[11px] font-semibold">
                TIU
              </span>
            </div>
            <span className="text-xs text-ink-2">Techno India University, WB</span>
          </div>

          <nav aria-label="Desktop Navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap min-h-[42px] ${
                    isActive
                      ? 'bg-primary text-on-primary'
                      : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'bill' && cartCount > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                        isActive
                          ? 'bg-secondary text-on-secondary'
                          : 'bg-primary-soft text-on-primary-soft'
                      }`}
                    >
                      {cartCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3.5 rounded-2xl bg-surface-2 border border-line flex flex-col gap-2.5">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold text-ink">Campus Counter</span>
            <span className="text-[11px] text-ink-2">{campusBlock}</span>
          </div>
          <button
            type="button"
            onClick={resetDemo}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-surface border border-line text-xs font-semibold text-ink hover:bg-line/60 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur-sm border-b border-line px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-base sm:text-lg font-bold text-primary lg:hidden whitespace-nowrap truncate">
              TIU Smart Canteen
            </span>
            <span className="hidden lg:inline text-lg font-bold text-ink whitespace-nowrap">
              {activeNav.label}
            </span>

            <div className="hidden sm:flex items-center gap-1.5 pl-3 border-l border-line">
              <School className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
              <label htmlFor="campus-outlet-select" className="sr-only">
                Select Campus Counter
              </label>
              <select
                id="campus-outlet-select"
                value={campusBlock}
                onChange={(e) => setCampusBlock(e.target.value)}
                className="bg-transparent text-xs font-medium text-ink-2 focus:outline-none cursor-pointer pr-1"
              >
                {CAMPUS_OUTLETS.map((outlet) => (
                  <option key={outlet} value={outlet}>
                    {outlet}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => setTab('bill')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-soft text-on-primary-soft text-xs font-semibold tabular-nums hover:opacity-90 whitespace-nowrap min-h-[38px]"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {cartCount} · ₹{grandTotal}
              </span>
            </button>

            <button
              type="button"
              aria-label="Notifications"
              aria-expanded={notifOpen}
              onClick={() => {
                const next = !notifOpen;
                setNotifOpen(next);
                if (next) markAllNotificationsRead();
              }}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-2 text-ink border border-line hover:bg-line/70 transition-colors"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-secondary text-on-secondary text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={resetDemo}
              aria-label="Reset demo data"
              title="Reset Demo Data"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-2 text-ink border border-line hover:bg-line/70 transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>

            {/* Notifications Popover */}
            {notifOpen && (
              <div
                role="dialog"
                aria-label="Canteen notifications"
                className="absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] bg-surface border border-line rounded-2xl shadow-lg p-3.5 flex flex-col gap-2.5 z-40"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-ink">Notifications</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="Close notifications"
                    className="w-7 h-7 rounded-full flex items-center justify-center text-ink-2 hover:bg-surface-2"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <ul className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                  {notifications.map((n) => (
                    <li
                      key={n.id}
                      className={`p-2.5 rounded-xl border text-xs flex flex-col gap-0.5 ${
                        n.tone === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : 'bg-surface-2 border-line text-ink'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{n.title}</span>
                        <span className="text-[11px] text-ink-2 tabular-nums shrink-0">
                          {n.time}
                        </span>
                      </div>
                      <span className="text-ink-2">{n.message}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </header>

        {/* Feedback Toast */}
        {toast && (
          <div className="px-4 sm:px-6 pt-3 max-w-6xl w-full mx-auto">
            <div
              role="status"
              className="px-4 py-2.5 rounded-xl bg-inverse text-on-inverse text-xs sm:text-sm flex items-center justify-between gap-3 shadow-sm"
            >
              <span>{toast}</span>
              <button
                type="button"
                onClick={clearToast}
                className="text-xs font-semibold underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 px-4 sm:px-6 py-5 sm:py-6 pb-24 lg:pb-10 max-w-6xl w-full mx-auto">
          {tab === 'home' && <HomeView />}
          {tab === 'menu' && <MenuView />}
          {tab === 'slots' && <SlotsView />}
          {tab === 'queue' && <QueueView />}
          {tab === 'bill' && <BillView />}
          {tab === 'admin' && <AdminView />}
        </main>
      </div>

      {/* Mobile & Tablet Bottom Tab Navigation */}
      <nav
        aria-label="Primary Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-sm border-t border-line px-1 py-1.5"
      >
        <div className="grid grid-cols-6 items-center max-w-xl mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1 min-h-[44px] ${
                  isActive ? 'text-primary font-semibold' : 'text-ink-2'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full ${
                    isActive ? 'bg-primary-soft text-primary' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-[11px] leading-tight">{item.label}</span>
                {item.id === 'bill' && cartCount > 0 && (
                  <span className="absolute top-0.5 right-2 min-w-[16px] h-4 px-1 rounded-full bg-secondary text-on-secondary text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <CanteenProvider>
      <CanteenShell />
    </CanteenProvider>
  );
}
