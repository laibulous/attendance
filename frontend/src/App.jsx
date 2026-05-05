import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { SocketProvider } from './context/SocketContext';
import { AppLayout } from './components/layout/AppLayout';
import { useToast } from './hooks/useToast';
import { ToastContainer } from './components/ui';

import { Dashboard } from './pages/Dashboard';
import { Students } from './pages/Students';
import { Classes } from './pages/Classes';
import { Attendance } from './pages/Attendance';
import { LiveSession } from './pages/LiveSession';
import { Reports } from './pages/Reports';

export default function App() {
  const { toasts, toast } = useToast();

  return (
    <BrowserRouter>
      <SocketProvider>
        <Routes>
          <Route
            element={<AppLayout toastSlot={<ToastContainer toasts={toasts} />} />}
          >
            <Route path="/" element={<Dashboard toast={toast} />} />
            <Route path="/students" element={<Students toast={toast} />} />
            <Route path="/classes" element={<Classes toast={toast} />} />
            <Route path="/attendance" element={<Attendance toast={toast} />} />
            <Route path="/attendance/:sessionId" element={<LiveSession toast={toast} />} />
            <Route path="/reports" element={<Reports toast={toast} />} />
          </Route>
        </Routes>
      </SocketProvider>
    </BrowserRouter>
  );
}
