import { useState, useEffect } from 'react';
import { getDashboard } from '../../services/employeeService';
import { ClipboardMinus, CheckLine, X, Hourglass, FileText } from 'lucide-react';

const EmployeeHome = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    setLoading(true);
    const result = await getDashboard();
    
    if (result.success) {
      setDashboardData(result.data);
    } else {
      setError(result.message);
    }
    setLoading(false);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Color palette for leave type cards
  const colorPalette = [
    { border: 'border-green-500', text: 'text-green-600' },
    { border: 'border-yellow-500', text: 'text-yellow-600' },
    { border: 'border-blue-500', text: 'text-blue-600' },
    { border: 'border-purple-500', text: 'text-purple-600' },
    { border: 'border-pink-500', text: 'text-pink-600' },
    { border: 'border-indigo-500', text: 'text-indigo-600' },
  ];

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-600">Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Leave Balance Cards - Dynamic */}
      <div>
        <h2 className="text-xl font-bold text-gray-800 mb-4">My Leave Balance</h2>
        <div className={`grid grid-cols-1 gap-4 ${
          dashboardData.leaveBalances.length + 1 <= 4 
            ? 'md:grid-cols-4' 
            : 'md:grid-cols-3 lg:grid-cols-4'
        }`}>
          {/* Dynamic Leave Type Cards */}
          {dashboardData.leaveBalances.map((leave, index) => {
            const colors = colorPalette[index % colorPalette.length];
            return (
              <div 
                key={leave.leaveTypeId} 
                className={`bg-white rounded-lg shadow p-6 border-l-4 ${colors.border}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium text-gray-600">{leave.leaveTypeName}</h3>
                  <FileText className={colors.text} size={24} />
                </div>
                <p className="text-3xl font-bold text-gray-800">
                  {leave.remaining}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Used: {leave.used} / {leave.total}
                </p>
              </div>
            );
          })}

          {/* Total Balance Card */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-gray-500">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-gray-600">Total Balance</h3>
              <ClipboardMinus color='gray' size={24} />
            </div>
            <p className="text-3xl font-bold text-gray-800">
              {dashboardData.totalRemaining}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              All leave types
            </p>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div>
        <h2 className="text-xl font-bold text-gray-800 mb-4">Leave Statistics</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {dashboardData.statistics.pending}
                </p>
              </div>
              <Hourglass color='orange' />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Approved</p>
                <p className="text-2xl font-bold text-green-600">
                  {dashboardData.statistics.approved}
                </p>
              </div>
              <CheckLine color='green'/>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Rejected</p>
                <p className="text-2xl font-bold text-red-600">
                  {dashboardData.statistics.rejected}
                </p>
              </div>
              <X color='red' />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Applied</p>
                <p className="text-2xl font-bold text-blue-600">
                  {dashboardData.statistics.total}
                </p>
              </div>
              <FileText />
            </div>
          </div>
        </div>
      </div>

      {/* Recent Leaves */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-800">Recent Leave Applications</h2>
        </div>
        
        {dashboardData.recentLeaves.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No leave applications yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Leave Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Duration
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Days
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Applied On
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {dashboardData.recentLeaves.map((leave) => (
                  <tr key={leave.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {leave.leaveTypeName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {new Date(leave.fromDate).toLocaleDateString()} - {new Date(leave.toDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {leave.totalDays} days
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(leave.status)}`}>
                        {leave.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {new Date(leave.appliedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmployeeHome;