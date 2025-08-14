/**
 * Real-Time Data Integration Service
 * Handles live data feeds, streaming updates, and real-time analytics
 */

const EventEmitter = require('events');
const axios = require('axios');
const WebSocket = require('ws');
const Redis = require('redis');

class RealTimeDataService extends EventEmitter {
    constructor() {
        super();
        this.dataStreams = new Map();
        this.subscribers = new Map();
        this.redisClient = null;
        this.wsConnections = new Map();
        this.dataBuffer = new Map();
        this.processingQueue = [];
        this.isProcessing = false;
        
        this.initializeService();
    }
    
    async initializeService() {
        try {
            // Initialize Redis for real-time data caching
            this.redisClient = Redis.createClient({
                host: process.env.REDIS_HOST || 'localhost',
                port: process.env.REDIS_PORT || 6379,
                password: process.env.REDIS_PASSWORD
            });
            
            await this.redisClient.connect();
            console.log('✅ Real-time data service initialized');
            
            // Start data processing loop
            this.startDataProcessing();
            
            // Initialize default data streams
            await this.initializeDefaultStreams();
            
        } catch (error) {
            console.error('❌ Failed to initialize real-time data service:', error);
            throw error;
        }
    }
    
    async initializeDefaultStreams() {
        // Census data stream
        await this.createDataStream('census-updates', {
            source: 'internal',
            updateInterval: 30000, // 30 seconds
            dataTypes: ['population', 'demographics', 'households'],
            regions: ['all']
        });
        
        // Policy implementation stream
        await this.createDataStream('policy-updates', {
            source: 'internal',
            updateInterval: 60000, // 1 minute
            dataTypes: ['implementation', 'milestones', 'budget'],
            departments: ['all']
        });
        
        // Economic indicators stream
        await this.createDataStream('economic-indicators', {
            source: 'external',
            updateInterval: 300000, // 5 minutes
            dataTypes: ['gdp', 'employment', 'inflation'],
            apis: [
                'https://api.worldbank.org/v2/country/IN/indicator',
                'https://api.rbi.org.in/data'
            ]
        });
        
        // Health metrics stream
        await this.createDataStream('health-metrics', {
            source: 'mixed',
            updateInterval: 120000, // 2 minutes
            dataTypes: ['mortality', 'morbidity', 'vaccination'],
            regions: ['all']
        });
    }
    
    async createDataStream(streamId, config) {
        try {
            const stream = {
                id: streamId,
                config,
                status: 'active',
                lastUpdate: null,
                subscribers: new Set(),
                data: [],
                errors: [],
                metrics: {
                    totalUpdates: 0,
                    successfulUpdates: 0,
                    failedUpdates: 0,
                    averageLatency: 0
                }
            };
            
            this.dataStreams.set(streamId, stream);
            
            // Start the stream
            await this.startStream(streamId);
            
            console.log(`📡 Data stream '${streamId}' created and started`);
            return stream;
            
        } catch (error) {
            console.error(`❌ Failed to create data stream '${streamId}':`, error);
            throw error;
        }
    }
    
    async startStream(streamId) {
        const stream = this.dataStreams.get(streamId);
        if (!stream) {
            throw new Error(`Stream '${streamId}' not found`);
        }
        
        const updateData = async () => {
            try {
                const startTime = Date.now();
                let newData = null;
                
                switch (stream.config.source) {
                    case 'internal':
                        newData = await this.fetchInternalData(streamId, stream.config);
                        break;
                    case 'external':
                        newData = await this.fetchExternalData(streamId, stream.config);
                        break;
                    case 'mixed':
                        newData = await this.fetchMixedData(streamId, stream.config);
                        break;
                }
                
                if (newData) {
                    await this.processStreamData(streamId, newData);
                    
                    const latency = Date.now() - startTime;
                    stream.metrics.totalUpdates++;
                    stream.metrics.successfulUpdates++;
                    stream.metrics.averageLatency = 
                        (stream.metrics.averageLatency + latency) / 2;
                    
                    stream.lastUpdate = new Date().toISOString();
                }
                
            } catch (error) {
                console.error(`❌ Stream '${streamId}' update failed:`, error);
                stream.errors.push({
                    timestamp: new Date().toISOString(),
                    error: error.message
                });
                stream.metrics.failedUpdates++;
            }
        };
        
        // Initial update
        await updateData();
        
        // Schedule recurring updates
        const interval = setInterval(updateData, stream.config.updateInterval);
        stream.interval = interval;
        
        stream.status = 'running';
    }
    
