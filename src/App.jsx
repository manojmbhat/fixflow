import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { ReportIssuePage } from './pages/ReportIssuePage';
import { MyReportsPage } from './pages/MyReportsPage';
import { AdminQueuePage } from './pages/AdminQueuePage';
import { DuplicateReviewPage } from './pages/DuplicateReviewPage';
import { IncidentDetailPage } from './pages/IncidentDetailPage';
import { WorkerTasksPage } from './pages/WorkerTasksPage';
import { WorkerTaskDetailPage } from './pages/WorkerTaskDetailPage';
import { VerificationPage } from './pages/VerificationPage';
import { DashboardPage } from './pages/DashboardPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app-shell">
          <Navbar />
          <main className="app-main">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Citizen */}
              <Route path="/report" element={<ReportIssuePage />} />
              <Route path="/my-reports" element={<MyReportsPage />} />

              {/* Admin */}
              <Route path="/admin/queue" element={<AdminQueuePage />} />
              <Route path="/admin/duplicates" element={<DuplicateReviewPage />} />

              {/* Shared Incident Detail */}
              <Route path="/incidents/:id" element={<IncidentDetailPage />} />

              {/* Worker */}
              <Route path="/worker/tasks" element={<WorkerTasksPage />} />
              <Route path="/worker/tasks/:id" element={<WorkerTaskDetailPage />} />

              {/* Verification */}
              <Route path="/verify" element={<VerificationPage />} />
              <Route path="/verify/:id" element={<VerificationPage />} />

              {/* Dashboard (Admin & Reviewer) */}
              <Route path="/dashboard" element={<DashboardPage />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
