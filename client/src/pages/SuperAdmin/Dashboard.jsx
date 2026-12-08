import { useContext } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import CompaniesList from './CompaniesList';
import CreateCompany from './CreateCompany';
import { Shield } from 'lucide-react';
import TwoFactorSettings from '../TwoFactorSettings';

const Dashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Super Admin Dashboard</h1>
            <p className="text-sm text-gray-600">Manage all companies and their admins</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-gray-700">{user?.fullName}</p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
            <button
              onClick={logout}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition duration-200"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-2 py-3">
            <Link
              to="/super-admin"
              className={`px-4 py-2 text-sm font-medium rounded-lg transition duration-200 ${
                isActive('/super-admin')
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Companies List
            </Link>
            <Link
              to="/super-admin/create-company"
              className={`px-4 py-2 text-sm font-medium rounded-lg transition duration-200 ${
                isActive('/super-admin/create-company')
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Create Company
            </Link>
            {/* NEW: 2FA Settings Link */}
            <Link
              to="/super-admin/settings/2fa"
              className={`px-4 py-2 text-sm font-medium rounded-lg transition duration-200 ${
                isActive('/settings/2fa')
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center gap-2">
                <Shield size={18}/>
                <span>Two-Factor Auth</span>
              </div>
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<CompaniesList />} />
          <Route path="/create-company" element={<CreateCompany />} />
          <Route path='/settings/2fa' element={<TwoFactorSettings />} />
        </Routes>
      </main>
    </div>
  );
};

export default Dashboard;