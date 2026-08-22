import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('blitzcode_token'));
  const [loading, setLoading] = useState(true);

  const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  axios.defaults.baseURL = apiURL;

  useEffect(() => {
    const initializeAuth = async () => {
      if (token) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        try {
          const response = await axios.get('/auth/me');
          setUser(response.data);
        } catch (error) {
          console.error('[AUTH CONTEXT ERROR] Cached token session was invalid or expired:');
          console.error(error.message);
          logout();
        }
      } else {
        delete axios.defaults.headers.common['Authorization'];
      }
      setLoading(false);
    };

    initializeAuth();
  }, [token]);

  const registerUser = async (username, email, password, adminKey) => {
    try {
      setLoading(true);
      const response = await axios.post('/auth/register', { username, email, password, adminKey });
      
      const { token: receivedToken, user: receivedUser } = response.data;
      localStorage.setItem('blitzcode_token', receivedToken);
      setToken(receivedToken);
      setUser(receivedUser);
      return { success: true };
    } catch (error) {
      console.error(error.response?.data?.error || error.message);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Registration failed. Try again.' 
      };
    } finally {
      setLoading(false);
    }
  };

  const loginUser = async (email, password) => {
    try {
      setLoading(true);
      const response = await axios.post('/auth/login', { email, password });
      
      const { token: receivedToken, user: receivedUser } = response.data;
      localStorage.setItem('blitzcode_token', receivedToken);
      setToken(receivedToken);
      setUser(receivedUser);
      return { success: true, user: receivedUser };
    } catch (error) {
      console.error(error.response?.data?.error || error.message);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Invalid identifier or password combination.' 
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('blitzcode_token');
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common['Authorization'];
  };

  const value = {
    user,
    token,
    loading,
    registerUser,
    loginUser,
    logout,
    isAuthenticated: !!user
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
