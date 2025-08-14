/**
 * Government Dashboard - Main Overview Page
 * Comprehensive dashboard for government officials
 */

import React, { useState, useEffect } from 'react';
import { 
  ChartBarIcon, 
  UsersIcon, 
  DocumentTextIcon, 
  ExclamationTriangleIcon,
  TrendingUpIcon,
  MapIcon,
  ClockIcon,
  BellIcon
} from '@heroicons/react/24/outline';
import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

// Components
import StatCard from '../components/Dashboard/StatCard';
import ChartCard from '../components/Dashboard/ChartCard';
import AlertCard from '../components/Dashboard/AlertCard';
import RecentActivity from '../components/Dashboard/RecentActivity';
import QuickActions from '../components/Dashboard/QuickActions';
import LoadingSpinner from '../components/Common/LoadingSpinner';

// Hooks
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useDashboard } from '../hooks/useDashboard';

// Utils
import { formatNumber, formatPercentage, formatDate } from '../utils/formatters';

const Dashboard = () => {
  const { user, department, region, role } = useAuth();
  const { 
    dashboardData, 
    loading, 
    error, 
    refreshDashboard,
    subscribeToUpdates 
  } = useDashboard();

  const [selectedTimeframe, setSelectedTimeframe] = useState('1year');
  const [selectedMetric, setSelectedMetric] = useState('population');

  useEffect(() => {
    // Subscribe to real-time updates
    const unsubscribe = subscribeToUpdates();
    return unsubscribe;
  }, [subscribeToUpdates]);

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <ExclamationTriangleIcon className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Dashboard</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={refreshDashboard}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const {
    overview = {},
    populationStats = {},
    censusProgress = {},
    policyImpact = {},
    alerts = [],
    recentActivity = [],
    trends = {},
    demographics = {}
  } = dashboardData;

  // Chart colors
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Government Dashboard
            </h1>
            <p className="text-gray-600 mt-1">
              Welcome back, {user?.name} | {department} | {region}
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <select
              value={selectedTimeframe}
              onChange={(e) => setSelectedTimeframe(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="1month">Last Month</option>
              <option value="3months">Last 3 Months</option>
              <option value="6months">Last 6 Months</option>
              <option value="1year">Last Year</option>
              <option value="2years">Last 2 Years</option>
            </select>
            <button
              onClick={refreshDashboard}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center"
            >
              <ClockIcon className="h-4 w-4 mr-2" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Key Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Population"
          value={formatNumber(populationStats.totalPopulation)}
          change={populationStats.populationGrowth}
          changeType="increase"
          icon={UsersIcon}
          color="blue"
        />
        <StatCard
          title="Census Progress"
          value={formatPercentage(censusProgress.completionRate)}
          change={censusProgress.weeklyProgress}
          changeType="increase"
          icon={DocumentTextIcon}
          color="green"
        />
        <StatCard
          title="Active Policies"
          value={policyImpact.activePolicies}
          change={policyImpact.newPolicies}
          changeType="increase"
          icon={ChartBarIcon}
          color="purple"
        />
        <StatCard
          title="Budget Utilization"
          value={formatPercentage(overview.budgetUtilization)}
          change={overview.budgetChange}
          changeType={overview.budgetChange > 0 ? "increase" : "decrease"}
          icon={TrendingUpIcon}
          color="orange"
        />
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center mb-4">
            <BellIcon className="h-5 w-5 text-red-500 mr-2" />
            <h2 className="text-lg font-semibold text-gray-900">Active Alerts</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {alerts.slice(0, 6).map((alert, index) => (
              <AlertCard key={index} alert={alert} />
            ))}
          </div>
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Population Trends */}
        <ChartCard title="Population Trends" subtitle="Growth over time">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trends.populationData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip formatter={(value) => formatNumber(value)} />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="population" 
                stroke="#8884d8" 
                strokeWidth={2}
                name="Population"
              />
              <Line 
                type="monotone" 
                dataKey="projected" 
                stroke="#82ca9d" 
                strokeDasharray="5 5"
                name="Projected"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Census Progress by Region */}
        <ChartCard title="Census Progress" subtitle="Completion by region">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={censusProgress.regionData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="region" />
              <YAxis />
              <Tooltip formatter={(value) => `${value}%`} />
              <Legend />
              <Bar dataKey="completed" fill="#8884d8" name="Completed %" />
              <Bar dataKey="target" fill="#82ca9d" name="Target %" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Demographics and Policy Impact */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Age Demographics */}
        <ChartCard title="Age Demographics" subtitle="Population by age group">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={demographics.ageGroups}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {demographics.ageGroups?.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Policy Impact */}
        <ChartCard title="Policy Impact" subtitle="Effectiveness over time">
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={policyImpact.impactData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Area 
                type="monotone" 
                dataKey="beneficiaries" 
                stackId="1"
                stroke="#8884d8" 
                fill="#8884d8"
                name="Beneficiaries Reached"
              />
              <Area 
                type="monotone" 
                dataKey="budget" 
                stackId="1"
                stroke="#82ca9d" 
                fill="#82ca9d"
                name="Budget Utilized"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2">
          <RecentActivity activities={recentActivity} />
        </div>

        {/* Quick Actions */}
        <div>
          <QuickActions userRole={role} department={department} />
        </div>
      </div>

      {/* Regional Overview Map */}
      {role === 'super_admin' || role === 'ministry_head' ? (
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center mb-4">
            <MapIcon className="h-5 w-5 text-blue-500 mr-2" />
            <h2 className="text-lg font-semibold text-gray-900">Regional Overview</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {overview.regionalData?.map((region, index) => (
              <div key={index} className="border rounded-lg p-4">
                <h3 className="font-medium text-gray-900">{region.name}</h3>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Population:</span>
                    <span className="font-medium">{formatNumber(region.population)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Census Progress:</span>
                    <span className="font-medium">{formatPercentage(region.censusProgress)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Active Policies:</span>
                    <span className="font-medium">{region.activePolicies}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Performance Metrics */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Performance Metrics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600">
              {formatPercentage(overview.dataQuality)}
            </div>
            <div className="text-sm text-gray-600 mt-1">Data Quality Score</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600">
              {overview.responseTime}ms
            </div>
            <div className="text-sm text-gray-600 mt-1">Avg Response Time</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600">
              {formatPercentage(overview.systemUptime)}
            </div>
            <div className="text-sm text-gray-600 mt-1">System Uptime</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
