import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import '@/App.css';
import { AppProvider, useApp } from '@/context/AppContext';
import PinLock from '@/pages/PinLock';
import Dashboard from '@/pages/Dashboard';
import QuoteEditor from '@/pages/QuoteEditor';
import QuoteView from '@/pages/QuoteView';
import Settings from '@/pages/Settings';

function Shell() {
  const { ready, unlocked } = useApp();

  if (!ready) {
    return (
      <div
        data-testid="app-loader"
        className="min-h-[100dvh] w-full bg-slate-50 flex items-center justify-center"
      >
        <div className="h-9 w-9 rounded-full border-2 border-slate-300 border-t-slate-900 animate-spin" />
      </div>
    );
  }

  if (!unlocked) return <PinLock />;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/quote/new" element={<QuoteEditor isNewRoute />} />
        <Route path="/quote/:id" element={<QuoteView />} />
        <Route path="/quote/:id/edit" element={<QuoteEditor />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

function App() {
  return (
    <AppProvider>
      <Shell />
      <Toaster position="top-center" richColors closeButton />
    </AppProvider>
  );
}

export default App;
