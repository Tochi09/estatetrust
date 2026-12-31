import React from 'react';
import { Sun, Moon, LogOut, Home, ShieldCheck, UserCheck, MessageSquare, LayoutDashboard, PlusCircle, Star, Users } from 'lucide-react';

export const HouseIllustration = ({ variant = 1 }) => (
  <div className={`property-art w-full h-44 rounded-xl flex items-end justify-center pt-6 ${variant % 2 === 0 ? 'bg-[#E8EEE9] dark:bg-emerald-950/40' : 'bg-[#F0E8D5] dark:bg-slate-800'}`}>
    <svg viewBox="0 0 220 120" className="w-48 h-28">
      <rect x="25" y="30" width="90" height="75" fill="#FAF9F6" stroke="#0B1F3A" strokeWidth="2.5" />
      <rect x="42" y="48" width="18" height="22" fill="#C59B27" />
      <rect x="74" y="48" width="18" height="22" fill="#C59B27" />
      <rect x="115" y="55" width="75" height="50" fill="#F4F5F7" stroke="#0B1F3A" strokeWidth="2.5" />
      <rect x="135" y="70" width="35" height="20" fill="#C59B27" />
      <rect x="0" y="105" width="220" height="15" fill="#0B1F3A" />
    </svg>
  </div>
);

export default function AppShell({ title, user, dark, setDark, activeTab, setActiveTab, onLogout, children }) {
  const initial = user?.fullName ? user.fullName[0].toUpperCase() : 'A';

  const getNavItems = () => {
    if (user?.role === 'Officer') {
      return [
        { id: 'officer-dashboard', label: 'Officer dashboard', mobileLabel: 'Dash', icon: LayoutDashboard },
        { id: 'auth-center', label: 'Document review', mobileLabel: 'Docs', icon: ShieldCheck },
        { id: 'owners-deed', label: "Owner's deed", mobileLabel: 'Deed', icon: Home },
      ];
    }
    if (user?.role === 'Seller') {
      return [
        { id: 'seller-dashboard', label: 'Seller dashboard', mobileLabel: 'Dash', icon: LayoutDashboard },
        { id: 'list-property', label: 'List a property', mobileLabel: 'List', icon: PlusCircle },
        { id: 'seller-reviews', label: 'Customer reviews', mobileLabel: 'Reviews', icon: Star },
      ];
    }
    if (user?.role === 'Admin') {
      return [
        { id: 'admin-dashboard', label: 'Dashboard', mobileLabel: 'Dash', icon: LayoutDashboard },
        { id: 'auth-center', label: 'Authentication center', mobileLabel: 'Verify', icon: ShieldCheck },
        { id: 'reviews', label: 'Reviews', mobileLabel: 'Reviews', icon: Star },
        { id: 'sales-reps', label: 'Sales reps', mobileLabel: 'Reps', icon: Users },
        { id: 'negotiation', label: 'Negotiation', mobileLabel: 'Deals', icon: MessageSquare },
      ];
    }
    if (user?.role === 'Sales Rep') {
      return [
        { id: 'sales-rep-dashboard', label: 'Rep dashboard', mobileLabel: 'Dash', icon: LayoutDashboard },
        { id: 'sales-reps', label: 'Sales reps', mobileLabel: 'Reps', icon: Users },
      ];
    }
    return [
      { id: 'find-home', label: 'Find a home', mobileLabel: 'Home', icon: Home },
      { id: 'customer-center', label: 'Customer center', mobileLabel: 'Center', icon: UserCheck },
      { id: 'negotiation', label: 'Negotiation', mobileLabel: 'Chat', icon: MessageSquare },
      { id: 'sales-reps', label: 'Sales reps', mobileLabel: 'Agents', icon: Users },
      { id: 'reviews', label: 'Reviews', mobileLabel: 'Reviews', icon: Star },
    ];
  };

  const navItems = getNavItems();
  const activeLabel = navItems.find((item) => item.id === activeTab)?.label || title;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="app-frame">
        <header className="app-header flex items-center justify-between mb-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src="/logo.jpg" alt="EstateTrust Real Estate" className="h-10 w-10 shrink-0 rounded-xl bg-white object-contain shadow-sm ring-1 ring-[#C59B27]/30 sm:h-12 sm:w-12" />
            <span className="app-header-title">{activeLabel}</span>
            <span className="hidden sm:inline-block text-xs px-2 py-0.5 rounded-full bg-[#F4F5F7] dark:bg-slate-800 text-[#0B1F3A] dark:text-amber-300 font-medium">
              {user?.role}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button onClick={() => setDark(!dark)} aria-label="Toggle dark mode" title="Toggle dark mode" aria-pressed={dark} className="theme-toggle px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27]">
              {dark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
              <span className="theme-label">Theme</span>
            </button>
            <div aria-label={`${user?.fullName || 'Account'} profile`} title={user?.fullName} className="w-8 h-8 rounded-full bg-[#0B1F3A] dark:bg-slate-800 text-[#D4AF37] font-bold text-sm flex items-center justify-center ring-1 ring-[#C59B27]/30">
              {initial}
            </div>
            <button onClick={onLogout} type="button" aria-label="Sign out" title="Sign out" className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>
        <main className="app-main">
          <div key={activeTab} className="page-transition">{children}</div>
        </main>
      </div>

      <nav className="app-nav" aria-label="Main navigation">
        <div className="app-nav-items">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button key={item.id} type="button" onClick={() => setActiveTab(item.id)} aria-current={active ? 'page' : undefined} className="app-nav-button cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27]">
                <Icon className="w-4 h-4" />
                <span className="app-nav-label max-w-full text-center leading-tight">
                  <span className="nav-full-label">{item.label}</span>
                  <span className="nav-mobile-label">{item.mobileLabel || item.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}