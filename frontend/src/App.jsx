import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';

import CustomerDashboard from './pages/customer/CustomerDashboard';
import CustomerChannelsPage from './pages/customer/CustomerChannelsPage';
import CustomerPaymentsPage from './pages/customer/CustomerPaymentsPage';
import CustomerComplaintsPage from './pages/customer/CustomerComplaintsPage';

import OperatorDashboard from './pages/operator/OperatorDashboard';
import OperatorCustomersPage from './pages/operator/OperatorCustomersPage';
import OperatorChannelsPage from './pages/operator/OperatorChannelsPage';
import OperatorSubscriptionsPage from './pages/operator/OperatorSubscriptionsPage';
import OperatorPaymentsPage from './pages/operator/OperatorPaymentsPage';
import OperatorComplaintsPage from './pages/operator/OperatorComplaintsPage';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminOperatorsPage from './pages/admin/AdminOperatorsPage';
import AdminCustomersPage from './pages/admin/AdminCustomersPage';
import AdminTransactionsPage from './pages/admin/AdminTransactionsPage';
import AdminComplaintsPage from './pages/admin/AdminComplaintsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Customer */}
            <Route
              path="/customer"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/channels"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerChannelsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/payments"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerPaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/complaints"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerComplaintsPage />
                </ProtectedRoute>
              }
            />

            {/* Cable Operator */}
            <Route
              path="/operator"
              element={
                <ProtectedRoute allowedRoles={['operator']}>
                  <OperatorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/operator/customers"
              element={
                <ProtectedRoute allowedRoles={['operator']}>
                  <OperatorCustomersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/operator/channels"
              element={
                <ProtectedRoute allowedRoles={['operator']}>
                  <OperatorChannelsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/operator/activations"
              element={
                <ProtectedRoute allowedRoles={['operator']}>
                  <OperatorSubscriptionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/operator/payments"
              element={
                <ProtectedRoute allowedRoles={['operator']}>
                  <OperatorPaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/operator/complaints"
              element={
                <ProtectedRoute allowedRoles={['operator']}>
                  <OperatorComplaintsPage />
                </ProtectedRoute>
              }
            />

            {/* Super Admin */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/operators"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminOperatorsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/customers"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminCustomersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/transactions"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminTransactionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/complaints"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <AdminSettingsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}
