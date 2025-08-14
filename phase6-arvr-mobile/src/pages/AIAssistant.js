/**
 * AI Assistant - GPT-4 Powered Genealogy Assistant
 * Features: Natural language queries, family story generation, historical context
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import toast from 'react-hot-toast';

const AIAssistant = () => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [aiMode, setAiMode] = useState('genealogy'); // genealogy, storytelling, research, analysis
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [aiPersonality, setAiPersonality] = useState('helpful'); // helpful, scholarly, casual
  
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const synthRef = useRef(null);

  useEffect(() => {
    // Initialize with welcome message
    setMessages([
      {
        id: 1,
        type: 'ai',
        content: "Hello! I'm your AI genealogy assistant powered by GPT-4. I can help you discover your family history, generate family stories, analyze DNA data, and answer questions about your ancestry. How can I assist you today?",
        timestamp: new Date().toISOString(),
        mode: 'genealogy'
      }
    ]);

    // Initialize speech recognition and synthesis
    initializeSpeechServices();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initializeSpeechServices = () => {
    // Speech Recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-IN';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputMessage(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
        toast.error('Speech recognition error');
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    // Speech Synthesis
    if ('speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date().toISOString(),
      mode: aiMode
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    try {
      const response = await axios.post('/api/v6/ai/chat', {
        message: inputMessage,
        mode: aiMode,
        personality: aiPersonality,
        context: messages.slice(-5), // Last 5 messages for context
        userProfile: {
          // Include user's family tree data for personalized responses
          familyTreeId: 'user-family-tree-id',
          preferences: { language: 'en-IN', region: 'India' }
        }
      });

      const aiMessage = {
        id: Date.now() + 1,
        type: 'ai',
        content: response.data.response,
        timestamp: new Date().toISOString(),
        mode: aiMode,
        confidence: response.data.confidence,
        sources: response.data.sources,
        suggestions: response.data.suggestions
      };

      setMessages(prev => [...prev, aiMessage]);

      // Speak the response if voice is enabled
      if (voiceEnabled) {
        speakMessage(response.data.response);
      }

    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to get AI response');
      
      const errorMessage = {
        id: Date.now() + 1,
        type: 'ai',
        content: "I apologize, but I'm having trouble processing your request right now. Please try again in a moment.",
        timestamp: new Date().toISOString(),
        mode: aiMode,
        isError: true
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const speakMessage = (text) => {
    if (synthRef.current && text) {
      synthRef.current.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 0.8;
      utterance.lang = 'en-IN';
      synthRef.current.speak(utterance);
    }
  };

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const generateFamilyStory = async () => {
    setIsTyping(true);
    try {
      const response = await axios.post('/api/v6/ai/generate-story', {
        familyTreeId: 'user-family-tree-id',
        storyType: 'family-history',
        length: 'medium'
      });

      const storyMessage = {
        id: Date.now(),
        type: 'ai',
        content: response.data.story,
        timestamp: new Date().toISOString(),
        mode: 'storytelling',
        isStory: true,
        title: response.data.title
      };

      setMessages(prev => [...prev, storyMessage]);
    } catch (error) {
      toast.error('Failed to generate family story');
    } finally {
      setIsTyping(false);
    }
  };

  const analyzeDNAData = async () => {
    setIsTyping(true);
    try {
      const response = await axios.post('/api/v6/ai/analyze-dna', {
        userId: 'current-user-id',
        analysisType: 'comprehensive'
      });

      const analysisMessage = {
        id: Date.now(),
        type: 'ai',
        content: response.data.analysis,
        timestamp: new Date().toISOString(),
        mode: 'analysis',
        isDNAAnalysis: true,
        data: response.data.visualData
      };

      setMessages(prev => [...prev, analysisMessage]);
    } catch (error) {
      toast.error('Failed to analyze DNA data');
    } finally {
      setIsTyping(false);
    }
  };

  const quickPrompts = {
    genealogy: [
      "Tell me about my family's migration patterns",
      "What can you find about my great-grandfather?",
      "Help me research my surname origins",
      "Find missing family connections"
    ],
    storytelling: [
      "Generate a story about my ancestors",
      "Create a family legend",
      "Write about my family's traditions",
      "Tell me about historical events my family lived through"
    ],
    research: [
      "Search for historical records",
      "Find census data for my family",
      "Look up immigration records",
      "Research family occupations"
    ],
    analysis: [
      "Analyze my DNA results",
      "Compare family DNA patterns",
      "Predict family traits",
      "Identify genetic connections"
    ]
  };

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-indigo-50 to-purple-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b p-4">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">AI Genealogy Assistant</h1>
            <p className="text-sm text-gray-600">Powered by GPT-4 • {messages.length - 1} messages</p>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* AI Mode Selector */}
            <select
              value={aiMode}
              onChange={(e) => setAiMode(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-1 text-sm"
            >
              <option value="genealogy">Genealogy Research</option>
              <option value="storytelling">Story Generation</option>
              <option value="research">Historical Research</option>
              <option value="analysis">Data Analysis</option>
            </select>

            {/* Voice Toggle */}
            <button
              onClick={() => setVoiceEnabled(!voiceEnabled)}
              className={`p-2 rounded-md ${voiceEnabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'}`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-3xl rounded-lg p-4 ${
                message.type === 'user' 
                  ? 'bg-blue-600 text-white' 
                  : message.isError
                  ? 'bg-red-50 text-red-800 border border-red-200'
                  : 'bg-white text-gray-800 shadow-sm border'
              }`}>
                {/* Message Header */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${
                      message.type === 'user' ? 'bg-blue-200' : 'bg-green-400'
                    }`}></div>
                    <span className="text-xs font-medium">
                      {message.type === 'user' ? 'You' : 'AI Assistant'}
                    </span>
                    <span className="text-xs opacity-70">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  
                  {message.mode && (
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      message.type === 'user' ? 'bg-blue-500' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {message.mode}
                    </span>
                  )}
                </div>

                {/* Message Content */}
                <div className="prose prose-sm max-w-none">
                  {message.isStory && message.title && (
                    <h3 className="text-lg font-bold mb-2">{message.title}</h3>
                  )}
                  <p className="whitespace-pre-wrap">{message.content}</p>
                </div>

                {/* Message Metadata */}
                {message.confidence && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>Confidence: {Math.round(message.confidence * 100)}%</span>
                      {message.sources && (
                        <span>{message.sources.length} sources</span>
                      )}
                    </div>
                  </div>
                )}

                {/* Suggestions */}
                {message.suggestions && message.suggestions.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <p className="text-xs text-gray-600 mb-2">Suggested follow-ups:</p>
                    <div className="flex flex-wrap gap-2">
                      {message.suggestions.map((suggestion, index) => (
                        <button
                          key={index}
                          onClick={() => setInputMessage(suggestion)}
                          className="text-xs bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Typing Indicator */}
        {isTyping && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-start"
          >
            <div className="bg-white rounded-lg p-4 shadow-sm border">
              <div className="flex items-center space-x-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
                <span className="text-sm text-gray-600">AI is thinking...</span>
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Actions */}
      <div className="bg-white border-t p-4">
        <div className="flex space-x-2 mb-4 overflow-x-auto">
          <button
            onClick={generateFamilyStory}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm whitespace-nowrap"
          >
            Generate Family Story
          </button>
          <button
            onClick={analyzeDNAData}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm whitespace-nowrap"
          >
            Analyze DNA Data
          </button>
        </div>

        {/* Quick Prompts */}
        <div className="mb-4">
          <p className="text-xs text-gray-600 mb-2">Quick prompts for {aiMode}:</p>
          <div className="flex flex-wrap gap-2">
            {quickPrompts[aiMode]?.map((prompt, index) => (
              <button
                key={index}
                onClick={() => setInputMessage(prompt)}
                className="text-xs bg-gray-100 hover:bg-gray-200 px-3 py-1 rounded-full"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Input Area */}
        <div className="flex items-end space-x-2">
          <div className="flex-1">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={`Ask me anything about your family history... (${aiMode} mode)`}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows="2"
            />
          </div>
          
          {/* Voice Input Button */}
          <button
            onClick={isListening ? stopListening : startListening}
            className={`p-2 rounded-lg ${
              isListening 
                ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' 
                : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </button>

          {/* Send Button */}
          <button
            onClick={sendMessage}
            disabled={!inputMessage.trim() || isTyping}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white p-2 rounded-lg"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;
