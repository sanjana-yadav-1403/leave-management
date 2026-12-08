import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { addEmployee, getAllManagers } from '../../services/companyAdminService';
import { ShieldUser, User } from 'lucide-react';

const AddEmployee = () => {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    role: 'employee',
    managerId: ''
  });

  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingManagers, setLoadingManagers] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchManagers();
  }, []);

  const fetchManagers = async () => {
    setLoadingManagers(true);
    const result = await getAllManagers();
    
    if (result.success) {
      setManagers(result.data.managers);
    }
    setLoadingManagers(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    setFormData({
      ...formData,
      [name]: value
    });

    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validation
    if (!formData.email || !formData.password || !formData.fullName || !formData.role) {
      setError('All fields are required');
      setLoading(false);
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    // Password validation
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      setLoading(false);
      return;
    }

    // Manager required for employee role
    if (formData.role === 'employee' && !formData.managerId) {
      setError('Please select a manager for the employee');
      setLoading(false);
      return;
    }

    const result = await addEmployee(formData);

    if (result.success) {
      setSuccess(true);
      setFormData({
        email: '',
        password: '',
        fullName: '',
        role: 'employee',
        managerId: ''
      });
      
      // Redirect after 2 seconds
      setTimeout(() => {
        navigate('/company-admin');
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
          <h3 className="text-2xl font-bold text-green-600 mb-2">
            {formData.role === 'manager' ? 'Manager' : 'Employee'} Added Successfully!
          </h3>
          <p className="text-gray-600 mb-4">Redirecting to employees list...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800">Add New Employee/Manager</h2>
          <p className="text-sm text-gray-600 mt-1">
            Create a new employee or manager account
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Role Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Role <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: 'employee' })}
                className={`p-4 border-2 rounded-lg text-left transition ${
                  formData.role === 'employee'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <User color='blue' className ="mb-2" size={34}/>
                <div className="font-semibold">Employee</div>
                <div className="text-xs text-gray-600">Regular team member</div>
              </button>
              
              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: 'manager' })}
                className={`p-4 border-2 rounded-lg text-left transition ${
                  formData.role === 'manager'
                    ? 'border-purple-600 bg-purple-50'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <ShieldUser color='purple' size={34} className='mb-2'/>
                <div className="font-semibold">Manager</div>
                <div className="text-xs text-gray-600">Team leader</div>
              </button>
            </div>
          </div>

          {/* Personal Details */}
          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-4">Personal Details</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your full name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., yourName@company.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Minimum 6 characters"
                />
                <p className="text-xs text-gray-500 mt-1">
                  This password will be used for login
                </p>
              </div>
            </div>
          </div>

          {/* Manager Assignment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {formData.role === 'employee' ? (
                <>Assign Manager <span className="text-red-500">*</span></>
              ) : (
                <>Reporting Manager (Optional)</>
              )}
            </label>
            
            {loadingManagers ? (
              <div className="text-sm text-gray-600">Loading managers...</div>
            ) : managers.length === 0 ? (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  {formData.role === 'employee' ? (
                    <>⚠️ No managers available. Please create a manager first before adding employees.</>
                  ) : (
                    <>ℹ️ No managers available yet. This manager won't report to anyone.</>
                  )}
                </p>
              </div>
            ) : (
              <>
                <select
                  name="managerId"
                  value={formData.managerId}
                  onChange={handleChange}
                  required={formData.role === 'employee'}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">
                    {formData.role === 'employee' ? 'Select a manager' : 'Select reporting manager (optional)'}
                  </option>
                  {managers.map((manager) => (
                    <option key={manager.id} value={manager.id}>
                      {manager.fullName} ({manager.email})
                    </option>
                  ))}
                </select>
                {formData.role === 'manager' && (
                  <p className="text-xs text-gray-500 mt-1">
                    If this manager reports to another manager, select them here
                  </p>
                )}
              </>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              disabled={loading || (formData.role === 'employee' && managers.length === 0)}
              className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Adding...' : `Add ${formData.role === 'manager' ? 'Manager' : 'Employee'}`}
            </button>
            
            <button
              type="button"
              onClick={() => navigate('/company-admin')}
              className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 transition duration-200 font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddEmployee;