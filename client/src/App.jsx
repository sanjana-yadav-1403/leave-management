import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import SuperAdminDashboard from './pages/SuperAdmin/Dashboard';
import CompanyAdminDashboard from './pages/CompanyAdmin/Dashboard';
import EmployeeDashboard from './pages/Employee/Dashboard';
import ManagerDashboard from './pages/Manager/Dashboard';
import TwoFactorSettings from './pages/TwoFactorSettings';  // NEW

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<Login />} />

          {/* 2FA Settings Route - Accessible to all authenticated users */}
          <Route
            path="/settings/2fa"
            element={
              <ProtectedRoute allowedRoles={['super_admin', 'company_admin', 'manager', 'employee']}>
                <TwoFactorSettings />
              </ProtectedRoute>
            }
          />

          {/* Super Admin Routes */}
          <Route
            path="/super-admin/*"
            element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <SuperAdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Company Admin Routes */}
          <Route
            path="/company-admin/*"
            element={
              <ProtectedRoute allowedRoles={['company_admin']}>
                <CompanyAdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Employee Routes - IMPORTANT: Manager can also access */}
          <Route
            path="/employee/*"
            element={
              <ProtectedRoute allowedRoles={['employee', 'manager']}>
                <EmployeeDashboard />
              </ProtectedRoute>
            }
          />

          {/* Manager Routes - Only for managers */}
          <Route
            path="/manager/*"
            element={
              <ProtectedRoute allowedRoles={['manager']}>
                <ManagerDashboard />
              </ProtectedRoute>
            }
          />

          {/* Default Route */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          
          {/* 404 Route */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;