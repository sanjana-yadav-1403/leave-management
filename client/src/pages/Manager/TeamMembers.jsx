import { useState, useEffect } from 'react';
import { getTeamMembers } from '../../services/managerService';
import { Users } from 'lucide-react';

const TeamMembers = () => {
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTeamMembers();
  }, []);

  const fetchTeamMembers = async () => {
    setLoading(true);
    const result = await getTeamMembers();
    
    if (result.success) {
      setTeam(result.data.team);
    } else {
      setError(result.message);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-8">
          <div className="text-gray-600">Loading team members...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">My Team</h2>
            <p className="text-sm text-gray-600 mt-1">
              {team.length} {team.length === 1 ? 'member' : 'members'} reporting to you
            </p>
          </div>
          <button
            onClick={fetchTeamMembers}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
          >
            Refresh
          </button>
        </div>
      </div>

      {team.length === 0 ? (
        <div className="p-8 text-center">
          <Users className='mx-auto' color='blue'/>
          <h3 className="text-lg font-medium text-gray-700 mb-2">No Team Members</h3>
          <p className="text-gray-600">No employees are assigned to you yet</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Leave Balance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Available
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Leave Stats
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {team.map((member) => (
                <tr key={member.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 font-semibold">
                          {member.fullName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {member.fullName}
                        </div>
                        <div className="text-sm text-gray-500">{member.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {member.leaveBalances && member.leaveBalances.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {member.leaveBalances.map((balance) => (
                          <span 
                            key={balance.leave_type_id}
                            className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium whitespace-nowrap"
                            title={`${balance.leave_type_name}: ${balance.available} available out of ${balance.balance}`}
                          >
                            {balance.leave_type_name.substring(0, 10)}{balance.leave_type_name.length > 10 ? '...' : ''}: {balance.available}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-500">No balance</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-semibold text-gray-900">
                      {member.totalAvailable} {member.totalAvailable === 1 ? 'day' : 'days'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">
                      <div>Pending: <span className="font-medium text-yellow-600">{member.leaveStats.pending}</span></div>
                      <div>Approved: <span className="font-medium text-green-600">{member.leaveStats.approved}</span></div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      member.isActive 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {member.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Summary Card */}
      {team.length > 0 && (
        <div className="p-6 bg-gray-50 border-t border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Team Summary</h3>
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-white p-3 rounded-lg shadow-sm">
              <p className="text-xs text-gray-600">Total Members</p>
              <p className="text-2xl font-bold text-gray-800">{team.length}</p>
            </div>
            <div className="bg-white p-3 rounded-lg shadow-sm">
              <p className="text-xs text-gray-600">Total Pending</p>
              <p className="text-2xl font-bold text-yellow-600">
                {team.reduce((sum, m) => sum + m.leaveStats.pending, 0)}
              </p>
            </div>
            <div className="bg-white p-3 rounded-lg shadow-sm">
              <p className="text-xs text-gray-600">Total Approved</p>
              <p className="text-2xl font-bold text-green-600">
                {team.reduce((sum, m) => sum + m.leaveStats.approved, 0)}
              </p>
            </div>
            <div className="bg-white p-3 rounded-lg shadow-sm">
              <p className="text-xs text-gray-600">Avg Balance</p>
              <p className="text-2xl font-bold text-blue-600">
                {Math.round(team.reduce((sum, m) => sum + m.totalAvailable, 0) / team.length)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamMembers;