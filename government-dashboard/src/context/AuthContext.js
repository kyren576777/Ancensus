/**
 * Authentication Context for Government Dashboard
 * Handles government user authentication and authorization
 */

import React, { createContext, useContext, useReducer, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

// Initial state
const initialState = {
  user: null,
  token: null,
  loading: true,
  error: null,
  permissions: {},
  department: null,
  region: null,
  role: null
};

// Action types
const AUTH_ACTIONS = {
  LOGIN_START: 'LOGIN_START',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAILURE: 'LOGIN_FAILURE',
  LOGOUT: 'LOGOUT',
  SET_LOADING: 'SET_LOADING',
  UPDATE_USER: 'UPDATE_USER',
  CLEAR_ERROR: 'CLEAR_ERROR'
};

// Reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_ACTIONS.LOGIN_START:
      return {
        ...state,
        loading: true,
        error: null
      };
    
    case AUTH_ACTIONS.LOGIN_SUCCESS:
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        permissions: action.payload.permissions,
        department: action.payload.user.department,
        region: action.payload.user.region,
        role: action.payload.user.role,
        loading: false,
        error: null
      };
    
    case AUTH_ACTIONS.LOGIN_FAILURE:
      return {
        ...state,
        user: null,
        token: null,
        permissions: {},
        department: null,
        region: null,
        role: null,
        loading: false,
        error: action.payload
      };
    
    case AUTH_ACTIONS.LOGOUT:
      return {
        ...initialState,
        loading: false
      };
    
    case AUTH_ACTIONS.SET_LOADING:
      return {
        ...state,
        loading: action.payload
      };
    
    case AUTH_ACTIONS.UPDATE_USER:
      return {
        ...state,
        user: { ...state.user, ...action.payload }
      };
    
    case AUTH_ACTIONS.CLEAR_ERROR:
      return {
        ...state,
        error: null
      };
    
    default:
      return state;
  }
};

// Create context
const AuthContext = createContext();

// API base URL
const API_BASE_URL = process.env.REACT_APP_GOVERNMENT_SERVICE_URL || 'http://localhost:6000';

// Configure axios defaults
axios.defaults.baseURL = API_BASE_URL;

