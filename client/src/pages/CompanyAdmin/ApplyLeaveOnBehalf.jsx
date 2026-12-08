import { useState, useEffect } from "react";
import { applyLeaveOnBehalf, getActiveEmployees } from "../../services/companyAdminService";
import { useNavigate } from "react-router-dom";
import { Calendar, CheckCircle, Info } from "lucide-react";

const ApplyLeaveOnBehalf = () => {
  const navigate = useNavigate();
  
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  
  const [formData, setFormData] = useState({
    employeeId: '',
    leaveTypeId: '',
    fromDate: '',
    toDate: '',
    reason: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    setLoadingEmployees(true);
    const result = await getActiveEmployees();
    
    if (result.success) {
      setEmployees(result.data.employees);
    }
    setLoadingEmployees(false);
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const calculateBusinessDays = () => {
    if (formData.fromDate && formData.toDate) {
      let count = 0;
      const current = new Date(formData.fromDate);
      const end = new Date(formData.toDate);
      
      current.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);
      
      while (current <= end) {
        const dayOfWeek = current.getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          count++;
        }
        current.setDate(current.getDate() + 1);
      }
      
      return count;
    }
    return 0;
  };

  const getSelectedEmployee = () => {
    return employees.find(emp => emp.id === parseInt(formData.employeeId));
  };

  const getSelectedLeaveType = () => {
    const employee = getSelectedEmployee();
    if (!employee) return null;
    return employee.leaveBalances.find(lb => lb.leave_type_id === parseInt(formData.leaveTypeId));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validation
    if (!formData.employeeId || !formData.leaveTypeId || !formData.fromDate || !formData.toDate || !formData.reason) {
      setError('All fields are required!');
      setLoading(false);
      return;
    }

    // Date Validation
    const from = new Date(formData.fromDate);
    const to = new Date(formData.toDate);

    if (to < from) {
      setError('End date cannot be before start date!');
      setLoading(false);
      return;
    }

    const businessDays = calculateBusinessDays();
    if (businessDays === 0) {
      setError('Leave period must include at least one working day (Monday-Friday)');
      setLoading(false);
      return;
    }

    if (formData.reason.length < 10) {
      setError('Please provide a detailed reason (at least 10 characters)');
      setLoading(false);
      return;
    }

    // Check if enough balance
    const selectedLeaveType = getSelectedLeaveType();
    if (selectedLeaveType && businessDays > selectedLeaveType.available) {
      setError(`Insufficient leave balance. Available: ${selectedLeaveType.available} days, Requested: ${businessDays} days`);
      setLoading(false);
      return;
    }

    const result = await applyLeaveOnBehalf(formData);
    
    if (result.success) {
      setSuccess(true);
      setSuccessMessage(result.message);
      setTimeout(() => {
        navigate('/company-admin');
      }, 3000);
    } else {
      setError(result.message);
    }

    setLoading(false);
  };

  if (success) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <div className="text-center py-8">
          <CheckCircle size={64} color="green" className="mx-auto mb-4" />
          <h3 className="text-2xl font-bold text-green-600 mb-2">Leave Applied Successfully!</h3>
          <p className="text-gray-600 mb-4">{successMessage}</p>
          <p className="text-sm text-gray-500">Redirecting to employees list...</p>
        </div>
      </div>
    );
  }

  const selectedEmployee = getSelectedEmployee();
  const selectedLeaveType = getSelectedLeaveType();

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800">Apply Leave on Behalf of Employee</h2>
          <p className="text-sm text-gray-600 mt-1">
            Admin can apply leave for any employee, including past dates
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Employee Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Employee <span className="text-red-500">*</span>
            </label>
            {loadingEmployees ? (
              <div className="text-sm text-gray-600">Loading employees...</div>
            ) : (
              <select
                name="employeeId"
                value={formData.employeeId}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select an employee or manager</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.fullName} ({employee.email}) - {employee.role}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Leave Type Selection - Only show if employee is selected */}
          {selectedEmployee && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Leave Type <span className="text-red-500">*</span>
              </label>
              {selectedEmployee.leaveBalances.length === 0 ? (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    No leave types available for this employee. Please contact system administrator.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {selectedEmployee.leaveBalances.map((leaveBalance) => (
                    <button
                      key={leaveBalance.leave_type_id}
                      type="button"
                      onClick={() => setFormData({ ...formData, leaveTypeId: leaveBalance.leave_type_id })}
                      disabled={leaveBalance.available === 0}
                      className={`p-4 border-2 rounded-lg text-center transition ${
                        formData.leaveTypeId === leaveBalance.leave_type_id
                          ? 'border-blue-600 bg-blue-50'
                          : leaveBalance.available === 0
                          ? 'border-gray-200 bg-gray-100 cursor-not-allowed opacity-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <div className="text-sm font-semibold mb-1">{leaveBalance.leave_type_name}</div>
                      <div className="text-xs text-gray-600">
                        Available: {leaveBalance.available} days
                      </div>
                      {leaveBalance.available === 0 && (
                        <div className="text-xs text-red-600 mt-1">No balance</div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Show selected leave type details */}
          {selectedLeaveType && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm font-medium text-green-900">
                Selected: <span className="font-bold">{selectedLeaveType.leave_type_name}</span> - 
                Available: <span className="font-bold">{selectedLeaveType.available} days</span>
              </p>
            </div>
          )}

          {/* Date Selection - Only show if leave type is selected */}
          {formData.leaveTypeId && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    From Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="fromDate"
                    value={formData.fromDate}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">Admin can select past dates</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    To Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="toDate"
                    value={formData.toDate}
                    onChange={handleChange}
                    min={formData.fromDate}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              {/* Days Calculation */}
              {formData.fromDate && formData.toDate && (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm font-medium text-blue-900 flex items-center gap-2">
                    <Calendar className="text-blue-600" size={18} />
                    Total Business Days: <span className="text-lg font-bold">{calculateBusinessDays()}</span>
                  </p>
                </div>
              )}

              {/* Reason */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="reason"
                  value={formData.reason}
                  onChange={handleChange}
                  rows="4"
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Provide reason for leave application..."
                ></textarea>
                <p className="text-xs text-gray-500 mt-1">
                  Minimum 10 characters required
                </p>
              </div>
            </>
          )}

          {/* Action Buttons */}
          <div className="flex pt-4 gap-4">
            <button
              type="submit"
              disabled={loading || !formData.leaveTypeId}
              className="flex-1 bg-blue-600 text-white rounded-lg py-2 px-4 hover:bg-blue-700 transition duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Submitting...' : 'Apply Leave (Auto-Approved)'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/company-admin')}
              className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 transition duration-200 font-medium"
            >
              Cancel
            </button>
          </div>

          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800 flex items-start gap-2">
              <Info className="flex-shrink-0 mt-0.5" size={16} />
              <span>Note: Leave applied by admin will be automatically approved and the employee's leave balance will be deducted immediately.</span>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ApplyLeaveOnBehalf;