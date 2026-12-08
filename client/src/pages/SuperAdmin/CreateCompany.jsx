import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createCompany } from '../../services/superAdminService';
import { Plus, Trash2 } from 'lucide-react';

const CreateCompany = () => {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    companyName: '',
    adminEmail: '',
    adminPassword: '',
    adminFullName: ''
  });

  const [leaveTypes, setLeaveTypes] = useState([
    { name: 'Casual Leave', defaultDays: 8 },
    { name: 'Sick Leave', defaultDays: 8 },
    { name: 'Earn Leave', defaultDays: 4 }
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleLeaveTypeChange = (index, field, value) => {
    const updatedLeaveTypes = [...leaveTypes];
    updatedLeaveTypes[index][field] = value;
    setLeaveTypes(updatedLeaveTypes);
    setError('');
  };

  const addLeaveType = () => {
    setLeaveTypes([...leaveTypes, { name: '', defaultDays: 0 }]);
  };

  const removeLeaveType = (index) => {
    if (leaveTypes.length > 1) {
      const updatedLeaveTypes = leaveTypes.filter((_, i) => i !== index);
      setLeaveTypes(updatedLeaveTypes);
    } else {
      setError('At least one leave type is required');
    }
  };

  const validateLeaveTypes = () => {
    for (let i = 0; i < leaveTypes.length; i++) {
      const lt = leaveTypes[i];
      
      if (!lt.name || !lt.name.trim()) {
        setError(`Leave type ${i + 1}: Name is required`);
        return false;
      }
      
      if (!lt.defaultDays || lt.defaultDays < 0) {
        setError(`Leave type ${i + 1}: Default days must be a positive number`);
        return false;
      }

      // Check for duplicate names
      const duplicates = leaveTypes.filter(
        (type, idx) => idx !== i && type.name.trim().toLowerCase() === lt.name.trim().toLowerCase()
      );
      
      if (duplicates.length > 0) {
        setError(`Leave type "${lt.name}" is duplicated. Each leave type must have a unique name.`);
        return false;
      }
    }
    
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Basic validation
    if (!formData.companyName || !formData.adminEmail || !formData.adminPassword || !formData.adminFullName) {
      setError('All company and admin fields are required');
      setLoading(false);
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.adminEmail)) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    // Password validation
    if (formData.adminPassword.length < 6) {
      setError('Password must be at least 6 characters long');
      setLoading(false);
      return;
    }

    // Validate leave types
    if (!validateLeaveTypes()) {
      setLoading(false);
      return;
    }

    // Prepare data for API
    const payload = {
      ...formData,
      leaveTypes: leaveTypes.map(lt => ({
        name: lt.name.trim(),
        defaultDays: parseInt(lt.defaultDays)
      }))
    };

    const result = await createCompany(payload);

    if (result.success) {
      setSuccess(true);
      
      // Redirect after 2 seconds
      setTimeout(() => {
        navigate('/super-admin');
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
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-2xl font-bold text-green-600 mb-2">Company Created Successfully!</h3>
          <p className="text-gray-600 mb-4">Redirecting to companies list...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800">Create New Company</h2>
          <p className="text-sm text-gray-600 mt-1">
            Add a new company, create an admin account, and configure leave types
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Company Details Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-4">Company Details</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="companyName"
                value={formData.companyName}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., SoftServ Solutions Pvt Ltd"
              />
            </div>
          </div>

          {/* Admin Details Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-4">Admin Account Details</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admin Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="adminFullName"
                  value={formData.adminFullName}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Sanjana Yadav"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admin Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="adminEmail"
                  value={formData.adminEmail}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., admin@techsolutions.com"
                />
                <p className="text-xs text-gray-500 mt-1">
                  This will be used to login to the admin account
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admin Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  name="adminPassword"
                  value={formData.adminPassword}
                  onChange={handleChange}
                  required
                  minLength={6}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Minimum 6 characters"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Must be at least 6 characters long
                </p>
              </div>
            </div>
          </div>

          {/* Leave Types Section */}
          <div>
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-700">Leave Types Configuration</h3>
                <p className="text-sm text-gray-600 mt-1">
                  Define leave types and their default allocations for this company
                </p>
              </div>
              <button
                type="button"
                onClick={addLeaveType}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition duration-200 text-sm font-medium"
              >
                <Plus size={16} />
                Add Leave Type
              </button>
            </div>

            <div className="space-y-3">
              {leaveTypes.map((leaveType, index) => (
                <div key={index} className="flex gap-3 items-start p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Leave Type Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={leaveType.name}
                      onChange={(e) => handleLeaveTypeChange(index, 'name', e.target.value)}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., Casual Leave, Sick Leave, etc."
                    />
                  </div>

                  <div className="w-48">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Default Days <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={leaveType.defaultDays}
                      onChange={(e) => handleLeaveTypeChange(index, 'defaultDays', e.target.value)}
                      required
                      min="0"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="0"
                    />
                  </div>

                  <div className="pt-8">
                    <button
                      type="button"
                      onClick={() => removeLeaveType(index)}
                      disabled={leaveTypes.length === 1}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Remove leave type"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Note:</strong> These leave types will be assigned to all employees in this company. 
                Each employee will receive the specified default days for each leave type.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-4 border-t border-gray-200">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating Company...' : 'Create Company'}
            </button>
            
            <button
              type="button"
              onClick={() => navigate('/super-admin')}
              disabled={loading}
              className="flex-1 bg-gray-200 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-300 transition duration-200 font-medium disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateCompany;