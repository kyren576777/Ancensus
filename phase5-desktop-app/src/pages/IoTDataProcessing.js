import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import axios from 'axios';

const IoTDataProcessing = () => {
  const [iotDevices, setIotDevices] = useState([]);
  const [sensorData, setSensorData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDevice, setSelectedDevice] = useState('all');
  const [dataType, setDataType] = useState('environmental');
  const [realTimeData, setRealTimeData] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [deviceStatus, setDeviceStatus] = useState({});

  useEffect(() => {
    fetchIoTDevices();
    fetchSensorData();
    fetchAlerts();
    
    // Set up real-time data updates
    const interval = setInterval(() => {
      updateRealTimeData();
    }, 5000);

    return () => clearInterval(interval);
  }, [selectedDevice, dataType]);

  const fetchIoTDevices = async () => {
    try {
      const response = await axios.get('/api/v5/iot/devices');
      setIotDevices(response.data);
    } catch (error) {
      console.error('Error fetching IoT devices:', error);
    }
  };

  const fetchSensorData = async () => {
    try {
      const response = await axios.get('/api/v5/iot/data', {
        params: {
          device: selectedDevice,
          type: dataType,
          timeRange: '24h'
        }
      });
      setSensorData(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching sensor data:', error);
      setLoading(false);
    }
  };

  const fetchAlerts = async () => {
    try {
      const response = await axios.get('/api/v5/iot/alerts');
      setAlerts(response.data);
    } catch (error) {
      console.error('Error fetching alerts:', error);
    }
  };

  const updateRealTimeData = async () => {
    try {
      const response = await axios.get('/api/v5/iot/realtime');
      setRealTimeData(response.data);
    } catch (error) {
      console.error('Error updating real-time data:', error);
    }
  };

  const controlDevice = async (deviceId, action) => {
    try {
      await axios.post('/api/v5/iot/control', {
        deviceId,
        action
      });
      fetchIoTDevices(); // Refresh device status
    } catch (error) {
      console.error('Error controlling device:', error);
    }
  };

  // Mock data for demonstration
  const mockDevices = [
    {
      id: 'ENV001',
      name: 'Environmental Sensor - Mumbai',
      type: 'Environmental',
      status: 'online',
      location: 'Mumbai, Maharashtra',
      lastUpdate: '2024-01-15T10:30:00Z',
      batteryLevel: 85
    },
    {
      id: 'AIR002',
      name: 'Air Quality Monitor - Delhi',
      type: 'Air Quality',
      status: 'online',
      location: 'Delhi NCR',
      lastUpdate: '2024-01-15T10:28:00Z',
      batteryLevel: 92
    },
    {
      id: 'TEMP003',
      name: 'Temperature Sensor - Bangalore',
      type: 'Temperature',
      status: 'offline',
      location: 'Bangalore, Karnataka',
      lastUpdate: '2024-01-15T09:45:00Z',
      batteryLevel: 23
    },
    {
      id: 'HUM004',
      name: 'Humidity Monitor - Chennai',
      type: 'Humidity',
      status: 'online',
      location: 'Chennai, Tamil Nadu',
      lastUpdate: '2024-01-15T10:29:00Z',
      batteryLevel: 67
    }
  ];

  const mockSensorData = [
    { time: '00:00', temperature: 28, humidity: 65, airQuality: 85, noise: 45 },
    { time: '04:00', temperature: 26, humidity: 70, airQuality: 78, noise: 35 },
    { time: '08:00', temperature: 30, humidity: 60, airQuality: 95, noise: 65 },
    { time: '12:00', temperature: 35, humidity: 55, airQuality: 120, noise: 70 },
    { time: '16:00', temperature: 33, humidity: 58, airQuality: 110, noise: 68 },
    { time: '20:00', temperature: 29, humidity: 62, airQuality: 88, noise: 55 },
  ];

  const mockAlerts = [
    {
      id: 1,
      type: 'warning',
      message: 'High air pollution detected in Delhi NCR',
      timestamp: '2024-01-15T10:25:00Z',
      device: 'AIR002',
      severity: 'high'
    },
    {
      id: 2,
      type: 'error',
      message: 'Temperature sensor offline in Bangalore',
      timestamp: '2024-01-15T09:45:00Z',
      device: 'TEMP003',
      severity: 'critical'
    },
    {
      id: 3,
      type: 'info',
      message: 'Battery low on humidity monitor',
      timestamp: '2024-01-15T08:30:00Z',
      device: 'HUM004',
      severity: 'medium'
    }
  ];

  const deviceTypes = [
    { value: 'all', label: 'All Devices' },
    { value: 'environmental', label: 'Environmental Sensors' },
    { value: 'air_quality', label: 'Air Quality Monitors' },
    { value: 'temperature', label: 'Temperature Sensors' },
    { value: 'humidity', label: 'Humidity Monitors' },
    { value: 'noise', label: 'Noise Level Sensors' },
    { value: 'traffic', label: 'Traffic Monitors' }
  ];

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">IoT Data Processing</h1>
        
        {/* Real-time Status Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Devices</p>
                <p className="text-2xl font-bold text-gray-900">247</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Data Points/Hour</p>
                <p className="text-2xl font-bold text-gray-900">15.2K</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Alerts</p>
                <p className="text-2xl font-bold text-gray-900">12</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Processing Rate</p>
                <p className="text-2xl font-bold text-gray-900">98.7%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Control Panel */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Device Filter</label>
              <select
                value={selectedDevice}
                onChange={(e) => setSelectedDevice(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              >
                {deviceTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Data Type</label>
              <select
                value={dataType}
                onChange={(e) => setDataType(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="environmental">Environmental</option>
                <option value="air_quality">Air Quality</option>
                <option value="temperature">Temperature</option>
                <option value="humidity">Humidity</option>
                <option value="noise">Noise Level</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Actions</label>
              <div className="flex space-x-2">
                <button className="flex-1 bg-blue-600 text-white py-2 px-3 rounded-md hover:bg-blue-700 text-sm">
                  Refresh Data
                </button>
                <button className="flex-1 bg-green-600 text-white py-2 px-3 rounded-md hover:bg-green-700 text-sm">
                  Export CSV
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Real-time Data Visualization */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-xl font-semibold mb-4">Real-time Sensor Data</h3>
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={mockSensorData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="temperature" stackId="1" stroke="#8884d8" fill="#8884d8" />
                <Area type="monotone" dataKey="humidity" stackId="2" stroke="#82ca9d" fill="#82ca9d" />
                <Area type="monotone" dataKey="airQuality" stackId="3" stroke="#ffc658" fill="#ffc658" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Device Management */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">Device Status</h3>
            <div className="space-y-4">
              {mockDevices.map((device) => (
                <div key={device.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-medium text-gray-900">{device.name}</h4>
                      <p className="text-sm text-gray-600">{device.location}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        device.status === 'online' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {device.status}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center text-sm text-gray-600 mb-3">
                    <span>Battery: {device.batteryLevel}%</span>
                    <span>Last Update: {new Date(device.lastUpdate).toLocaleTimeString()}</span>
                  </div>
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={() => controlDevice(device.id, 'restart')}
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      Restart
                    </button>
                    <button
                      onClick={() => controlDevice(device.id, 'configure')}
                      className="text-green-600 hover:text-green-800 text-sm"
                    >
                      Configure
                    </button>
                    <button
                      onClick={() => controlDevice(device.id, 'maintenance')}
                      className="text-yellow-600 hover:text-yellow-800 text-sm"
                    >
                      Maintenance
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">Active Alerts</h3>
            <div className="space-y-4">
              {mockAlerts.map((alert) => (
                <div key={alert.id} className={`border-l-4 p-4 rounded-r-lg ${
                  alert.severity === 'critical' ? 'border-red-500 bg-red-50' :
                  alert.severity === 'high' ? 'border-orange-500 bg-orange-50' :
                  alert.severity === 'medium' ? 'border-yellow-500 bg-yellow-50' :
                  'border-blue-500 bg-blue-50'
                }`}>
                  <div className="flex justify-between items-start mb-2">
                    <h4 className={`font-medium ${
                      alert.severity === 'critical' ? 'text-red-800' :
                      alert.severity === 'high' ? 'text-orange-800' :
                      alert.severity === 'medium' ? 'text-yellow-800' :
                      'text-blue-800'
                    }`}>
                      {alert.message}
                    </h4>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      alert.severity === 'critical' ? 'bg-red-100 text-red-800' :
                      alert.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                      alert.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {alert.severity}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm text-gray-600">
                    <span>Device: {alert.device}</span>
                    <span>{new Date(alert.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Analytics and Insights */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-xl font-semibold mb-4">AI-Powered Insights</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg">
              <h4 className="font-semibold text-blue-800 mb-2">Population Density Correlation</h4>
              <p className="text-sm text-blue-700">
                Air quality decreases by 15% in areas with population density above 10,000/km²
              </p>
              <div className="mt-3">
                <span className="text-xs bg-blue-200 text-blue-800 px-2 py-1 rounded">
                  Confidence: 87%
                </span>
              </div>
            </div>

            <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-lg">
              <h4 className="font-semibold text-green-800 mb-2">Environmental Pattern</h4>
              <p className="text-sm text-green-700">
                Temperature spikes correlate with increased migration to urban cooling centers
              </p>
              <div className="mt-3">
                <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded">
                  Confidence: 92%
                </span>
              </div>
            </div>

            <div className="bg-gradient-to-r from-purple-50 to-purple-100 p-4 rounded-lg">
              <h4 className="font-semibold text-purple-800 mb-2">Predictive Alert</h4>
              <p className="text-sm text-purple-700">
                High pollution levels expected in Delhi NCR in next 6 hours based on wind patterns
              </p>
              <div className="mt-3">
                <span className="text-xs bg-purple-200 text-purple-800 px-2 py-1 rounded">
                  Confidence: 78%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Data Processing Pipeline */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-semibold mb-4">Data Processing Pipeline</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h4 className="font-semibold text-gray-900">Data Ingestion</h4>
              <p className="text-sm text-gray-600 mt-1">Real-time sensor data collection</p>
              <div className="mt-2">
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Active</span>
              </div>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h4 className="font-semibold text-gray-900">Data Validation</h4>
              <p className="text-sm text-gray-600 mt-1">Quality checks and filtering</p>
              <div className="mt-2">
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Processing</span>
              </div>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <h4 className="font-semibold text-gray-900">AI Analysis</h4>
              <p className="text-sm text-gray-600 mt-1">Machine learning insights</p>
              <div className="mt-2">
                <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Learning</span>
              </div>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-8 h-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <h4 className="font-semibold text-gray-900">Alert Generation</h4>
              <p className="text-sm text-gray-600 mt-1">Automated notifications</p>
              <div className="mt-2">
                <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Monitoring</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IoTDataProcessing;
