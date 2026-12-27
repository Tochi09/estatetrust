import React, { useState, useEffect } from 'react';
import AuthScreens from './pages/AuthScreens';
import AppShell from './pages/AppShell';
import { FindHomePage, CustomerCenterPage, NegotiationPage, SalesRepsPage, ReviewsPage } from './pages/CustomerPages';
import { SellerDashboardPage, OfficerDashboardPage, AdminDashboardPage, SalesRepDashboardPage } from './pages/RoleDashboards';

const defaultTabForRole = (role) => ({
  Officer: 'officer-dashboard',
  Seller: 'seller-dashboard',
  Admin: 'admin-dashboard',
  'Sales Rep': 'sales-rep-dashboard',
})[role] || 'find-home';

const tabsForRole = (role) => ({
  Officer: ['officer-dashboard', 'auth-center', 'owners-deed'],
  Seller: ['seller-dashboard', 'list-property', 'seller-reviews'],
  Admin: ['admin-dashboard', 'auth-center', 'sales-reps', 'find-home', 'reviews', 'negotiation'],
  'Sales Rep': ['sales-rep-dashboard', 'sales-reps'],
})[role] || ['find-home', 'customer-center', 'negotiation', 'sales-reps', 'reviews'];

const getStoredUser = () => {
  try {
    const saved = localStorage.getItem('et_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    localStorage.removeItem('et_user');
    localStorage.removeItem('et_token');
    return null;
  }
};

const tabFromHash = (role) => {
  const tab = window.location.hash.slice(1);
  return tabsForRole(role).includes(tab) ? tab : null;
};

export default function App() {
  const [user, setUser] = useState(getStoredUser);
  const [dark, setDark] = useState(false);
  const [activeTab, setActiveTab] = useState(() => (
    user ? tabFromHash(user.role) || defaultTabForRole(user.role) : 'find-home'
  ));
  const [negotiationProp, setNegotiationProp] = useState(null);
  const [editProperty, setEditProperty] = useState(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    if (!user) return undefined;
    const handleHashChange = () => {
      setActiveTab(tabFromHash(user.role) || defaultTabForRole(user.role));
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [user]);

  useEffect(() => {
    if (user && window.location.hash !== `#${activeTab}`) {
      window.location.hash = activeTab;
    }
  }, [activeTab, user]);

  const handleAuthSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    setActiveTab(defaultTabForRole(loggedInUser.role));
  };

  const handleLogout = () => {
    localStorage.removeItem('et_token');
    localStorage.removeItem('et_user');
    setUser(null);
  };

  if (!user) return <AuthScreens onAuthSuccess={handleAuthSuccess} />;

  return (
    <AppShell
      title="EstateTrust"
      user={user}
      dark={dark}
      setDark={setDark}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      onLogout={handleLogout}
    >
      {activeTab === 'find-home' && (
        <FindHomePage
          onOpenNegotiation={(prop) => {
            setNegotiationProp(prop);
            setActiveTab('negotiation');
          }}
        />
      )}
      {activeTab === 'customer-center' && <CustomerCenterPage />}
      {activeTab === 'negotiation' && <NegotiationPage selectedProperty={negotiationProp} user={user} />}
      {activeTab === 'sales-reps' && <SalesRepsPage />}
      {(activeTab === 'reviews' || activeTab === 'seller-reviews') && <ReviewsPage user={user} />}
      {activeTab === 'seller-dashboard' && <SellerDashboardPage
        onListProperty={() => setActiveTab('list-property')}
        onOpenReviews={() => setActiveTab('seller-reviews')}
        onEditProperty={(property) => {
          setEditProperty(property);
          setActiveTab('list-property');
        }}
      />}
      {activeTab === 'list-property' && <SellerDashboardPage mode="form" editingProperty={editProperty} onSubmitted={() => {
        setEditProperty(null);
        setActiveTab('seller-dashboard');
      }} />}
      {activeTab === 'officer-dashboard' && <OfficerDashboardPage mode="dashboard" />}
      {activeTab === 'auth-center' && <OfficerDashboardPage mode="auth-center" />}
      {activeTab === 'owners-deed' && <OfficerDashboardPage mode="owners-deed" />}
      {activeTab === 'admin-dashboard' && <AdminDashboardPage onNavigate={setActiveTab} />}
      {activeTab === 'sales-rep-dashboard' && <SalesRepDashboardPage />}
    </AppShell>
  );
}
