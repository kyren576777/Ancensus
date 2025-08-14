/**
 * Phase 6 AR/VR Mobile Application - Main App Component
 * Features: AR/VR Integration, GPT-4 AI, Mobile Apps, Global Expansion
 */

import React, { useState, useEffect, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { XR, VRButton, ARButton, Controllers, Hands } from '@react-three/xr';
import toast, { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

// Import pages
import Home from './pages/Home';
import ARFamilyTree from './pages/ARFamilyTree';
import VRHeritageTour from './pages/VRHeritageTour';
import AIAssistant from './pages/AIAssistant';
import MobileSync from './pages/MobileSync';
import GlobalCollaboration from './pages/GlobalCollaboration';
import Settings from './pages/Settings';
import Login from './pages/Login';

// Import context providers
import { AuthProvider, useAuth } from './context/AuthContext';
import { XRProvider } from './context/XRContext';
import { AIProvider } from './context/AIContext';
import { CollaborationProvider } from './context/CollaborationContext';

// Import components
import LoadingSpinner from './components/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';
import XRCapabilityDetector from './components/XRCapabilityDetector';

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

// XR-Enhanced Route Component
const XRRoute = ({ children, xrMode = 'none' }) => {
  return (
    <div className="xr-container">
      {xrMode === 'vr' && <VRButton />}
      {xrMode === 'ar' && <ARButton />}
      <Canvas>
        <XR>
          <Controllers />
          <Hands />
          {children}
        </XR>
      </Canvas>
    </div>
  );
};

function App() {
  const [xrSupported, setXRSupported] = useState(false);
  const [deviceCapabilities, setDeviceCapabilities] = useState({});

  useEffect(() => {
    // Check XR capabilities
    checkXRSupport();
    detectDeviceCapabilities();
  }, []);

  const checkXRSupport = async () => {
    if ('xr' in navigator) {
      try {
        const vrSupported = await navigator.xr.isSessionSupported('immersive-vr');
        const arSupported = await navigator.xr.isSessionSupported('immersive-ar');
        setXRSupported(vrSupported || arSupported);
      } catch (error) {
        console.warn('XR not supported:', error);
        setXRSupported(false);
      }
    }
  };

  const detectDeviceCapabilities = () => {
    const capabilities = {
      isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),
      hasCamera: 'mediaDevices' in navigator && 'getUserMedia' in navigator.mediaDevices,
      hasGeolocation: 'geolocation' in navigator,
      hasDeviceOrientation: 'DeviceOrientationEvent' in window,
      hasWebGL: !!document.createElement('canvas').getContext('webgl'),
      hasWebXR: 'xr' in navigator,
      supportsAR: false,
      supportsVR: false
    };

    setDeviceCapabilities(capabilities);
  };

  return (
    <ErrorBoundary>
      <AuthProvider>
        <XRProvider>
          <AIProvider>
            <CollaborationProvider>
              <Router>
                <div className="app-container">
                  <Toaster 
                    position="top-right"
                    toastOptions={{
                      duration: 4000,
                      style: {
                        background: '#363636',
                        color: '#fff',
                      },
                    }}
                  />
                  
                  <XRCapabilityDetector 
                    onCapabilitiesDetected={setDeviceCapabilities}
                  />

                  <AnimatePresence mode="wait">
                    <Suspense fallback={<LoadingSpinner />}>
                      <Routes>
                        <Route path="/login" element={<Login />} />
                        
                        <Route path="/" element={
                          <ProtectedRoute>
                            <motion.div
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -20 }}
                              transition={{ duration: 0.3 }}
                            >
                              <Home deviceCapabilities={deviceCapabilities} />
                            </motion.div>
                          </ProtectedRoute>
                        } />

                        <Route path="/ar-family-tree" element={
                          <ProtectedRoute>
                            <XRRoute xrMode="ar">
                              <ARFamilyTree />
                            </XRRoute>
                          </ProtectedRoute>
                        } />

                        <Route path="/vr-heritage-tour" element={
                          <ProtectedRoute>
                            <XRRoute xrMode="vr">
                              <VRHeritageTour />
                            </XRRoute>
                          </ProtectedRoute>
                        } />

                        <Route path="/ai-assistant" element={
                          <ProtectedRoute>
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={{ duration: 0.2 }}
                            >
                              <AIAssistant />
                            </motion.div>
                          </ProtectedRoute>
                        } />

                        <Route path="/mobile-sync" element={
                          <ProtectedRoute>
                            <MobileSync deviceCapabilities={deviceCapabilities} />
                          </ProtectedRoute>
                        } />

                        <Route path="/collaboration" element={
                          <ProtectedRoute>
                            <GlobalCollaboration />
                          </ProtectedRoute>
                        } />

                        <Route path="/settings" element={
                          <ProtectedRoute>
                            <Settings />
                          </ProtectedRoute>
                        } />

                        <Route path="*" element={<Navigate to="/" replace />} />
                      </Routes>
                    </Suspense>
                  </AnimatePresence>
                </div>
              </Router>
            </CollaborationProvider>
          </AIProvider>
        </XRProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
