import { useState, useEffect } from 'react';
import { getAllEmployees, updateEmployeeProfile, deleteEmployee } from '../../services/companyAdminService';
import { ShieldUser, User } from 'lucide-react';

const EmployeesList = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({});
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    setLoading(true);
    const result = await getAllEmployees();

    if (result.success) {
      setEmployees(result.data.employees);
    } else {
      setError(result.message);
    }
    setLoading(false);
  };

  const openEmployeeModal = (employee) => {
    setSelectedEmployee(employee);
    setFormData({
      fullName: employee.fullName || '',
      phoneNumber: employee.phone_number || '',
      dateOfBirth: employee.date_of_birth || '',
      workRole: employee.work_role || '',
      address: employee.address || '',
      emergencyContactName: employee.emergency_contact_name || '',
      emergencyContactNumber: employee.emergency_contact_number || '',
      managerId: employee.managerId || '',
      isActive: employee.isActive
    });
    setEditMode(false);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedEmployee(null);
    setEditMode(false);
    setFormData({});
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleUpdate = async () => {
    setActionLoading(true);
    const result = await updateEmployeeProfile(selectedEmployee.id, formData);

    if (result.success) {
      alert('Profile updated successfully!');

      setEmployees(prev =>
        prev.map(emp =>
          emp.id === selectedEmployee.id
            ? {
              ...emp,
              fullName: formData.fullName,
              phone_number: formData.phoneNumber,
              date_of_birth: formData.dateOfBirth,
              work_role: formData.workRole,
              address: formData.address,
              emergency_contact_name: formData.emergencyContactName,
              emergency_contact_number: formData.emergencyContactNumber,
              isActive: formData.isActive
            }
            : emp
        )
      );

      setSelectedEmployee(prev => ({
        ...prev,
        fullName: formData.fullName,
        phone_number: formData.phoneNumber,
        date_of_birth: formData.dateOfBirth,
        work_role: formData.workRole,
        address: formData.address,
        emergency_contact_name: formData.emergencyContactName,
        emergency_contact_number: formData.emergencyContactNumber,
        isActive: formData.isActive
      }));

      setEditMode(false);
    }
    else {
      alert('Error: ' + result.message);
    }
    setActionLoading(false);
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to deactivate ${selectedEmployee.fullName}?`)) {
      return;
    }

    setActionLoading(true);
    const result = await deleteEmployee(selectedEmployee.id);

    if (result.success) {
      alert('Employee deactivated successfully!');
      fetchEmployees();
      closeModal();
    } else {
      alert('Error: ' + result.message);
    }
    setActionLoading(false);
  };

  const filteredEmployees = employees.filter(emp => {
    if (filter === 'all') return true;
    return emp.role === filter;
  });

  const getRoleBadgeColor = (role) => {
    return role === 'manager'
      ? 'bg-purple-100 text-purple-800'
      : 'bg-blue-100 text-blue-800';
  };

  // Helper function to get badge colors for different leave types
  const getLeaveTypeBadgeColor = (index) => {
    const colors = [
      'bg-green-100 text-green-800',
      'bg-yellow-100 text-yellow-800',
      'bg-blue-100 text-blue-800',
      'bg-purple-100 text-purple-800',
      'bg-pink-100 text-pink-800',
      'bg-indigo-100 text-indigo-800'
    ];
    return colors[index % colors.length];
  };

  // Helper to get short name for leave type badge
  const getShortLeaveTypeName = (name) => {
    // Get first letter of each word
    const words = name.split(' ');
    if (words.length === 1) {
      return name.substring(0, 2).toUpperCase();
    }
    return words.map(w => w[0]).join('').toUpperCase().substring(0, 2);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-8">
          <div className="text-gray-600">Loading employees...</div>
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
    <>
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Employees</h2>
              <p className="text-sm text-gray-600 mt-1">
                Total: {employees.length} {employees.length === 1 ? 'employee' : 'employees'}
              </p>
            </div>
            <button
              onClick={fetchEmployees}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
            >
              Refresh
            </button>
          </div>

          {/* Filter Buttons */}
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition ${filter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              All ({employees.length})
            </button>
            <button
              onClick={() => setFilter('manager')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition ${filter === 'manager'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              Managers ({employees.filter(e => e.role === 'manager').length})
            </button>
            <button
              onClick={() => setFilter('employee')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition ${filter === 'employee'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              Employees ({employees.filter(e => e.role === 'employee').length})
            </button>
          </div>
        </div>

        {filteredEmployees.length === 0 ? (
          <div className="p-8 text-center">
            <h3 className="text-lg font-medium text-gray-700 mb-2">No Employees Yet</h3>
            <p className="text-gray-600 mb-4">Add your first employee to get started</p>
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
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Manager
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Leave Balance
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredEmployees.map((employee) => (
                  <tr
                    key={employee.id}
                    className="hover:bg-gray-50 cursor-pointer"
                    onClick={() => openEmployeeModal(employee)}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-blue-600 font-semibold">
                            {employee.fullName.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {employee.fullName}
                          </div>
                          <div className="text-sm text-gray-500">{employee.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleBadgeColor(employee.role)}`}>
                        {employee.role === 'manager' ?
                          (<div className='p-2 inline-flex text-xs leading-5 font-semibold rounded-full'><ShieldUser /> <span>Manager</span></div>) :
                          (<div className='p-2 inline-flex text-xs leading-5 font-semibold rounded-full'><User /> <span>Employee</span></div>)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {employee.managerName ? (
                        <div className="text-sm text-gray-900">{employee.managerName}</div>
                      ) : (
                        <span className="text-sm text-gray-400 italic">No manager</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <div className="flex gap-2 flex-wrap">
                          {employee.leaveBalances && employee.leaveBalances.length > 0 ? (
                            employee.leaveBalances.map((leave, index) => (
                              <span
                                key={leave.leave_type_name || index}
                                className={`px-2 py-1 rounded text-xs font-medium ${getLeaveTypeBadgeColor(index)}`}
                                title={`${leave.leave_type_name}: ${leave.available} available`}
                              >
                                {getShortLeaveTypeName(leave.leave_type_name)}: {leave.available}
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-400 text-xs">No leave types</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${employee.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                        }`}>
                        {employee.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Employee Details Modal */}
      {showModal && selectedEmployee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className='bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto'>
            {/* Modal Header */}
            <div className='p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 sticky top-0'>
              <div className='flex items-center justify-between'>
                <div>
                  <h3 className='text-2xl font-bold text-gray-800'>{selectedEmployee.fullName}</h3>
                  <p className='text-sm text-gray-600'>{selectedEmployee.email}</p>
                </div>
                <button
                  onClick={closeModal}
                  className='text-gray-400 hover:text-gray-600 text-2xl'
                >
                  X
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className='p-6'>
              {!editMode ? (
                // View mode
                <div className='space-y-6'>
                  {/* Basic Info */}
                  <div>
                    <h4 className='text-lg font-semibold text-gray-700 mb-3'>Basic Information</h4>
                    <div className='grid grid-cols-2 gap-4'>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Full Name</label>
                        <p className="text-gray-800">{selectedEmployee.fullName}</p>
                      </div>
                      <div>
                        <label className='text-sm font-medium text-gray-600'>Email</label>
                        <p className='text-gray-800'>{selectedEmployee.email}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Phone Number</label>
                        <p className="text-gray-800">{selectedEmployee.phone_number || 'Not provided'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Date of Birth</label>
                        <p className="text-gray-800">
                          {selectedEmployee.date_of_birth
                            ? new Date(selectedEmployee.date_of_birth).toLocaleDateString()
                            : 'Not provided'}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Work Role</label>
                        <p className="text-gray-800">{selectedEmployee.work_role || 'Not specified'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Date of Joining</label>
                        <p className="text-gray-800">
                          {selectedEmployee.date_of_joining
                            ? new Date(selectedEmployee.date_of_joining).toLocaleDateString()
                            : 'Not available'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Address */}
                  <div>
                    <h4 className='text-lg font-semibold text-gray-700 mb-3'>Address</h4>
                    <p className='text-gray-800'>{selectedEmployee.address || 'Not provided'}</p>
                  </div>

                  {/* Emergency Contact */}
                  <div>
                    <h4 className='text-lg font-semibold text-gray-700 mb-3'>Emergency Contact</h4>
                    <div className='grid grid-cols-2 gap-4'>
                      <div>
                        <label className='text-sm font-medium text-gray-600'>Contact Name</label>
                        <p className='text-gray-800'>{selectedEmployee.emergency_contact_name || 'Not provided'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Contact Number</label>
                        <p className="text-gray-800">{selectedEmployee.emergency_contact_number || 'Not provided'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Work Info */}
                  <div>
                    <h4 className="text-lg font-semibold text-gray-700 mb-3">Work Information</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-gray-600">Role</label>
                        <p className="text-gray-800 capitalize">{selectedEmployee.role}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Manager</label>
                        <p className="text-gray-800">{selectedEmployee.managerName || 'No manager assigned'}</p>
                      </div>
                      <div className='flex gap-2'>
                        <label className="text-sm font-medium text-gray-600">Status</label>
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${selectedEmployee.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                          }`}>
                          {selectedEmployee.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Leave Balances */}
                  <div>
                    <h4 className="text-lg font-semibold text-gray-700 mb-3">Leave Balances</h4>
                    <div className="grid grid-cols-2 gap-4">
                      {selectedEmployee.leaveBalances && selectedEmployee.leaveBalances.length > 0 ? (
                        selectedEmployee.leaveBalances.map((leave, index) => (
                          <div key={leave.leave_type_name || index} className="border rounded-lg p-3">
                            <label className="text-sm font-medium text-gray-600">{leave.leave_type_name}</label>
                            <div className="mt-1 space-y-1">
                              <p className="text-sm text-gray-700">
                                Balance: <span className="font-semibold">{leave.balance}</span>
                              </p>
                              <p className="text-sm text-gray-700">
                                Used: <span className="font-semibold">{leave.used}</span>
                              </p>
                              <p className="text-sm text-green-700">
                                Available: <span className="font-semibold">{leave.available}</span>
                              </p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-gray-500 col-span-2">No leave balances available</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                // Edit Mode
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                      <input
                        type="text"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        name="phoneNumber"
                        value={formData.phoneNumber}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                      <input
                        type="date"
                        name="dateOfBirth"
                        value={formData.dateOfBirth}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Work Role</label>
                      <select
                        name="workRole"
                        value={formData.workRole}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select Role</option>
                        <option value="CEO">CEO</option>
                        <option value="Developer">Developer</option>
                        <option value="Project Manager">Project Manager</option>
                        <option value="Analyst">Analyst</option>
                        <option value="Designer">Designer</option>
                        <option value="HR">HR</option>
                        <option value="Marketing">Marketing</option>
                        <option value="Sales">Sales</option>
                        <option value="Support">Support</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                    <textarea
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      rows="2"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    ></textarea>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact Name</label>
                      <input
                        type="text"
                        name="emergencyContactName"
                        value={formData.emergencyContactName}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact Number</label>
                      <input
                        type="tel"
                        name="emergencyContactNumber"
                        value={formData.emergencyContactNumber}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name="isActive"
                        checked={!!formData.isActive}
                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                        className="w-4 h-4 text-blue-600"
                      />
                      <span className="text-sm text-gray-700">Active Employee</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className='p-6 border-t border-gray-200 flex gap-3'>
              {!editMode ? (
                <>
                  <button
                    onClick={() => setEditMode(true)}
                    className='flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 font-medium'
                  >Edit Profile
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={actionLoading}
                    className='flex-1 bg-red-300 text-red-600 py-2 px-4 rounded-lg hover:bg-red-600 hover:text-white font-medium disabled:opacity-50'
                  >
                    Deactivate
                  </button>
                  <button
                    onClick={closeModal}
                    className='flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 font-medium'
                  >
                    Close
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleUpdate}
                    disabled={actionLoading}
                    className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 font-medium disabled:opacity-50"
                  >
                    {actionLoading ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    onClick={() => setEditMode(false)}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 font-medium"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default EmployeesList;