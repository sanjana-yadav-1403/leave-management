import api from './api';

// Add new employee or manager
export const addEmployee = async (employeeData) => {
  try {
    const response = await api.post('/company-admin/add-employee', employeeData);
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to add employee'
    };
  }
};

// Get all employees
export const getAllEmployees = async () => {
  try{
    const response = await api.get('/company-admin/employees');
    return {success: true, data: response.data.data};
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch employees'
    };
  }
};

// Get Active Employees ONLY (for ApplyLeaveOnBehalf)
export const getActiveEmployees = async () => {
  try {
    const response = await api.get('/company-admin/employees/active');
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch active employees'
    };
  }
};

// Get all managers (for dropdown)
export const getAllManagers = async () => {
  try {
    const response = await api.get('/company-admin/managers');
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch managers'
    };
  }
};

// Get employee by ID
export const getEmployeeById = async (id) => {
  try {
    const response = await api.get(`/company-admin/employees/${id}`);
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch employee details'
    };
  }
};

// Update employee
export const updateEmployee = async (id, updateData) => {
  try {
    const response = await api.put(`/company-admin/employees/${id}`, updateData);
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to update employee'
    };
  }
};

//Apply leave on behalf of employee
export const applyLeaveOnBehalf = async (leaveData) => {
  try {
    const response = await api.post('/company-admin/apply-leave-behalf', leaveData);
    return {
      success: true,
      data: response.data.data,
      message: response.data.message
    }
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to apply leave'
    };
  }
};

//Update Employee Profile
export const updateEmployeeProfile = async (employeeId, profileData) => {
  try {
    const response = await api.put(`/company-admin/employees/${employeeId}/profile`, profileData);
    return {
      success: true,
      data: response.data.data,
      message: response.data.message
    }
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to update employee profile'
    };
  }
};

// Delete employee (Company Admin)
export const deleteEmployee = async (employeeId) => {
  try {
    const response = await api.delete(`/company-admin/employees/${employeeId}`);
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to delete employee'
    };
  }
};