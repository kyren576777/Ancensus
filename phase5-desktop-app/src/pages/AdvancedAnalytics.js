import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import axios from 'axios';

const AdvancedAnalytics = () => {
  const [analyticsData, setAnalyticsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState('population');
  const [timeRange, setTimeRange] = useState('1year');
  const [predictions, setPredictions] = useState([]);
  const [customAnalysis, setCustomAnalysis] = useState(null);

  useEffect(() => {
    fetchAnalyticsData();
    fetchPredictions();
  }, [selectedMetric, timeRange]);

  const fetchAnalyticsData = async () => {
    try {
      const response = await axios.get(`/api/v5/analytics/data?metric=${selectedMetric}&range=${timeRange}`);
      setAnalyticsData(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      setLoading(false);
    }
  };

  const fetchPredictions = async () => {
    try {
      const response = await axios.get('/api/v5/analytics/predictions');
      setPredictions(response.data);
    } catch (error) {
      console.error('Error fetching predictions:', error);
    }
  };

  const handleCustomAnalysis = async (params) => {
    try {
      const response = await axios.post('/api/v5/analytics/custom', params);
      setCustomAnalysis(response.data);
    } catch (error) {
      console.error('Error with custom analysis:', error);
    }
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

  const mockData = [
    { name: 'Jan', population: 4000, growth: 2400, migration: 2400 },
    { name: 'Feb', population: 3000, growth: 1398, migration: 2210 },
    { name: 'Mar', population: 2000, growth: 9800, migration: 2290 },
    { name: 'Apr', population: 2780, growth: 3908, migration: 2000 },
    { name: 'May', population: 1890, growth: 4800, migration: 2181 },
    { name: 'Jun', population: 2390, growth: 3800, migration: 2500 },
  ];

  const pieData = [
    { name: 'North India', value: 400 },
    { name: 'South India', value: 300 },
    { name: 'East India', value: 300 },
    { name: 'West India', value: 200 },
    { name: 'Central India', value: 100 },
  ];

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Advanced Analytics Dashboard</h1>
        
        {/* Controls */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Metric</label>
              <select 
                value={selectedMetric} 
                onChange={(e) => setSelectedMetric(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="population">Population</option>
                <option value="growth">Growth Rate</option>
                <option value="migration">Migration</option>
                <option value="birth">Birth Rate</option>
                <option value="death">Death Rate</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Time Range</label>
              <select 
                value={timeRange} 
                onChange={(e) => setTimeRange(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="1month">1 Month</option>
                <option value="3months">3 Months</option>
                <option value="6months">6 Months</option>
                <option value="1year">1 Year</option>
                <option value="5years">5 Years</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Analysis Type</label>
              <button 
                onClick={() => handleCustomAnalysis({ type: 'trend', regions: ['all'] })}
                className="w-full bg-blue-600 text-white rounded-md px-4 py-2 hover:bg-blue-700"
              >
                Run Custom Analysis
              </button>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        )}

        {/* Analytics Charts */}
        {!loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold mb-4">Population Trends</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={mockData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey={selectedMetric} stroke="#8884d8" activeDot={{ r: 8 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold mb-4">Regional Distribution</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#82ca9d"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Predictions Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-xl font-semibold mb-4">ML Predictions & Forecasts</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-semibold text-blue-800">Population Growth</h4>
              <p className="text-2xl font-bold text-blue-600">+2.3%</p>
              <p className="text-sm text-blue-600">Next 5 years</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <h4 className="font-semibold text-green-800">Migration Trend</h4>
              <p className="text-2xl font-bold text-green-600">+15%</p>
              <p className="text-sm text-green-600">Urban migration</p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <h4 className="font-semibold text-purple-800">Birth Rate</h4>
              <p className="text-2xl font-bold text-purple-600">18.2‰</p>
              <p className="text-sm text-purple-600">Per 1000 population</p>
            </div>
          </div>
        </div>

        {/* Custom Analysis Results */}
        {customAnalysis && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h3 className="text-xl font-semibold mb-4">Custom Analysis Results</h3>
            <div className="bg-gray-50 p-4 rounded-lg">
              <pre className="text-sm overflow-x-auto">
                {JSON.stringify(customAnalysis, null, 2)}
              </pre>
            </div>
          </div>
        )}

        {/* Advanced Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">AI Insights</h3>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium">Population Density Alert</p>
                  <p className="text-sm text-gray-600">Mumbai region showing 15% increase in density</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium">Migration Pattern</p>
                  <p className="text-sm text-gray-600">Rural to urban migration trending upward</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium">Demographic Shift</p>
                  <p className="text-sm text-gray-600">Aging population in southern states</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">Export & Reports</h3>
            <div className="space-y-3">
              <button className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700">
                Generate PDF Report
              </button>
              <button className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700">
                Export to Excel
              </button>
              <button className="w-full bg-purple-600 text-white py-2 px-4 rounded-md hover:bg-purple-700">
                Schedule Automated Report
              </button>
              <button className="w-full bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700">
                Share Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedAnalytics;
