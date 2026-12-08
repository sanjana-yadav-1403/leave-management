import api from './api';

// Get pending leave requests
export const getPendingLeaves = async () => {
  try {
    const response = await api.get('/manager/pending-leaves');
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch pending leaves'
    };
  }
};

// Approve leave
export const approveLeave = async (leaveId, comment) => {
  try {
    const response = await api.post(`/manager/leaves/${leaveId}/approve`, { comment });
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to approve leave'
    };
  }
};

// Reject leave
export const rejectLeave = async (leaveId, comment) => {
  try {
    const response = await api.post(`/manager/leaves/${leaveId}/reject`, { comment });
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to reject leave'
    };
  }
};

// Get all leaves (with optional status filter)
export const getAllLeaves = async (status) => {
  try {
    const url = status ? `/manager/leaves?status=${status}` : '/manager/leaves';
    const response = await api.get(url);
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch leaves'
    };
  }
};

// Get team members
export const getTeamMembers = async () => {
  try {
    const response = await api.get('/manager/team');
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch team members'
    };
  }
};

// Get leave details by ID
export const getLeaveById = async (id) => {
  try {
    const response = await api.get(`/manager/leaves/${id}`);
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch leave details'
    };
  }
};