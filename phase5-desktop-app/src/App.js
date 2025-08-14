/**
 * Phase 5 Desktop Web Application - Main App Component
 * Advanced analytics, blockchain integration, voice interface, satellite & IoT data processing
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';

// Import pages
import Home from './pages/Home';
import AdvancedAnalytics from './pages/AdvancedAnalytics';
import BlockchainIntegration from './pages/BlockchainIntegration';
import VoiceInterface from './pages/VoiceInterface';
import SatelliteData from './pages/SatelliteData';
import IoTDataProcessing from './pages/IoTDataProcessing';
import SecurityCompliance from './pages/SecurityCompliance';
import Settings from './pages/Settings';
import Login from './pages/Login';

// Import context
import { AuthProvider, useAuth } from './context/AuthContext';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          } />
          <Route path="/analytics" element={
            <ProtectedRoute>
              <AdvancedAnalytics />
            </ProtectedRoute>
          } />
          <Route path="/blockchain" element={
            <ProtectedRoute>
              <BlockchainIntegration />
            </ProtectedRoute>
          } />
          <Route path="/voice" element={
            <ProtectedRoute>
              <VoiceInterface />
            </ProtectedRoute>
          } />
          <Route path="/satellite" element={
            <ProtectedRoute>
              <SatelliteData />
            </ProtectedRoute>
          } />
          <Route path="/iot" element={
            <ProtectedRoute>
              <IoTDataProcessing />
            </ProtectedRoute>
          } />
          <Route path="/security" element={
            <ProtectedRoute>
              <SecurityCompliance />
            </ProtectedRoute>
          } />
          <Route path="/settings" element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
