import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext();

const STORAGE_KEY_USER = 'farmer_currentUser';
const STORAGE_KEY_USERS = 'farmer_registeredUsers';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem(STORAGE_KEY_USER);
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      console.error('Failed to parse user from localStorage', e);
      return null;
    }
  });

  const [registeredUsers, setRegisteredUsers] = useState(() => {
    try {
      const savedUsers = localStorage.getItem(STORAGE_KEY_USERS);
      return savedUsers ? JSON.parse(savedUsers) : [];
    } catch (e) {
      console.error('Failed to parse registered users from localStorage', e);
      return [];
    }
  });

  const signup = ({ fullName, email, mobileNumber, password }) => {
    // Check if user already exists
    const normalizedEmail = email.trim().toLowerCase();
    const existingIndex = registeredUsers.findIndex(
      (u) => u.email.toLowerCase() === normalizedEmail
    );

    const newUser = {
      fullName: fullName.trim(),
      email: normalizedEmail,
      mobileNumber: mobileNumber.trim(),
      password, // In real backend this would be hashed
      joinedAt: new Date().toISOString()
    };

    let updatedList;
    if (existingIndex >= 0) {
      updatedList = [...registeredUsers];
      updatedList[existingIndex] = newUser;
    } else {
      updatedList = [...registeredUsers, newUser];
    }

    setRegisteredUsers(updatedList);
    try {
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(updatedList));
    } catch (e) {
      console.error('Failed to save registered users', e);
    }

    // Set current active session
    const sessionUser = {
      fullName: newUser.fullName,
      email: newUser.email,
      mobileNumber: newUser.mobileNumber
    };

    setUser(sessionUser);
    try {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(sessionUser));
    } catch (e) {
      console.error('Failed to save current user', e);
    }

    return { success: true, user: sessionUser };
  };

  const login = ({ email, password, _rememberMe = false }) => {
    const normalizedEmail = email.trim().toLowerCase();
    
    // Check registered users first
    const matched = registeredUsers.find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );

    // If matched, check password if set
    if (matched && matched.password && matched.password !== password) {
      return { success: false, message: 'Invalid password. Please check and try again.' };
    }

    // Create session user (from registered match or fallback)
    const sessionUser = matched
      ? { fullName: matched.fullName, email: matched.email, mobileNumber: matched.mobileNumber }
      : {
          fullName: normalizedEmail.split('@')[0],
          email: normalizedEmail,
          mobileNumber: ''
        };

    setUser(sessionUser);
    try {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(sessionUser));
    } catch (e) {
      console.error('Failed to save current user', e);
    }

    return { success: true, user: sessionUser };
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY_USER);
    } catch (e) {
      console.error('Failed to remove current user', e);
    }
  };

  const isAuthenticated = Boolean(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        signup,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
