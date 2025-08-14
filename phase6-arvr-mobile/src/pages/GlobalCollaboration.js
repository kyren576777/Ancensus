/**
 * Global Collaboration - Real-time Multi-user Family Tree Editing
 * Features: Live editing, conflict resolution, global family connections
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import io from 'socket.io-client';
import axios from 'axios';
import toast from 'react-hot-toast';

const GlobalCollaboration = () => {
  const [collaborators, setCollaborators] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);
  const [familyTree, setFamilyTree] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [conflicts, setConflicts] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [globalConnections, setGlobalConnections] = useState([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  
  const socketRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    initializeCollaboration();
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const initializeCollaboration = async () => {
    try {
      // Initialize WebSocket connection
      socketRef.current = io('/collaboration', {
        auth: {
          token: localStorage.getItem('token')
        }
      });

      // Set up socket event listeners
      setupSocketListeners();

      // Load family tree data
      await loadFamilyTreeData();

      // Load collaborators
      await loadCollaborators();

      // Load global connections
      await loadGlobalConnections();

    } catch (error) {
      console.error('Error initializing collaboration:', error);
      toast.error('Failed to initialize collaboration features');
    }
  };

  const setupSocketListeners = () => {
    const socket = socketRef.current;

    // User joined/left events
    socket.on('user-joined', (user) => {
      setActiveUsers(prev => [...prev, user]);
      toast.success(`${user.name} joined the collaboration`);
    });

    socket.on('user-left', (userId) => {
      setActiveUsers(prev => prev.filter(user => user.id !== userId));
    });

    // Real-time editing events
    socket.on('node-updated', (data) => {
      handleRemoteNodeUpdate(data);
    });

    socket.on('node-selected', (data) => {
      handleRemoteNodeSelection(data);
    });

    // Conflict resolution events
    socket.on('conflict-detected', (conflict) => {
      setConflicts(prev => [...prev, conflict]);
      toast.error(`Conflict detected: ${conflict.description}`);
    });

    socket.on('conflict-resolved', (conflictId) => {
      setConflicts(prev => prev.filter(c => c.id !== conflictId));
      toast.success('Conflict resolved');
    });

    // Chat events
    socket.on('chat-message', (message) => {
      setChatMessages(prev => [...prev, message]);
    });

    // Global connection events
    socket.on('global-connection-found', (connection) => {
      setGlobalConnections(prev => [...prev, connection]);
      toast.success(`New global connection found: ${connection.description}`);
    });
  };

  const loadFamilyTreeData = async () => {
    try {
      const response = await axios.get('/api/v6/collaboration/family-tree');
      setFamilyTree(response.data);
    } catch (error) {
      console.error('Error loading family tree:', error);
    }
  };

  const loadCollaborators = async () => {
    try {
      const response = await axios.get('/api/v6/collaboration/collaborators');
      setCollaborators(response.data);
    } catch (error) {
      console.error('Error loading collaborators:', error);
    }
  };

  const loadGlobalConnections = async () => {
    try {
      const response = await axios.get('/api/v6/collaboration/global-connections');
      setGlobalConnections(response.data);
    } catch (error) {
      console.error('Error loading global connections:', error);
    }
  };

  const handleNodeUpdate = (nodeId, updates) => {
    // Emit update to other users
    socketRef.current.emit('update-node', {
      nodeId,
      updates,
      timestamp: Date.now(),
      userId: 'current-user-id'
    });

    // Update local state
    setFamilyTree(prev => ({
      ...prev,
      nodes: prev.nodes.map(node => 
        node.id === nodeId ? { ...node, ...updates } : node
      )
    }));
  };

  const handleRemoteNodeUpdate = (data) => {
    // Check for conflicts
    if (selectedNode?.id === data.nodeId && editMode) {
      const conflict = {
        id: Date.now(),
        type: 'concurrent-edit',
        nodeId: data.nodeId,
        description: `${data.userName} is also editing this person`,
        remoteChanges: data.updates,
        timestamp: data.timestamp
      };
      setConflicts(prev => [...prev, conflict]);
      return;
    }

    // Apply remote changes
    setFamilyTree(prev => ({
      ...prev,
      nodes: prev.nodes.map(node => 
        node.id === data.nodeId ? { ...node, ...data.updates } : node
      )
    }));
  };

  const handleRemoteNodeSelection = (data) => {
    // Show cursor/selection indicator for other users
    // This would be implemented with visual indicators on the family tree
  };

  const inviteCollaborator = async () => {
    if (!inviteEmail.trim()) return;

    try {
      await axios.post('/api/v6/collaboration/invite', {
        email: inviteEmail,
        role: 'editor', // editor, viewer, admin
        familyTreeId: familyTree.id
      });

      toast.success(`Invitation sent to ${inviteEmail}`);
      setInviteEmail('');
      setShowInviteModal(false);
    } catch (error) {
      toast.error('Failed to send invitation');
    }
  };

  const sendChatMessage = () => {
    if (!newMessage.trim()) return;

    const message = {
      id: Date.now(),
      text: newMessage,
      userId: 'current-user-id',
      userName: 'Current User',
      timestamp: new Date().toISOString()
    };

    socketRef.current.emit('chat-message', message);
    setChatMessages(prev => [...prev, message]);
    setNewMessage('');
  };

  const resolveConflict = async (conflictId, resolution) => {
    try {
      await axios.post('/api/v6/collaboration/resolve-conflict', {
        conflictId,
        resolution
      });

      socketRef.current.emit('resolve-conflict', { conflictId, resolution });
      setConflicts(prev => prev.filter(c => c.id !== conflictId));
    } catch (error) {
      toast.error('Failed to resolve conflict');
    }
  };

  const searchGlobalConnections = async (searchTerm) => {
    try {
      const response = await axios.post('/api/v6/collaboration/search-global', {
        searchTerm,
        familyTreeId: familyTree.id
      });

      setGlobalConnections(response.data);
    } catch (error) {
      toast.error('Failed to search global connections');
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Main Collaboration Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white shadow-sm border-b p-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Global Collaboration</h1>
              <p className="text-sm text-gray-600">
                {activeUsers.length} active collaborators • {globalConnections.length} global connections
              </p>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Active Users */}
              <div className="flex -space-x-2">
                {activeUsers.slice(0, 5).map((user, index) => (
                  <div
                    key={user.id}
                    className="w-8 h-8 rounded-full bg-blue-500 border-2 border-white flex items-center justify-center text-white text-xs font-medium"
                    title={user.name}
                  >
                    {user.name.charAt(0)}
                  </div>
                ))}
                {activeUsers.length > 5 && (
                  <div className="w-8 h-8 rounded-full bg-gray-500 border-2 border-white flex items-center justify-center text-white text-xs">
                    +{activeUsers.length - 5}
                  </div>
                )}
              </div>

              <button
                onClick={() => setShowInviteModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm"
              >
                Invite Collaborator
              </button>
            </div>
          </div>
        </div>

        {/* Conflict Alerts */}
        {conflicts.length > 0 && (
          <div className="bg-red-50 border-l-4 border-red-400 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">
                  {conflicts.length} conflict{conflicts.length > 1 ? 's' : ''} detected
                </h3>
                <div className="mt-2 space-y-2">
                  {conflicts.map((conflict) => (
                    <div key={conflict.id} className="flex justify-between items-center">
                      <p className="text-sm text-red-700">{conflict.description}</p>
                      <div className="space-x-2">
                        <button
                          onClick={() => resolveConflict(conflict.id, 'accept-remote')}
                          className="text-xs bg-green-600 text-white px-2 py-1 rounded"
                        >
                          Accept Their Changes
                        </button>
                        <button
                          onClick={() => resolveConflict(conflict.id, 'keep-local')}
                          className="text-xs bg-blue-600 text-white px-2 py-1 rounded"
                        >
                          Keep My Changes
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Family Tree Canvas */}
        <div className="flex-1 relative">
          <canvas
            ref={canvasRef}
            className="w-full h-full"
            style={{ background: 'linear-gradient(45deg, #f0f9ff 25%, transparent 25%), linear-gradient(-45deg, #f0f9ff 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f0f9ff 75%), linear-gradient(-45deg, transparent 75%, #f0f9ff 75%)' }}
          />
          
          {/* Floating Action Buttons */}
          <div className="absolute bottom-4 right-4 space-y-2">
            <button
              onClick={() => setEditMode(!editMode)}
              className={`w-12 h-12 rounded-full shadow-lg flex items-center justify-center ${
                editMode ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'
              } text-white`}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={editMode ? "M6 18L18 6M6 6l12 12" : "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"} />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Right Sidebar */}
      <div className="w-80 bg-white border-l flex flex-col">
        {/* Tabs */}
        <div className="border-b">
          <nav className="flex">
            <button className="flex-1 py-3 px-4 text-sm font-medium text-blue-600 border-b-2 border-blue-600">
              Chat
            </button>
            <button className="flex-1 py-3 px-4 text-sm font-medium text-gray-500 hover:text-gray-700">
              Connections
            </button>
            <button className="flex-1 py-3 px-4 text-sm font-medium text-gray-500 hover:text-gray-700">
              History
            </button>
          </nav>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {chatMessages.map((message) => (
              <div key={message.id} className="flex space-x-2">
                <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-medium">
                  {message.userName.charAt(0)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium text-gray-900">{message.userName}</span>
                    <span className="text-xs text-gray-500">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mt-1">{message.text}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Message Input */}
          <div className="border-t p-4">
            <div className="flex space-x-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendChatMessage()}
                placeholder="Type a message..."
                className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                onClick={sendChatMessage}
                className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-md"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Invite Modal */}
      <AnimatePresence>
        {showInviteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg p-6 w-96"
            >
              <h3 className="text-lg font-medium text-gray-900 mb-4">Invite Collaborator</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@example.com"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Permission Level
                  </label>
                  <select className="w-full border border-gray-300 rounded-md px-3 py-2">
                    <option value="viewer">Viewer - Can view only</option>
                    <option value="editor">Editor - Can edit family tree</option>
                    <option value="admin">Admin - Full access</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowInviteModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                >
                  Cancel
                </button>
                <button
                  onClick={inviteCollaborator}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
                >
                  Send Invitation
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default GlobalCollaboration;
