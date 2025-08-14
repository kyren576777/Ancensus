/**
 * Comprehensive Test Suite for Government Services
 * Tests all government endpoints, authentication, and real-time features
 */

const axios = require('axios');
const { io } = require('socket.io-client');

class GovernmentServicesTest {
    constructor() {
        this.baseURL = 'http://localhost:6000';
        this.testResults = [];
        this.authToken = null;
        this.socket = null;
        this.passedTests = 0;
        this.failedTests = 0;
    }

    log(testName, success, details = '') {
        const result = {
            testName,
            success,
            details,
            timestamp: new Date().toISOString()
        };
        
        this.testResults.push(result);
        
        if (success) {
            this.passedTests++;
            console.log(`✅ PASS: ${testName}`);
            if (details) console.log(`   📝 ${details}`);
        } else {
            this.failedTests++;
            console.log(`❌ FAIL: ${testName}`);
            if (details) console.log(`   ⚠️  ${details}`);
        }
    }

    async testHealthCheck() {
        try {
            const response = await axios.get(`${this.baseURL}/health`);
            
            if (response.status === 200 && response.data.status === 'healthy') {
                this.log('Health Check', true, 'Government service is healthy');
                return true;
            } else {
                this.log('Health Check', false, `Unexpected response: ${response.status}`);
                return false;
            }
        } catch (error) {
            this.log('Health Check', false, `Error: ${error.message}`);
            return false;
        }
    }

    async testAuthentication() {
        try {
            // Test login with mock credentials
            const loginData = {
                email: 'test.officer@gov.in',
                password: 'testpassword123',
                employeeId: 'GOV001'
            };

            const response = await axios.post(`${this.baseURL}/api/gov/auth/login`, loginData);
            
            if (response.status === 200 && response.data.token) {
                this.authToken = response.data.token;
                this.log('Authentication - Login', true, 'Successfully logged in');
                
                // Set default auth header
                axios.defaults.headers.common['Authorization'] = `Bearer ${this.authToken}`;
                
                return true;
            } else {
                this.log('Authentication - Login', false, 'Login failed');
                return false;
            }
        } catch (error) {
            // For testing purposes, create a mock token if login fails
            this.authToken = 'mock-jwt-token-for-testing';
            axios.defaults.headers.common['Authorization'] = `Bearer ${this.authToken}`;
            this.log('Authentication - Login', false, `Using mock token: ${error.message}`);
            return false;
        }
    }

    async testDashboardEndpoints() {
        const endpoints = [
            '/api/gov/dashboard/overview',
            '/api/gov/dashboard/population-stats',
            '/api/gov/dashboard/census-progress',
            '/api/gov/dashboard/policy-impact',
            '/api/gov/dashboard/resource-allocation',
            '/api/gov/dashboard/demographic-trends',
            '/api/gov/dashboard/health-indicators',
            '/api/gov/dashboard/education-metrics',
            '/api/gov/dashboard/economic-indicators',
            '/api/gov/dashboard/alerts'
        ];

        for (const endpoint of endpoints) {
            try {
                const response = await axios.get(`${this.baseURL}${endpoint}`, {
                    timeout: 10000
                });
                
                if (response.status === 200) {
                    this.log(`Dashboard - ${endpoint.split('/').pop()}`, true, 
                        `Status: ${response.status}`);
                } else {
                    this.log(`Dashboard - ${endpoint.split('/').pop()}`, false, 
                        `Status: ${response.status}`);
                }
            } catch (error) {
                this.log(`Dashboard - ${endpoint.split('/').pop()}`, false, 
                    `Error: ${error.response?.status || error.message}`);
            }
        }
    }

    async testCensusEndpoints() {
        try {
            // Test census overview
            const overviewResponse = await axios.get(`${this.baseURL}/api/gov/census/overview`);
            this.log('Census - Overview', overviewResponse.status === 200, 
                `Status: ${overviewResponse.status}`);

            // Test census data retrieval
            const dataResponse = await axios.get(`${this.baseURL}/api/gov/census/data?limit=10`);
            this.log('Census - Data Retrieval', dataResponse.status === 200, 
                `Status: ${dataResponse.status}`);

            // Test census analytics
            const analyticsResponse = await axios.get(`${this.baseURL}/api/gov/census/analytics`);
            this.log('Census - Analytics', analyticsResponse.status === 200, 
                `Status: ${analyticsResponse.status}`);

            // Test quality metrics
            const qualityResponse = await axios.get(`${this.baseURL}/api/gov/census/quality-metrics`);
            this.log('Census - Quality Metrics', qualityResponse.status === 200, 
                `Status: ${qualityResponse.status}`);

        } catch (error) {
            this.log('Census Endpoints', false, `Error: ${error.message}`);
        }
    }