    async fetchInternalData(streamId, config) {
        try {
            const baseUrl = process.env.BACKEND_SERVICE_URL || 'http://localhost:8080';
            
            switch (streamId) {
                case 'census-updates':
                    const censusResponse = await axios.get(`${baseUrl}/api/census/recent-updates`, {
                        params: {
                            limit: 100,
                            since: this.getLastUpdateTime(streamId)
                        },
                        timeout: 10000
                    });
                    return censusResponse.data;
                    
                case 'policy-updates':
                    const policyResponse = await axios.get(`${baseUrl}/api/policies/recent-updates`, {
                        params: {
                            limit: 50,
                            since: this.getLastUpdateTime(streamId)
                        },
                        timeout: 10000
                    });
                    return policyResponse.data;
                    
                default:
                    return null;
            }
            
        } catch (error) {
            console.error(`❌ Failed to fetch internal data for '${streamId}':`, error);
            return null;
        }
    }
    
    async fetchExternalData(streamId, config) {
        try {
            const results = [];
            
            for (const apiUrl of config.apis || []) {
                try {
                    const response = await axios.get(apiUrl, {
                        timeout: 15000,
                        headers: {
                            'User-Agent': 'Ancensus-Government-Service/1.0',
                            'Accept': 'application/json'
                        }
                    });
                    
                    results.push({
                        source: apiUrl,
                        data: response.data,
                        timestamp: new Date().toISOString()
                    });
                    
                } catch (apiError) {
                    console.warn(`⚠️  API '${apiUrl}' failed:`, apiError.message);
                }
            }
            
            return results.length > 0 ? results : null;
            
        } catch (error) {
            console.error(`❌ Failed to fetch external data for '${streamId}':`, error);
            return null;
        }
    }
    
    async fetchMixedData(streamId, config) {
        try {
            const [internalData, externalData] = await Promise.allSettled([
                this.fetchInternalData(streamId, config),
                this.fetchExternalData(streamId, config)
            ]);
            
            const result = {
                internal: internalData.status === 'fulfilled' ? internalData.value : null,
                external: externalData.status === 'fulfilled' ? externalData.value : null,
                timestamp: new Date().toISOString()
            };
            
            return result;
            
        } catch (error) {
            console.error(`❌ Failed to fetch mixed data for '${streamId}':`, error);
            return null;
        }
    }
    
    async processStreamData(streamId, data) {
        const stream = this.dataStreams.get(streamId);
        if (!stream) return;
        
        // Add to processing queue
        this.processingQueue.push({
            streamId,
            data,
            timestamp: new Date().toISOString()
        });
        
        // Store in stream buffer (keep last 1000 entries)
        stream.data.push({
            data,
            timestamp: new Date().toISOString()
        });
        
        if (stream.data.length > 1000) {
            stream.data = stream.data.slice(-1000);
        }
        
        // Cache in Redis
        await this.cacheStreamData(streamId, data);
        
        // Notify subscribers
        await this.notifySubscribers(streamId, data);
        
        // Emit event
        this.emit('dataUpdate', {
            streamId,
            data,
            timestamp: new Date().toISOString()
        });
    }
    
    async cacheStreamData(streamId, data) {
        try {
            const key = `stream:${streamId}:latest`;
            await this.redisClient.setEx(key, 3600, JSON.stringify({
                data,
                timestamp: new Date().toISOString()
            }));
            
            // Also store in time-series format
            const tsKey = `stream:${streamId}:timeseries`;
            await this.redisClient.zAdd(tsKey, {
                score: Date.now(),
                value: JSON.stringify(data)
            });
            
            // Keep only last 24 hours of data
            const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
            await this.redisClient.zRemRangeByScore(tsKey, 0, oneDayAgo);
            
        } catch (error) {
            console.error(`❌ Failed to cache stream data for '${streamId}':`, error);
        }
    }
    
    async notifySubscribers(streamId, data) {
        const stream = this.dataStreams.get(streamId);
        if (!stream) return;
        
        // WebSocket notifications
        if (global.governmentIO) {
            global.governmentIO.to(`stream-${streamId}`).emit('stream-update', {
                streamId,
                data,
                timestamp: new Date().toISOString()
            });
        }
        
        // HTTP webhook notifications
        for (const subscriberId of stream.subscribers) {
            const subscriber = this.subscribers.get(subscriberId);
            if (subscriber && subscriber.webhook) {
                try {
                    await axios.post(subscriber.webhook, {
                        streamId,
                        data,
                        timestamp: new Date().toISOString(),
                        subscriberId
                    }, {
                        timeout: 5000,
                        headers: {
                            'Content-Type': 'application/json',
                            'X-Ancensus-Stream': streamId
                        }
                    });
                } catch (webhookError) {
                    console.warn(`⚠️  Webhook notification failed for subscriber '${subscriberId}':`, webhookError.message);
                }
            }
        }
    }
    
    async subscribeToStream(streamId, subscriberId, options = {}) {
        try {
            const stream = this.dataStreams.get(streamId);
            if (!stream) {
                throw new Error(`Stream '${streamId}' not found`);
            }
            
            // Add subscriber to stream
            stream.subscribers.add(subscriberId);
            
            // Store subscriber details
            this.subscribers.set(subscriberId, {
                id: subscriberId,
                streams: this.subscribers.get(subscriberId)?.streams || new Set(),
                webhook: options.webhook,
                filters: options.filters || {},
                createdAt: new Date().toISOString()
            });
            
            this.subscribers.get(subscriberId).streams.add(streamId);
            
            console.log(`📡 Subscriber '${subscriberId}' subscribed to stream '${streamId}'`);
            
            // Send recent data if requested
            if (options.sendRecentData) {
                const recentData = await this.getRecentStreamData(streamId, 10);
                return {
                    success: true,
                    recentData
                };
            }
            
            return { success: true };
            
        } catch (error) {
            console.error(`❌ Failed to subscribe to stream '${streamId}':`, error);
            throw error;
        }
    }
    
    async unsubscribeFromStream(streamId, subscriberId) {
        try {
            const stream = this.dataStreams.get(streamId);
            if (stream) {
                stream.subscribers.delete(subscriberId);
            }
            
            const subscriber = this.subscribers.get(subscriberId);
            if (subscriber) {
                subscriber.streams.delete(streamId);
                
                // Remove subscriber if no streams left
                if (subscriber.streams.size === 0) {
                    this.subscribers.delete(subscriberId);
                }
            }
            
            console.log(`📡 Subscriber '${subscriberId}' unsubscribed from stream '${streamId}'`);
            return { success: true };
            
        } catch (error) {
            console.error(`❌ Failed to unsubscribe from stream '${streamId}':`, error);
            throw error;
        }
    }
    
    async getStreamStatus(streamId) {
        const stream = this.dataStreams.get(streamId);
        if (!stream) {
            throw new Error(`Stream '${streamId}' not found`);
        }
        
        return {
            id: streamId,
            status: stream.status,
            lastUpdate: stream.lastUpdate,
            subscriberCount: stream.subscribers.size,
            dataPoints: stream.data.length,
            metrics: stream.metrics,
            recentErrors: stream.errors.slice(-5)
        };
    }
    
    async getRecentStreamData(streamId, limit = 100) {
        try {
            const tsKey = `stream:${streamId}:timeseries`;
            const recentData = await this.redisClient.zRevRange(tsKey, 0, limit - 1, {
                BY: 'SCORE',
                REV: true
            });
            
            return recentData.map(item => JSON.parse(item));
            
        } catch (error) {
            console.error(`❌ Failed to get recent stream data for '${streamId}':`, error);
            
            // Fallback to in-memory data
            const stream = this.dataStreams.get(streamId);
            if (stream) {
                return stream.data.slice(-limit).map(item => item.data);
            }
            
            return [];
        }
    }
    
    async getStreamAnalytics(streamId, timeframe = '1hour') {
        try {
            const stream = this.dataStreams.get(streamId);
            if (!stream) {
                throw new Error(`Stream '${streamId}' not found`);
            }
            
            const now = Date.now();
            let timeframeMs;
            
            switch (timeframe) {
                case '1hour':
                    timeframeMs = 60 * 60 * 1000;
                    break;
                case '1day':
                    timeframeMs = 24 * 60 * 60 * 1000;
                    break;
                case '1week':
                    timeframeMs = 7 * 24 * 60 * 60 * 1000;
                    break;
                default:
                    timeframeMs = 60 * 60 * 1000;
            }
            
            const fromTime = now - timeframeMs;
            const tsKey = `stream:${streamId}:timeseries`;
            
            const dataPoints = await this.redisClient.zRangeByScore(tsKey, fromTime, now);
            
            return {
                streamId,
                timeframe,
                dataPointCount: dataPoints.length,
                updateFrequency: dataPoints.length > 0 ? timeframeMs / dataPoints.length : 0,
                metrics: stream.metrics,
                status: stream.status,
                lastUpdate: stream.lastUpdate
            };
            
        } catch (error) {
            console.error(`❌ Failed to get stream analytics for '${streamId}':`, error);
            throw error;
        }
    }
    
    startDataProcessing() {
        if (this.isProcessing) return;
        
        this.isProcessing = true;
        
        const processQueue = async () => {
            while (this.processingQueue.length > 0) {
                const item = this.processingQueue.shift();
                
                try {
                    // Apply ML analysis if configured
                    await this.applyMLAnalysis(item);
                    
                    // Trigger alerts if needed
                    await this.checkAlerts(item);
                    
                } catch (error) {
                    console.error('❌ Data processing error:', error);
                }
            }
            
            // Schedule next processing cycle
            setTimeout(processQueue, 1000);
        };
        
        processQueue();
    }
    
    async applyMLAnalysis(item) {
        try {
            // Send data to ML service for analysis
            const mlServiceUrl = process.env.ML_SERVICE_URL || 'http://localhost:5000';
            
            const response = await axios.post(`${mlServiceUrl}/api/ml/realtime/analyze`, {
                streamId: item.streamId,
                data: item.data,
                timestamp: item.timestamp
            }, {
                timeout: 5000
            });
            
            if (response.data.insights) {
                // Store ML insights
                await this.redisClient.setEx(
                    `ml:insights:${item.streamId}:${Date.now()}`,
                    3600,
                    JSON.stringify(response.data.insights)
                );
            }
            
        } catch (error) {
            // ML analysis is optional, don't fail the entire process
            console.warn('⚠️  ML analysis failed:', error.message);
        }
    }
    
    async checkAlerts(item) {
        // Implement alert logic based on data patterns
        // This is a placeholder for alert detection
        
        const alertConditions = await this.getAlertConditions(item.streamId);
        
        for (const condition of alertConditions) {
            if (this.evaluateAlertCondition(condition, item.data)) {
                await this.triggerAlert(item.streamId, condition, item.data);
            }
        }
    }
    
    async getAlertConditions(streamId) {
        // Return configured alert conditions for the stream
        return [];
    }
    
    evaluateAlertCondition(condition, data) {
        // Evaluate if data meets alert condition
        return false;
    }
    
    async triggerAlert(streamId, condition, data) {
        // Trigger alert notification
        if (global.governmentIO) {
            global.governmentIO.to('alerts').emit('data-alert', {
                streamId,
                condition,
                data,
                timestamp: new Date().toISOString()
            });
        }
    }
    
    getLastUpdateTime(streamId) {
        const stream = this.dataStreams.get(streamId);
        return stream?.lastUpdate || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    }
    
    async stopStream(streamId) {
        const stream = this.dataStreams.get(streamId);
        if (stream && stream.interval) {
            clearInterval(stream.interval);
            stream.status = 'stopped';
            console.log(`📡 Stream '${streamId}' stopped`);
        }
    }
    
    async close() {
        // Stop all streams
        for (const [streamId] of this.dataStreams) {
            await this.stopStream(streamId);
        }
        
        // Close Redis connection
        if (this.redisClient) {
            await this.redisClient.quit();
        }
        
        console.log('✅ Real-time data service closed');
    }
}

module.exports = new RealTimeDataService();