// Auth Provider Component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Set up axios interceptors
  useEffect(() => {
    // Request interceptor to add auth token
    const requestInterceptor = axios.interceptors.request.use(
      (config) => {
        if (state.token) {
          config.headers.Authorization = `Bearer ${state.token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle auth errors
    const responseInterceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expired or invalid
          logout();
          toast.error('Session expired. Please login again.');
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.request.eject(requestInterceptor);
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, [state.token]);

  // Check for existing token on mount
  useEffect(() => {
    const checkAuthStatus = async () => {
      const token = localStorage.getItem('gov_auth_token');
      const userData = localStorage.getItem('gov_user_data');

      if (token && userData) {
        try {
          const user = JSON.parse(userData);
          
          // Verify token with server
          const response = await axios.get('/api/gov/auth/verify', {
            headers: { Authorization: `Bearer ${token}` }
          });

          if (response.data.valid) {
            dispatch({
              type: AUTH_ACTIONS.LOGIN_SUCCESS,
              payload: {
                user: response.data.user,
                token,
                permissions: response.data.permissions
              }
            });
          } else {
            // Invalid token, clear storage
            localStorage.removeItem('gov_auth_token');
            localStorage.removeItem('gov_user_data');
            dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
          }
        } catch (error) {
          console.error('Auth verification failed:', error);
          localStorage.removeItem('gov_auth_token');
          localStorage.removeItem('gov_user_data');
          dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
        }
      } else {
        dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
      }
    };

    checkAuthStatus();
  }, []);

  // Login function
  const login = async (credentials) => {
    dispatch({ type: AUTH_ACTIONS.LOGIN_START });

    try {
      const response = await axios.post('/api/gov/auth/login', credentials);
      
      const { user, token, permissions } = response.data;

      // Store in localStorage
      localStorage.setItem('gov_auth_token', token);
      localStorage.setItem('gov_user_data', JSON.stringify(user));

      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: { user, token, permissions }
      });

      toast.success(`Welcome back, ${user.name}!`);
      return { success: true };

    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Login failed';
      
      dispatch({
        type: AUTH_ACTIONS.LOGIN_FAILURE,
        payload: errorMessage
      });

      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Logout function
  const logout = async () => {
    try {
      // Notify server about logout
      if (state.token) {
        await axios.post('/api/gov/auth/logout');
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear local storage
      localStorage.removeItem('gov_auth_token');
      localStorage.removeItem('gov_user_data');

      dispatch({ type: AUTH_ACTIONS.LOGOUT });
      toast.success('Logged out successfully');
    }
  };

  // Update user profile
  const updateProfile = async (updates) => {
    try {
      const response = await axios.put('/api/gov/auth/profile', updates);
      
      const updatedUser = response.data.user;
      
      // Update localStorage
      localStorage.setItem('gov_user_data', JSON.stringify(updatedUser));
      
      dispatch({
        type: AUTH_ACTIONS.UPDATE_USER,
        payload: updatedUser
      });

      toast.success('Profile updated successfully');
      return { success: true };

    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Profile update failed';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Change password
  const changePassword = async (passwordData) => {
    try {
      await axios.put('/api/gov/auth/change-password', passwordData);
      toast.success('Password changed successfully');
      return { success: true };

    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Password change failed';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Check permission
  const hasPermission = (permission) => {
    if (!state.permissions || !state.permissions.permissions) {
      return false;
    }
    return state.permissions.permissions.includes(permission);
  };

  // Check department access
  const hasDepartmentAccess = (department) => {
    if (!state.permissions || !state.permissions.departments) {
      return false;
    }
    
    // Super admin and ministry head can access all departments
    if (state.role === 'super_admin' || state.role === 'ministry_head') {
      return true;
    }
    
    return state.permissions.departments.includes(department) || 
           state.department === department;
  };

  // Check data access level
  const hasDataAccess = (level) => {
    if (!state.permissions) {
      return false;
    }

    switch (level) {
      case 'all':
        return state.permissions.canAccessAllData;
      case 'sensitive':
        return state.permissions.canViewSensitiveData;
      case 'export':
        return state.permissions.canExportData;
      default:
        return false;
    }
  };

  // Get user's access level
  const getAccessLevel = () => {
    const levels = {
      'super_admin': 10,
      'ministry_head': 9,
      'department_head': 8,
      'senior_officer': 6,
      'officer': 4,
      'data_analyst': 3,
      'field_worker': 1
    };
    
    return levels[state.role] || 0;
  };

  // Clear error
  const clearError = () => {
    dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });
  };

  // Request password reset
  const requestPasswordReset = async (email) => {
    try {
      await axios.post('/api/gov/auth/forgot-password', { email });
      toast.success('Password reset instructions sent to your email');
      return { success: true };

    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Password reset request failed';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Reset password with token
  const resetPassword = async (token, newPassword) => {
    try {
      await axios.post('/api/gov/auth/reset-password', {
        token,
        password: newPassword
      });
      
      toast.success('Password reset successfully');
      return { success: true };

    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Password reset failed';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Context value
  const value = {
    // State
    user: state.user,
    token: state.token,
    loading: state.loading,
    error: state.error,
    permissions: state.permissions,
    department: state.department,
    region: state.region,
    role: state.role,
    
    // Actions
    login,
    logout,
    updateProfile,
    changePassword,
    requestPasswordReset,
    resetPassword,
    clearError,
    
    // Permission checks
    hasPermission,
    hasDepartmentAccess,
    hasDataAccess,
    getAccessLevel,
    
    // Computed values
    isAuthenticated: !!state.user,
    isAdmin: state.role === 'super_admin',
    isMinistryHead: state.role === 'ministry_head',
    isDepartmentHead: state.role === 'department_head',
    canManageUsers: state.permissions?.canManageUsers || false,
    canExportData: state.permissions?.canExportData || false,
    canViewSensitiveData: state.permissions?.canViewSensitiveData || false
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
};

// HOC for protected components
export const withAuth = (Component) => {
  return function AuthenticatedComponent(props) {
    const { isAuthenticated, loading } = useAuth();
    
    if (loading) {
      return <div>Loading...</div>;
    }
    
    if (!isAuthenticated) {
      return <div>Access denied. Please login.</div>;
    }
    
    return <Component {...props} />;
  };
};

// HOC for role-based access
export const withRole = (allowedRoles) => (Component) => {
  return function RoleProtectedComponent(props) {
    const { role, loading } = useAuth();
    
    if (loading) {
      return <div>Loading...</div>;
    }
    
    if (!allowedRoles.includes(role)) {
      return <div>Access denied. Insufficient permissions.</div>;
    }
    
    return <Component {...props} />;
  };
};

export default AuthContext;
