import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService, addressService } from '../services/api';

const UserContext = createContext(null);

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addresses, setAddresses] = useState([]);

  useEffect(() => {
    const initializeUser = async () => {
      try {
        const storedUser = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        
        if (storedUser && token) {
          setUser(JSON.parse(storedUser));
          
          // Fetch addresses from backend
          try {
            const response = await addressService.getAddresses();
            if (response.success) {
              setAddresses(response.data);
            }
          } catch (error) {
            console.error('Error fetching addresses:', error);
          }
        }
      } catch (error) {
        console.error('Error initializing user:', error);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      } finally {
        setLoading(false);
      }
    };

    initializeUser();
  }, []);

  const loginUser = async (userData, token) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', token);
    
    // Fetch addresses after login
    try {
      const response = await addressService.getAddresses();
      if (response.success) {
        setAddresses(response.data);
      }
    } catch (error) {
      console.error('Error fetching addresses:', error);
    }
  };

  const logoutUser = () => {
    console.log('Logging out user...');
    setUser(null);
    setAddresses([]);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    authService.logout();
    console.log('User logged out successfully');
  };

  const updateUser = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  // Address management with backend sync
  const addAddress = async (newAddress) => {
    try {
      const response = await addressService.addAddress(newAddress);
      if (response.success) {
        setAddresses(response.data);
      }
      return response;
    } catch (error) {
      console.error('Error adding address:', error);
      throw error;
    }
  };

  const updateAddress = async (addressId, updatedAddress) => {
    try {
      const response = await addressService.updateAddress(addressId, updatedAddress);
      if (response.success) {
        setAddresses(response.data);
      }
      return response;
    } catch (error) {
      console.error('Error updating address:', error);
      throw error;
    }
  };

  const deleteAddress = async (addressId) => {
    try {
      const response = await addressService.deleteAddress(addressId);
      if (response.success) {
        setAddresses(response.data);
      }
      return response;
    } catch (error) {
      console.error('Error deleting address:', error);
      throw error;
    }
  };

  return (
    <UserContext.Provider value={{ 
      user, 
      loading,
      setUser, 
      loginUser, 
      logoutUser, 
      updateUser,
      addresses,
      addAddress,
      updateAddress,
      deleteAddress
    }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within UserProvider');
  }
  return context;
};

export default UserContext;
