import React, { useState, useEffect } from 'react';
import axios from 'axios';

const BlockchainIntegration = () => {
  const [blockchainData, setBlockchainData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verificationStatus, setVerificationStatus] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [hashVerification, setHashVerification] = useState('');

  useEffect(() => {
    fetchBlockchainData();
    fetchAuditLogs();
  }, []);

  const fetchBlockchainData = async () => {
    try {
      const response = await axios.get('/api/v5/blockchain/records');
      setBlockchainData(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching blockchain data:', error);
      setLoading(false);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const response = await axios.get('/api/v5/blockchain/audit');
      setAuditLogs(response.data);
    } catch (error) {
      console.error('Error fetching audit logs:', error);
    }
  };

  const verifyRecord = async (recordId) => {
    try {
      setLoading(true);
      const response = await axios.post('/api/v5/blockchain/verify', { recordId });
      setVerificationStatus(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error verifying record:', error);
      setLoading(false);
    }
  };

  const addToBlockchain = async (data) => {
    try {
      const response = await axios.post('/api/v5/blockchain/record', data);
      console.log('Record added to blockchain:', response.data);
      fetchBlockchainData(); // Refresh data
    } catch (error) {
      console.error('Error adding to blockchain:', error);
    }
  };

  const mockBlockchainRecords = [
    {
      id: '0x1a2b3c4d',
      type: 'DNA_RECORD',
      timestamp: '2024-01-15T10:30:00Z',
      hash: '0xa1b2c3d4e5f6789012345678901234567890abcdef',
      verified: true,
      blockNumber: 12345
    },
    {
      id: '0x2b3c4d5e',
      type: 'CENSUS_DATA',
      timestamp: '2024-01-14T15:45:00Z',
      hash: '0xb2c3d4e5f6789012345678901234567890abcdef01',
      verified: true,
      blockNumber: 12344
    },
    {
      id: '0x3c4d5e6f',
      type: 'FAMILY_TREE',
      timestamp: '2024-01-13T09:20:00Z',
      hash: '0xc3d4e5f6789012345678901234567890abcdef012',
      verified: false,
      blockNumber: 12343
    }
  ];

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Blockchain Integration</h1>
        
        {/* Status Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Verified Records</p>
                <p className="text-2xl font-bold text-gray-900">1,247</p>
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
                <p className="text-sm font-medium text-gray-600">Block Height</p>
                <p className="text-2xl font-bold text-gray-900">12,345</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Hash Rate</p>
                <p className="text-2xl font-bold text-gray-900">98.7%</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Avg Block Time</p>
                <p className="text-2xl font-bold text-gray-900">2.3s</p>
              </div>
            </div>
          </div>
        </div>

        {/* Record Verification */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-xl font-semibold mb-4">Record Verification</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Enter Record Hash or ID
              </label>
              <div className="flex">
                <input
                  type="text"
                  value={hashVerification}
                  onChange={(e) => setHashVerification(e.target.value)}
                  placeholder="0xa1b2c3d4e5f6789012345678901234567890abcdef"
                  className="flex-1 border border-gray-300 rounded-l-md px-3 py-2"
                />
                <button
                  onClick={() => verifyRecord(hashVerification)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-r-md hover:bg-blue-700"
                >
                  Verify
                </button>
              </div>
            </div>

            {verificationStatus && (
              <div className={`p-4 rounded-lg ${verificationStatus.verified ? 'bg-green-50' : 'bg-red-50'}`}>
                <div className="flex items-center">
                  <div className={`w-4 h-4 rounded-full ${verificationStatus.verified ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span className={`ml-2 font-medium ${verificationStatus.verified ? 'text-green-800' : 'text-red-800'}`}>
                    {verificationStatus.verified ? 'Verified' : 'Not Verified'}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-2">
                  Block: {verificationStatus.blockNumber} | 
                  Confirmations: {verificationStatus.confirmations}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Blockchain Records Table */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-xl font-semibold mb-4">Recent Blockchain Records</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Record ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Timestamp
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Block
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {mockBlockchainRecords.map((record) => (
                  <tr key={record.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                      {record.id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                        {record.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(record.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {record.blockNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        record.verified 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {record.verified ? 'Verified' : 'Pending'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => setSelectedRecord(record)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        View
                      </button>
                      <button
                        onClick={() => verifyRecord(record.id)}
                        className="text-green-600 hover:text-green-900"
                      >
                        Verify
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Smart Contracts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">Smart Contracts</h3>
            <div className="space-y-4">
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900">DNA Verification Contract</h4>
                <p className="text-sm text-gray-600 mt-1">
                  Automated verification of DNA test results
                </p>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-xs text-gray-500">0x1234...abcd</span>
                  <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">Active</span>
                </div>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900">Census Data Contract</h4>
                <p className="text-sm text-gray-600 mt-1">
                  Immutable storage of census information
                </p>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-xs text-gray-500">0x5678...efgh</span>
                  <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">Active</span>
                </div>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900">Identity Verification</h4>
                <p className="text-sm text-gray-600 mt-1">
                  Secure identity verification system
                </p>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-xs text-gray-500">0x9abc...ijkl</span>
                  <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">Deployed</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">Network Statistics</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Network Status</span>
                <span className="text-green-600 font-medium">Online</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Total Transactions</span>
                <span className="font-medium">2,847,392</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Gas Price</span>
                <span className="font-medium">21 Gwei</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Network Difficulty</span>
                <span className="font-medium">15.2 TH</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600">Last Block</span>
                <span className="font-medium">2 seconds ago</span>
              </div>
            </div>

            <div className="mt-6">
              <button className="w-full bg-purple-600 text-white py-2 px-4 rounded-md hover:bg-purple-700">
                Deploy New Contract
              </button>
            </div>
          </div>
        </div>

        {/* Record Details Modal */}
        {selectedRecord && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold">Record Details</h3>
                <button
                  onClick={() => setSelectedRecord(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Record ID</label>
                  <p className="mt-1 text-sm font-mono text-gray-900">{selectedRecord.id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Hash</label>
                  <p className="mt-1 text-sm font-mono text-gray-900 break-all">{selectedRecord.hash}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Block Number</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedRecord.blockNumber}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Timestamp</label>
                  <p className="mt-1 text-sm text-gray-900">{new Date(selectedRecord.timestamp).toLocaleString()}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BlockchainIntegration;
