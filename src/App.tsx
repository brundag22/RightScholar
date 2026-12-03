import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { LoadingState } from './components/ui';

// Views
import { Home } from './components/Home';
import { Discover } from './components/Discover';
import { SchemeDirectory } from './components/SchemeDirectory';
import { SchemeDetails } from './components/SchemeDetails';
import { Eligibility } from './components/Eligibility';
import { Dashboard } from './components/Dashboard';
import { Applications } from './components/Applications';
import { Documents } from './components/Documents';
import { Assistant, ChatWidget } from './components/Assistant';
import { Helpdesk } from './components/Helpdesk';
import { Notifications } from './components/Notifications';
import { Compare } from './components/Compare';
import { Login } from './components/Login';
import { Admin } from './components/Admin';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function AdminRoute() {
  const { user, ready } = useApp();
  if (!ready) return <LoadingState />;
  if (!user || user.role !== 'admin') return <Navigate to="/login?admin=1" replace />;
  return <Admin />;
}

function AppShell() {
  const { ready, lang } = useApp();
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Navbar />
      <main className="min-w-0 flex-1">
        {!ready ? <LoadingState /> : (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/discover" element={<Discover />} />
            <Route path="/schemes" element={<SchemeDirectory />} />
            <Route path="/schemes/:id" element={<SchemeDetails />} />
            <Route path="/eligibility" element={<Eligibility />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/applications" element={<Applications />} />
            <Route path="/documents" element={<Documents />} />
            <Route path="/checklist" element={<Navigate to="/documents" replace />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/helpdesk" element={<Helpdesk lang={lang} />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/login" element={<Login />} />
            <Route path="/admin" element={<AdminRoute />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
      <Footer />
      <ChatWidget />
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </HashRouter>
  );
}