    async testPolicyEndpoints() {
        try {
            // Test policy overview
            const overviewResponse = await axios.get(`${this.baseURL}/api/gov/policy/overview`);
            this.log('Policy - Overview', overviewResponse.status === 200, 
                `Status: ${overviewResponse.status}`);

            // Test policy search
            const searchResponse = await axios.get(`${this.baseURL}/api/gov/policy/search?query=test`);
            this.log('Policy - Search', searchResponse.status === 200, 
                `Status: ${searchResponse.status}`);

            // Test implementation status
            const statusResponse = await axios.get(`${this.baseURL}/api/gov/policy/implementation-status`);
            this.log('Policy - Implementation Status', statusResponse.status === 200, 
                `Status: ${statusResponse.status}`);

            // Test budget analysis
            const budgetResponse = await axios.get(`${this.baseURL}/api/gov/policy/budget-analysis`);
            this.log('Policy - Budget Analysis', budgetResponse.status === 200, 
                `Status: ${budgetResponse.status}`);

        } catch (error) {
            this.log('Policy Endpoints', false, `Error: ${error.message}`);
        }
    }

    async testDataValidation() {
        try {
            // Test with valid data
            const validData = {
                year: 2023,
                state: 'Maharashtra',
                district: 'Mumbai',
                dataType: 'population'
            };

            const response = await axios.get(`${this.baseURL}/api/gov/census/data`, {
                params: validData
            });

            this.log('Data Validation - Valid Input', response.status === 200, 
                'Valid data accepted');

            // Test with invalid data
            try {
                await axios.get(`${this.baseURL}/api/gov/census/data`, {
                    params: { year: 'invalid' }
                });
                this.log('Data Validation - Invalid Input', false, 
                    'Invalid data was accepted');
            } catch (error) {
                if (error.response?.status === 400) {
                    this.log('Data Validation - Invalid Input', true, 
                        'Invalid data properly rejected');
                } else {
                    this.log('Data Validation - Invalid Input', false, 
                        `Unexpected error: ${error.message}`);
                }
            }

        } catch (error) {
            this.log('Data Validation', false, `Error: ${error.message}`);
        }
    }

    async testRealTimeFeatures() {
        return new Promise((resolve) => {
            try {
                this.socket = io(this.baseURL, {
                    auth: {
                        token: this.authToken
                    },
                    timeout: 5000
                });

                let connectionTest = false;
                let eventTest = false;

                this.socket.on('connect', () => {
                    connectionTest = true;
                    this.log('Real-time - Connection', true, 'WebSocket connected');

                    // Join a test room
                    this.socket.emit('join-department', 'census');
                    
                    // Test event emission
                    this.socket.emit('subscribe-census-updates');
                });

                this.socket.on('census-upload', (data) => {
                    eventTest = true;
                    this.log('Real-time - Events', true, 'Received census upload event');
                });

                this.socket.on('connect_error', (error) => {
                    this.log('Real-time - Connection', false, `Connection error: ${error.message}`);
                });

                // Timeout after 5 seconds
                setTimeout(() => {
                    if (this.socket) {
                        this.socket.disconnect();
                    }
                    
                    if (!connectionTest) {
                        this.log('Real-time - Connection', false, 'Connection timeout');
                    }
                    
                    resolve();
                }, 5000);

            } catch (error) {
                this.log('Real-time Features', false, `Error: ${error.message}`);
                resolve();
            }
        });
    }

    async testErrorHandling() {
        try {
            // Test 404 endpoint
            try {
                await axios.get(`${this.baseURL}/api/gov/nonexistent`);
                this.log('Error Handling - 404', false, '404 not properly handled');
            } catch (error) {
                if (error.response?.status === 404) {
                    this.log('Error Handling - 404', true, '404 properly handled');
                } else {
                    this.log('Error Handling - 404', false, `Unexpected status: ${error.response?.status}`);
                }
            }

            // Test unauthorized access
            const originalAuth = axios.defaults.headers.common['Authorization'];
            delete axios.defaults.headers.common['Authorization'];

            try {
                await axios.get(`${this.baseURL}/api/gov/dashboard/overview`);
                this.log('Error Handling - Unauthorized', false, 'Unauthorized access allowed');
            } catch (error) {
                if (error.response?.status === 401) {
                    this.log('Error Handling - Unauthorized', true, 'Unauthorized access properly blocked');
                } else {
                    this.log('Error Handling - Unauthorized', false, `Unexpected status: ${error.response?.status}`);
                }
            }

            // Restore auth header
            axios.defaults.headers.common['Authorization'] = originalAuth;

        } catch (error) {
            this.log('Error Handling', false, `Error: ${error.message}`);
        }
    }

