import { useContext } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import EmployeesList from './EmployeesList';
import AddEmployee from './AddEmployee';
import ApplyLeaveOnBehalf from './ApplyLeaveOnBehalf';
import { Plus, Users, CalendarPlus, Shield } from 'lucide-react';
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
            <h1 className="text-2xl font-bold text-gray-800">Company Admin Dashboard</h1>
            <p className="text-sm text-gray-600">{user?.companyName}</p>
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
              to="/company-admin"
              className={`px-4 py-2 text-sm font-medium rounded-lg transition duration-200 ${isActive('/company-admin')
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
                }`}
            >
              <div className='flex items-center gap-2'><Users /> <span>Employees</span></div>
            </Link>
            <Link
              to="/company-admin/add-employee"
              className={`px-4 py-2 text-sm font-medium rounded-lg transition duration-200 ${isActive('/company-admin/add-employee')
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
                }`}
            >
              <div className='flex items-center gap-2'><Plus /> <span>Add Employee</span></div>
            </Link>
            <Link
              to="/company-admin/apply-leave-behalf"
              className={`px-4 py-2 text-sm font-medium rounded-lg transition duration-200 ${isActive('/company-admin/apply-leave-behalf')
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
                }`}
            >
              <div className='flex items-center gap-2'>
                <CalendarPlus size={18} />
                <span>Apply Leave for Employee</span>
              </div>
            </Link>
            {/* NEW: 2FA Settings Link */}
            <Link
              to="/company-admin/settings/2fa"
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
          <Route path="/" element={<EmployeesList />} />
          <Route path="/add-employee" element={<AddEmployee />} />
          <Route path="/apply-leave-behalf" element={<ApplyLeaveOnBehalf />} />
          <Route path="/settings/2fa" element={<TwoFactorSettings />} />
        </Routes>
      </main>
    </div>
  );
};

export default Dashboard;