import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppStateProvider } from './context/AppStateContext'
import { ToastContainer } from './components/ui/Toast'
import { CustomerLayout } from './components/layout/CustomerLayout'
import { OperatorLayout } from './components/layout/OperatorLayout'

import { HomePage } from './pages/customer/HomePage'
import { LoginPage } from './pages/customer/LoginPage'
import { VerifyOtpPage } from './pages/customer/VerifyOtpPage'
import { UploadPage } from './pages/customer/UploadPage'
import { CheckoutPage } from './pages/customer/CheckoutPage'
import { DashboardPage } from './pages/customer/DashboardPage'
import { OrderDetailPage } from './pages/customer/OrderDetailPage'
import { ProfilePage } from './pages/customer/ProfilePage'
import { SupportPage } from './pages/customer/SupportPage'

import { OperatorLoginPage } from './pages/operator/OperatorLoginPage'
import { OperatorDashboardPage } from './pages/operator/OperatorDashboardPage'
import { OperatorQueuePage } from './pages/operator/OperatorQueuePage'
import { OperatorPaymentsPage } from './pages/operator/OperatorPaymentsPage'
import { OperatorOrdersPage } from './pages/operator/OperatorOrdersPage'
import { OperatorOrderDetailPage } from './pages/operator/OperatorOrderDetailPage'
import { OperatorCustomersPage } from './pages/operator/OperatorCustomersPage'
import { OperatorReportsPage } from './pages/operator/OperatorReportsPage'
import { OperatorSettingsPage } from './pages/operator/OperatorSettingsPage'

export function App() {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <Routes>
          {/* Customer routes */}
          <Route element={<CustomerLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/verify-otp" element={<VerifyOtpPage />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/orders/:id" element={<OrderDetailPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/support" element={<SupportPage />} />
          </Route>

          {/* Operator login (public route, no registration) */}
          <Route path="/operator/login" element={<OperatorLoginPage />} />

          {/* Operator workspace (protected by OperatorLayout & backend RBAC) */}
          <Route element={<OperatorLayout />}>
            <Route path="/operator/dashboard" element={<OperatorDashboardPage />} />
            <Route path="/operator/queue" element={<OperatorQueuePage />} />
            <Route path="/operator/payments" element={<OperatorPaymentsPage />} />
            <Route path="/operator/orders" element={<OperatorOrdersPage />} />
            <Route path="/operator/orders/:id" element={<OperatorOrderDetailPage />} />
            <Route path="/operator/customers" element={<OperatorCustomersPage />} />
            <Route path="/operator/reports" element={<OperatorReportsPage />} />
            <Route path="/operator/settings" element={<OperatorSettingsPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppStateProvider>
  )
}

export default App
