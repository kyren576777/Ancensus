import React, { useState, useEffect } from 'react';
import axios from 'axios';

const SecurityCompliance = () => {
  const [complianceStatus, setComplianceStatus] = useState({});
  const [securityMetrics, setSecurityMetrics] = useState({});
  const [auditLogs, setAuditLogs] = useState([]);
  const [vulnerabilities, setVulnerabilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCompliance, setSelectedCompliance] = useState('gdpr');
  const [securityScan, setSecurityScan] = useState(null);

  useEffect(() => {
    fetchComplianceData();
    fetchSecurityMetrics();
    fetchAuditLogs();
    fetchVulnerabilities();
  }, []);

  const fetchComplianceData = async () => {
    try {
      const response = await axios.get('/api/v5/security/compliance');
      setComplianceStatus(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching compliance data:', error);
      setLoading(false);
    }
  };

  const fetchSecurityMetrics = async () => {
    try {
      const response = await axios.get('/api/v5/security/metrics');
      setSecurityMetrics(response.data);
    } catch (error) {
      console.error('Error fetching security metrics:', error);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const response = await axios.get('/api/v5/security/audit-logs');
      setAuditLogs(response.data);
    } catch (error) {
      console.error('Error fetching audit logs:', error);
    }
  };

  const fetchVulnerabilities = async () => {
    try {
      const response = await axios.get('/api/v5/security/vulnerabilities');
      setVulnerabilities(response.data);
    } catch (error) {
      console.error('Error fetching vulnerabilities:', error);
    }
  };

  const runSecurityScan = async () => {
    try {
      setLoading(true);
      const response = await axios.post('/api/v5/security/scan');
      setSecurityScan(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error running security scan:', error);
      setLoading(false);
    }
  };

  const generateComplianceReport = async (type) => {
    try {
      const response = await axios.post('/api/v5/security/compliance-report', { type });
      // Handle report download
      console.log('Compliance report generated:', response.data);
    } catch (error) {
      console.error('Error generating compliance report:', error);
    }
  };

  // Mock data for demonstration
  const mockComplianceStatus = {
    gdpr: {
      status: 'compliant',
      score: 95,
      lastAudit: '2024-01-10',
      issues: 2,
      requirements: {
        dataProtection: 'compliant',
        consentManagement: 'compliant',
        rightToForgotten: 'partial',
        dataPortability: 'compliant',
        privacyByDesign: 'compliant'
      }
    },
    dpdp: {
      status: 'compliant',
      score: 92,
      lastAudit: '2024-01-12',
      issues: 3,
      requirements: {
        dataLocalization: 'compliant',
        consentFramework: 'compliant',
        dataBreachNotification: 'compliant',
        dataProtectionOfficer: 'partial',
        crossBorderTransfer: 'compliant'
      }
    },
    iso27001: {
      status: 'partial',
      score: 87,
      lastAudit: '2024-01-08',
      issues: 5,
      requirements: {
        informationSecurity: 'compliant',
        riskManagement: 'compliant',
        accessControl: 'partial',
        incidentManagement: 'compliant',
        businessContinuity: 'partial'
      }
    }
  };

  const mockSecurityMetrics = {
    encryptionCoverage: 98.5,
    accessControlCompliance: 94.2,
    vulnerabilityScore: 8.7,
    incidentResponseTime: 15, // minutes
    dataBackupSuccess: 99.8,
    securityTrainingCompletion: 87.3
  };

  const mockAuditLogs = [
    {
      id: 1,
      timestamp: '2024-01-15T10:30:00Z',
      user: 'admin@ancensus.gov.in',
      action: 'DNA_DATA_ACCESS',
      resource: 'DNA Record #12345',
      result: 'SUCCESS',
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0...'
    },
    {
      id: 2,
      timestamp: '2024-01-15T10:25:00Z',
      user: 'researcher@university.edu',
      action: 'CENSUS_DATA_EXPORT',
      resource: 'Census Data - Maharashtra',
      result: 'SUCCESS',
      ipAddress: '203.192.45.67',
      userAgent: 'Mozilla/5.0...'
    },
    {
      id: 3,
      timestamp: '2024-01-15T10:20:00Z',
      user: 'unauthorized@example.com',
      action: 'LOGIN_ATTEMPT',
      resource: 'Admin Panel',
      result: 'FAILED',
      ipAddress: '45.123.67.89',
      userAgent: 'curl/7.68.0'
    }
  ];

  const mockVulnerabilities = [
    {
      id: 'CVE-2024-0001',
      severity: 'high',
      title: 'SQL Injection in Census Query Module',
      description: 'Potential SQL injection vulnerability in census data query endpoint',
      status: 'open',
      discoveredDate: '2024-01-14',
      cvssScore: 7.5
    },
    {
      id: 'CVE-2024-0002',
      severity: 'medium',
      title: 'Cross-Site Scripting in Family Tree Display',
      description: 'XSS vulnerability in family tree visualization component',
      status: 'patched',
      discoveredDate: '2024-01-12',
      cvssScore: 5.4
    },
    {
      id: 'CVE-2024-0003',
      severity: 'low',
      title: 'Information Disclosure in Error Messages',
      description: 'Sensitive information exposed in error responses',
      status: 'open',
      discoveredDate: '2024-01-10',
      cvssScore: 3.1
    }
  ];

  const complianceFrameworks = [
    { value: 'gdpr', label: 'GDPR (General Data Protection Regulation)' },
    { value: 'dpdp', label: 'DPDP Act 2023 (India)' },
    { value: 'iso27001', label: 'ISO 27001' },
    { value: 'hipaa', label: 'HIPAA (Health Data)' },
    { value: 'sox', label: 'SOX (Financial Data)' }
  ];

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Security & Compliance</h1>
        
        {/* Security Overview Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Security Score</p>
                <p className="text-2xl font-bold text-gray-900">94.2%</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2-2v-6a2 2 0 012-2h12a2 2 0 012 2v6a2 2 0 00-2 2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Encrypted Data</p>
                <p className="text-2xl font-bold text-gray-900">98.5%</p>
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
                <p className="text-sm font-medium text-gray-600">Open Vulnerabilities</p>
                <p className="text-2xl font-bold text-gray-900">7</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Compliance Status</p>
                <p className="text-2xl font-bold text-gray-900">91.3%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Compliance Framework Selection */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold">Compliance Frameworks</h3>
            <div className="flex space-x-2">
              <button
                onClick={runSecurityScan}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
              >
                Run Security Scan
              </button>
              <button
                onClick={() => generateComplianceReport(selectedCompliance)}
                className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
              >
                Generate Report
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Object.entries(mockComplianceStatus).map(([key, compliance]) => (
              <div
                key={key}
                className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                  selectedCompliance === key
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setSelectedCompliance(key)}
              >
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-semibold text-gray-900 uppercase">{key}</h4>
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    compliance.status === 'compliant'
                      ? 'bg-green-100 text-green-800'
                      : compliance.status === 'partial'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {compliance.status}
                  </span>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Score</span>
                    <span className="font-semibold">{compliance.score}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Issues</span>
                    <span className="font-semibold text-red-600">{compliance.issues}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Last Audit</span>
                    <span className="text-sm">{compliance.lastAudit}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Detailed Compliance View */}
        {selectedCompliance && mockComplianceStatus[selectedCompliance] && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h3 className="text-xl font-semibold mb-4">
              {selectedCompliance.toUpperCase()} Compliance Details
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Requirements Status</h4>
                <div className="space-y-3">
                  {Object.entries(mockComplianceStatus[selectedCompliance].requirements).map(([req, status]) => (
                    <div key={req} className="flex justify-between items-center">
                      <span className="text-sm text-gray-700 capitalize">
                        {req.replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        status === 'compliant'
                          ? 'bg-green-100 text-green-800'
                          : status === 'partial'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Compliance Actions</h4>
                <div className="space-y-2">
                  <button className="w-full text-left bg-gray-50 p-3 rounded-lg hover:bg-gray-100">
                    <div className="font-medium text-gray-900">Data Subject Rights Portal</div>
                    <div className="text-sm text-gray-600">Manage user data requests and consent</div>
                  </button>
                  <button className="w-full text-left bg-gray-50 p-3 rounded-lg hover:bg-gray-100">
                    <div className="font-medium text-gray-900">Privacy Impact Assessment</div>
                    <div className="text-sm text-gray-600">Conduct PIA for new features</div>
                  </button>
                  <button className="w-full text-left bg-gray-50 p-3 rounded-lg hover:bg-gray-100">
                    <div className="font-medium text-gray-900">Data Processing Register</div>
                    <div className="text-sm text-gray-600">Maintain processing activities record</div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Security Vulnerabilities */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">Security Vulnerabilities</h3>
            <div className="space-y-4">
              {mockVulnerabilities.map((vuln) => (
                <div key={vuln.id} className={`border-l-4 p-4 rounded-r-lg ${
                  vuln.severity === 'high' ? 'border-red-500 bg-red-50' :
                  vuln.severity === 'medium' ? 'border-yellow-500 bg-yellow-50' :
                  'border-blue-500 bg-blue-50'
                }`}>
                  <div className="flex justify-between items-start mb-2">
                    <h4 className={`font-medium ${
                      vuln.severity === 'high' ? 'text-red-800' :
                      vuln.severity === 'medium' ? 'text-yellow-800' :
                      'text-blue-800'
                    }`}>
                      {vuln.title}
                    </h4>
                    <div className="flex space-x-2">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        vuln.severity === 'high' ? 'bg-red-100 text-red-800' :
                        vuln.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {vuln.severity}
                      </span>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        vuln.status === 'patched' ? 'bg-green-100 text-green-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {vuln.status}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{vuln.description}</p>
                  <div className="flex justify-between items-center text-xs text-gray-500">
                    <span>CVSS: {vuln.cvssScore}</span>
                    <span>Discovered: {vuln.discoveredDate}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">Security Metrics</h3>
            <div className="space-y-4">
              {Object.entries(mockSecurityMetrics).map(([metric, value]) => (
                <div key={metric} className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-700 capitalize">
                      {metric.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                    <span className="font-semibold">
                      {typeof value === 'number' && value < 100 ? `${value}%` : value}
                      {metric === 'incidentResponseTime' && ' min'}
                    </span>
                  </div>
                  {typeof value === 'number' && value <= 100 && (
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${
                          value >= 90 ? 'bg-green-500' :
                          value >= 70 ? 'bg-yellow-500' :
                          'bg-red-500'
                        }`}
                        style={{ width: `${value}%` }}
                      ></div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Audit Logs */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h3 className="text-xl font-semibold mb-4">Recent Audit Logs</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Timestamp
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Action
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Resource
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Result
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    IP Address
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {mockAuditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {log.user}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {log.resource}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        log.result === 'SUCCESS' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {log.result}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">
                      {log.ipAddress}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Security Tools */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-semibold mb-4">Security Tools & Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button className="bg-red-600 text-white py-3 px-4 rounded-md hover:bg-red-700 text-center">
              <svg className="w-6 h-6 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2-2v-6a2 2 0 012-2h12a2 2 0 012 2v6a2 2 0 00-2 2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              Vulnerability Scan
            </button>
            
            <button className="bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 text-center">
              <svg className="w-6 h-6 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Compliance Report
            </button>
            
            <button className="bg-green-600 text-white py-3 px-4 rounded-md hover:bg-green-700 text-center">
              <svg className="w-6 h-6 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              Backup Verification
            </button>
            
            <button className="bg-purple-600 text-white py-3 px-4 rounded-md hover:bg-purple-700 text-center">
              <svg className="w-6 h-6 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
              Access Review
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SecurityCompliance;
