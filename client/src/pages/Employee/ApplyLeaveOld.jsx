import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { applyLeave } from '../../services/employeeService';

const ApplyLeaveOld = () => {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    leaveType: 'Casual Leave',
    fromDate: '',
    toDate: '',
    reason: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Get today's date in YYYY-MM-DD format
  const today = new Date().toISOString().split('T')[0];

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const calculateDays = () => {
    if (formData.fromDate && formData.toDate) {
      const from = new Date(formData.fromDate);
      const to = new Date(formData.toDate);
      const diffTime = Math.abs(to - from);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      return diffDays;
    }
    return 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validation
    if (!formData.leaveType || !formData.fromDate || !formData.toDate || !formData.reason) {
      setError('All fields are required');
      setLoading(false);
      return;
    }

    // Date validation
    const from = new Date(formData.fromDate);
    const to = new Date(formData.toDate);
    
    if (to < from) {
      setError('End date cannot be before start date');
      setLoading(false);
      return;
    }

    if (formData.reason.trim().length < 10) {
      setError('Please provide a detailed reason (at least 10 characters)');
      setLoading(false);
      return;
    }

    const result = await applyLeave(formData);

    if (result.success) {
      setSuccess(true);
      setTimeout(() => {
        navigate('/employee/history');
      }, 2000);
    } else {
      setError(result.message);
    }
    
    setLoading(false);
  };

  if (success) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-8">
          <div className="text-6xl mb-4">✅</div>
          <h3 className="text-2xl font-bold text-green-600 mb-2">Leave Applied Successfully!</h3>
          <p className="text-gray-600 mb-4">Your manager will review your request</p>
          <p className="text-sm text-gray-500">Redirecting to leave history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800">Apply for Leave</h2>
          <p className="text-sm text-gray-600 mt-1">
            Submit your leave request for manager approval
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Leave Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Leave Type <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, leaveType: 'Casual Leave' })}
                className={`p-4 border-2 rounded-lg text-center transition ${
                  formData.leaveType === 'Casual Leave'
                    ? 'border-green-600 bg-green-50'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <div className="text-2xl mb-1">🌴</div>
                <div className="text-sm font-semibold">Casual</div>
              </button>
              
              <button
                type="button"
                onClick={() => setFormData({ ...formData, leaveType: 'Sick Leave' })}
                className={`p-4 border-2 rounded-lg text-center transition ${
                  formData.leaveType === 'Sick Leave'
                    ? 'border-yellow-600 bg-yellow-50'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <div className="text-2xl mb-1">🤒</div>
                <div className="text-sm font-semibold">Sick</div>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, leaveType: 'Earn Leave' })}
                className={`p-4 border-2 rounded-lg text-center transition ${
                  formData.leaveType === 'Earn Leave'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <div className="text-2xl mb-1">💼</div>
                <div className="text-sm font-semibold">Earn</div>
              </button>
            </div>
          </div>

          {/* Date Range */}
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
                min={today}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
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
                min={formData.fromDate || today}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Days Calculation */}
          {formData.fromDate && formData.toDate && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm font-medium text-blue-900">
                📅 Total Days: <span className="text-lg font-bold">{calculateDays()}</span>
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
              required
              rows="4"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Please provide a detailed reason for your leave..."
            ></textarea>
            <p className="text-xs text-gray-500 mt-1">
              Minimum 10 characters required
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Submitting...' : 'Submit Leave Request'}
            </button>
            
            <button
              type="button"
              onClick={() => navigate('/employee')}
              className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 transition duration-200 font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>

      {/* Info Box */}
      <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h4 className="font-semibold text-yellow-900 mb-2">ℹ️ Important Notes</h4>
        <ul className="text-sm text-yellow-800 space-y-1 ml-4 list-disc">
          <li>Leave request will be sent to your manager for approval</li>
          <li>You cannot apply for past dates</li>
          <li>Make sure you have sufficient leave balance</li>
          <li>You'll be notified once your leave is approved/rejected</li>
        </ul>
      </div>
    </div>
  );
};

export default ApplyLeaveOld;