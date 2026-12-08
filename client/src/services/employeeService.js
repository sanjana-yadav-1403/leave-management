import api from './api';

// Get employee dashboard data
export const getDashboard = async () => {
  try {
    const response = await api.get('/employee/dashboard');
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch dashboard data'
    };
  }
};

// Get leave balance
export const getLeaveBalance = async () => {
  try {
    const response = await api.get('/employee/leave-balance');
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch leave balance'
    };
  }
};

// GET LEAVE TYPES (Dynamic)
export const getLeaveTypes = async () => {
  try {
    const response = await api.get('/employee/leave-types');
    return { success: true, data: response.data.data };
  } catch (error) {
    console.error('Get Leave Types Error:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch leave types'
    };
  }
};

// UPDATE the applyLeave function to use leaveTypeId instead of leaveType
export const applyLeave = async (formData) => {
  try {
    const response = await api.post('/employee/apply-leave', {
      leaveTypeId: formData.leaveTypeId,
      fromDate: formData.fromDate,
      toDate: formData.toDate,
      reason: formData.reason
    });
    return {success: true, data: response.data.data};
  } catch (error) {
    console.error('Apply Leave Error:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to apply for leave'
    };
  }
};

// Keep other functions like getDashboard, getLeaveHistory, etc.

// Get leave history
export const getLeaveHistory = async () => {
  try {
    const response = await api.get('/employee/leave-history');
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch leave history'
    };
  }
};

// Get leave by ID
export const getLeaveById = async (id) => {
  try {
    const response = await api.get(`/employee/leaves/${id}`);
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch leave details'
    };
  }
};

//Get Employee Profile
export const getProfile = async () => {
  try{
    const response = await api.get('/employee/profile');
    return {success: true, data: response.data.data};
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch employee profile details'
    };
  }
};

//Update Employee Profile
export const updateProfile = async (profileData) => {
  try {
    const response = await api.put('/employee/profile', profileData);
    return {success: true, data: response.data.data};
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to update employee profile details'
    };
  }
};