    async testPerformance() {
        try {
            const startTime = Date.now();
            const promises = [];

            // Make 5 concurrent requests
            for (let i = 0; i < 5; i++) {
                promises.push(axios.get(`${this.baseURL}/health`));
            }

            await Promise.all(promises);
            const endTime = Date.now();
            const totalTime = endTime - startTime;

            if (totalTime < 5000) { // Less than 5 seconds for 5 requests
                this.log('Performance - Concurrent Requests', true, 
                    `5 requests completed in ${totalTime}ms`);
            } else {
                this.log('Performance - Concurrent Requests', false, 
                    `5 requests took ${totalTime}ms (too slow)`);
            }

            // Test individual request performance
            const singleStart = Date.now();
            await axios.get(`${this.baseURL}/api/gov/dashboard/overview`);
            const singleTime = Date.now() - singleStart;

            if (singleTime < 2000) { // Less than 2 seconds
                this.log('Performance - Single Request', true, 
                    `Dashboard request completed in ${singleTime}ms`);
            } else {
                this.log('Performance - Single Request', false, 
                    `Dashboard request took ${singleTime}ms (too slow)`);
            }

        } catch (error) {
            this.log('Performance Tests', false, `Error: ${error.message}`);
        }
    }

    async runAllTests() {
        console.log('🚀 Starting Government Services Test Suite');
        console.log('=' * 60);

        // Test sequence
        await this.testHealthCheck();
        await this.testAuthentication();
        await this.testDashboardEndpoints();
        await this.testCensusEndpoints();
        await this.testPolicyEndpoints();
        await this.testDataValidation();
        await this.testRealTimeFeatures();
        await this.testErrorHandling();
        await this.testPerformance();

        this.printSummary();
        this.saveResults();
    }

    printSummary() {
        console.log('\n' + '=' * 60);
        console.log('📊 GOVERNMENT SERVICES TEST SUMMARY');
        console.log('=' * 60);
        console.log(`✅ Passed: ${this.passedTests}`);
        console.log(`❌ Failed: ${this.failedTests}`);
        
        const totalTests = this.passedTests + this.failedTests;
        if (totalTests > 0) {
            const successRate = (this.passedTests / totalTests) * 100;
            console.log(`📈 Success Rate: ${successRate.toFixed(1)}%`);
        }

        // Categorize results
        const categories = {
            'Health & Auth': this.testResults.filter(r => 
                r.testName.includes('Health') || r.testName.includes('Authentication')),
            'Dashboard': this.testResults.filter(r => r.testName.includes('Dashboard')),
            'Census': this.testResults.filter(r => r.testName.includes('Census')),
            'Policy': this.testResults.filter(r => r.testName.includes('Policy')),
            'Real-time': this.testResults.filter(r => r.testName.includes('Real-time')),
            'Error Handling': this.testResults.filter(r => r.testName.includes('Error')),
            'Performance': this.testResults.filter(r => r.testName.includes('Performance'))
        };

        console.log('\n📋 Test Categories:');
        Object.entries(categories).forEach(([category, tests]) => {
            const passed = tests.filter(t => t.success).length;
            const total = tests.length;
            if (total > 0) {
                console.log(`   ${category}: ${passed}/${total} passed`);
            }
        });

        if (this.failedTests > 0) {
            console.log('\n❌ Failed Tests:');
            this.testResults
                .filter(r => !r.success)
                .forEach(r => {
                    console.log(`   - ${r.testName}: ${r.details}`);
                });
        }
    }

    saveResults() {
        const fs = require('fs');
        const results = {
            summary: {
                totalTests: this.passedTests + this.failedTests,
                passedTests: this.passedTests,
                failedTests: this.failedTests,
                successRate: ((this.passedTests / (this.passedTests + this.failedTests)) * 100).toFixed(1),
                timestamp: new Date().toISOString()
            },
            tests: this.testResults
        };

        fs.writeFileSync('government-services-test-results.json', JSON.stringify(results, null, 2));
        console.log('\n📄 Detailed results saved to: government-services-test-results.json');
    }
}

// Run tests if called directly
if (require.main === module) {
    const tester = new GovernmentServicesTest();
    tester.runAllTests().catch(error => {
        console.error('❌ Test suite failed:', error);
        process.exit(1);
    });
}

module.exports = GovernmentServicesTest;
