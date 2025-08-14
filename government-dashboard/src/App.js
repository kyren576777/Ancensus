/**
 * Government Dashboard - Main App Component
 * Comprehensive dashboard for government officials
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import toast, { Toaster } from 'react-hot-toast';

// Components
import Sidebar from './components/Layout/Sidebar';
import Header from './components/Layout/Header';
import LoadingSpinner from './components/Common/LoadingSpinner';

// Pages
import Dashboard from './pages/Dashboard';
import CensusManagement from './pages/CensusManagement';
import PolicyManagement from './pages/PolicyManagement';
import Analytics from './pages/Analytics';
import Reports from './pages/Reports';
import RealTimeData from './pages/RealTimeData';
import UserManagement from './pages/UserManagement';
import Settings from './pages/Settings';
import Login from './pages/Login';

// Context
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { SocketProvider } from './context/SocketContext';

// Styles
import './App.css';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <LoadingSpinner />;
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

// Main Layout Component
const MainLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { user } = useAuth();
  
  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header 
          user={user} 
          onSidebarToggle={() => setSidebarOpen(!sidebarOpen)}
        />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

// App Component
function App() {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Initialize socket connection
    const newSocket = io(process.env.REACT_APP_GOVERNMENT_SERVICE_URL || 'http://localhost:6000', {
      autoConnect: false
    });

    newSocket.on('connect', () => {
      setIsConnected(true);
      toast.success('Connected to real-time updates');
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
      toast.error('Disconnected from real-time updates');
    });

    newSocket.on('census-upload', (data) => {
      toast.success(`New census data uploaded: ${data.files} files`);
    });

    newSocket.on('policy-created', (data) => {
      toast.success(`New policy created: ${data.title}`);
    });

    newSocket.on('policy-approved', (data) => {
      toast.success(`Policy approved: ${data.policyId}`);
    });

    newSocket.on('data-alert', (data) => {
      toast.error(`Data Alert: ${data.condition.message}`);
    });

    newSocket.on('stream-update', (data) => {
      // Handle real-time data stream updates
      console.log('Stream update:', data);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  return (
    <AuthProvider>
      <SocketProvider socket={socket}>
        <DataProvider>
          <Router>
            <div className="App">
              <Toaster 
                position="top-right"
                toastOptions={{
                  duration: 4000,
                  style: {
                    background: '#363636',
                    color: '#fff',
                  },
                  success: {
                    duration: 3000,
                    theme: {
                      primary: '#4aed88',
                    },
                  },
                  error: {
                    duration: 5000,
                    theme: {
                      primary: '#ff6b6b',
                    },
                  },
                }}
              />
              
              {/* Connection Status Indicator */}
              <div className={`fixed top-0 right-0 z-50 m-4 px-3 py-1 rounded-full text-xs font-medium ${
                isConnected 
                  ? 'bg-green-100 text-green-800 border border-green-200' 
                  : 'bg-red-100 text-red-800 border border-red-200'
              }`}>
                {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
              </div>

              <Routes>
                {/* Public Routes */}
                <Route path="/login" element={<Login />} />
                
                {/* Protected Routes */}
                <Route path="/" element={
                  <ProtectedRoute>
                    <MainLayout>
                      <Dashboard />
                    </MainLayout>
                  </ProtectedRoute>
                } />
                
                <Route path="/dashboard" element={
                  <ProtectedRoute>
                    <MainLayout>
                      <Dashboard />
                    </MainLayout>
                  </ProtectedRoute>
                } />
                
                <Route path="/census" element={
                  <ProtectedRoute>
                    <MainLayout>
                      <CensusManagement />
                    </MainLayout>
                  </ProtectedRoute>
                } />
                
                <Route path="/policy" element={
                  <ProtectedRoute>
                    <MainLayout>
                      <PolicyManagement />
                    </MainLayout>
                  </ProtectedRoute>
                } />
                
                <Route path="/analytics" element={
                  <ProtectedRoute>
                    <MainLayout>
                      <Analytics />
                    </MainLayout>
                  </ProtectedRoute>
                } />
                
                <Route path="/reports" element={
                  <ProtectedRoute>
                    <MainLayout>
                      <Reports />
                    </MainLayout>
                  </ProtectedRoute>
                } />
                
                <Route path="/realtime" element={
                  <ProtectedRoute>
                    <MainLayout>
                      <RealTimeData />
                    </MainLayout>
                  </ProtectedRoute>
                } />
                
                <Route path="/users" element={
                  <ProtectedRoute>
                    <MainLayout>
                      <UserManagement />
                    </MainLayout>
                  </ProtectedRoute>
                } />
                
                <Route path="/settings" element={
                  <ProtectedRoute>
                    <MainLayout>
                      <Settings />
                    </MainLayout>
                  </ProtectedRoute>
                } />
                
                {/* Catch all route */}
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </div>
          </Router>
        </DataProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
