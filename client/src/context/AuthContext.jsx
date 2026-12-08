import { createContext, useState, useEffect } from 'react';
import api from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if user is logged in on mount
  useEffect(() => {
    try {
      const token = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');

      if (token && savedUser && savedUser !== 'undefined' && savedUser !== 'null') {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
      }
    } catch (error) {
      console.error('Failed to parse user data:', error);
      // Clear corrupted data
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  }, []);

  // Login function - UPDATED FOR 2FA
  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      
      // Check if 2FA is required
      if (response.data.data?.require2FA) {
        return { 
          success: true,
          require2FA: true,
          email: email
        };
      }
      
      // Normal login (no 2FA)
      const { token, user } = response.data.data;
      
      // Validate before saving
      if (!token || !user) {
        return {
          success: false,
          message: 'Invalid response from server'
        };
      }
      
      // Save to localStorage
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      // Update state
      setUser(user);
      
      return { success: true, require2FA: false };
    } catch (error) {
      // Clear any corrupted data on error
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed'
      };
    }
  };

  // Function to complete login after 2FA verification
  const complete2FALogin = (token, userData) => {
    if (!token || !userData) {
      console.error('Invalid token or user data');
      return;
    }
    
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  // Logout function
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const value = {
    user,
    login,
    logout,
    loading,
    isAuthenticated: !!user,
    complete2FALogin
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};