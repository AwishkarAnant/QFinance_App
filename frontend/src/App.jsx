import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';

import DashboardPage from './pages/dashboard/DashboardPage';
import TransferPage from './pages/transfer/TransferPage';
import BeneficiariesPage from './pages/beneficiaries/BeneficiariesPage';
import TransactionsPage from './pages/transactions/TransactionsPage';
import WealthPage from './pages/wealth/WealthPage';
import CreditCardPage from './pages/creditcard/CreditCardPage';
import LoansPage from './pages/loans/LoansPage';
import ProfilePage from './pages/profile/ProfilePage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import AdminPage from './pages/admin/AdminPage';
import PerformanceLab from './pages/PerformanceLab';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/transfer" element={<TransferPage />} />
              <Route path="/beneficiaries" element={<BeneficiariesPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/wealth" element={<WealthPage />} />
              <Route path="/cards" element={<CreditCardPage />} />
              <Route path="/loans" element={<LoansPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/performance-lab" element={<PerformanceLab />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute roles={['ADMIN', 'SUPPORT']} />}>
            <Route element={<AppLayout />}>
              <Route path="/admin" element={<AdminPage />} />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
