import api from './api';

// Create new company with admin
export const createCompany = async (companyData) => {
  try {
    const response = await api.post('/super-admin/create-company', companyData);
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to create company'
    };
  }
};

// Get all companies
export const getAllCompanies = async () => {
  try {
    const response = await api.get('/super-admin/companies');
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch companies'
    };
  }
};

// Get company by ID
export const getCompanyById = async (id) => {
  try {
    const response = await api.get(`/super-admin/companies/${id}`);
    return { success: true, data: response.data.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch company details'
    };
  }
};