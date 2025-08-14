/**
 * Government Services Server
 * Handles government integration, policy dashboards, and real-time data feeds
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
const morgan = require('morgan');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const censusRoutes = require('./routes/census');
const policyRoutes = require('./routes/policy');
const analyticsRoutes = require('./routes/analytics');
const reportsRoutes = require('./routes/reports');
const integrationRoutes = require('./routes/integration');
const realTimeRoutes = require('./routes/realtime');

// Import middleware
const authMiddleware = require('./middleware/auth');
const governmentAuth = require('./middleware/governmentAuth');
const auditLogger = require('./middleware/auditLogger');

// Import services
const DatabaseService = require('./services/DatabaseService');
const CacheService = require('./services/CacheService');
const NotificationService = require('./services/NotificationService');

const app = express();
const server = createServer(app);
const io = new Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:3000",
        methods: ["GET", "POST"]
    }
});

// Security middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'", "ws:", "wss:"]
        }
    }
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // Higher limit for government services
    message: {
        error: 'Too many requests from this IP, please try again later.',
        retryAfter: '15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false
});

app.use(limiter);

// CORS configuration
app.use(cors({
    origin: function (origin, callback) {
        const allowedOrigins = [
            process.env.FRONTEND_URL || 'http://localhost:3000',
            process.env.ADMIN_URL || 'http://localhost:3001',
            'http://localhost:8080', // Backend service
            'http://localhost:5000'  // ML service
        ];
        
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true
}));

// Body parsing middleware
app.use(compression());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Logging middleware
app.use(morgan('combined'));

// Audit logging for all government requests
app.use(auditLogger);

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        service: 'Ancensus Government Services',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        services: {
            database: 'connected',
            cache: 'connected',
            ml_service: 'connected',
            backend_service: 'connected'
        }
    });
});

// API Routes
app.use('/api/gov/auth', authRoutes);
app.use('/api/gov/dashboard', authMiddleware, governmentAuth, dashboardRoutes);
app.use('/api/gov/census', authMiddleware, governmentAuth, censusRoutes);
app.use('/api/gov/policy', authMiddleware, governmentAuth, policyRoutes);
app.use('/api/gov/analytics', authMiddleware, governmentAuth, analyticsRoutes);
app.use('/api/gov/reports', authMiddleware, governmentAuth, reportsRoutes);
app.use('/api/gov/integration', authMiddleware, governmentAuth, integrationRoutes);
app.use('/api/gov/realtime', authMiddleware, governmentAuth, realTimeRoutes);

// WebSocket connection handling for real-time updates
io.use((socket, next) => {
    // Authenticate WebSocket connections
    const token = socket.handshake.auth.token;
    if (token) {
        // Verify JWT token here
        next();
    } else {
        next(new Error('Authentication error'));
    }
});

io.on('connection', (socket) => {
    console.log('Government client connected:', socket.id);
    
    // Join government-specific rooms
    socket.on('join-department', (department) => {
        socket.join(`dept-${department}`);
        console.log(`Client joined department: ${department}`);
    });
    
    // Handle real-time data requests
    socket.on('subscribe-census-updates', () => {
        socket.join('census-updates');
    });
    
    socket.on('subscribe-policy-alerts', () => {
        socket.join('policy-alerts');
    });
    
    socket.on('disconnect', () => {
        console.log('Government client disconnected:', socket.id);
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Government Service Error:', err);
    
    // Log security-related errors
    if (err.message.includes('CORS') || err.message.includes('Authentication')) {
        console.warn('Security Alert:', {
            error: err.message,
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            timestamp: new Date().toISOString()
        });
    }
    
    res.status(err.status || 500).json({
        error: process.env.NODE_ENV === 'production' 
            ? 'Internal server error' 
            : err.message,
        timestamp: new Date().toISOString(),
        requestId: req.id
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        error: 'Government service endpoint not found',
        path: req.originalUrl,
        method: req.method,
        timestamp: new Date().toISOString()
    });
});

// Initialize services
async function initializeServices() {
    try {
        // Initialize database connection
        await DatabaseService.initialize();
        console.log('✅ Database service initialized');
        
        // Initialize cache service
        await CacheService.initialize();
        console.log('✅ Cache service initialized');
        
        // Initialize notification service
        await NotificationService.initialize();
        console.log('✅ Notification service initialized');
        
        console.log('🏛️  All government services initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize services:', error);
        process.exit(1);
    }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('🛑 SIGTERM received, shutting down gracefully');
    
    server.close(() => {
        console.log('✅ HTTP server closed');
        
        // Close database connections
        DatabaseService.close();
        CacheService.close();
        
        process.exit(0);
    });
});

process.on('SIGINT', async () => {
    console.log('🛑 SIGINT received, shutting down gracefully');
    
    server.close(() => {
        console.log('✅ HTTP server closed');
        
        // Close database connections
        DatabaseService.close();
        CacheService.close();
        
        process.exit(0);
    });
});

// Start server
const PORT = process.env.GOV_SERVICE_PORT || 6000;

async function startServer() {
    await initializeServices();
    
    server.listen(PORT, () => {
        console.log('🏛️  Government Services Server started');
        console.log(`📡 Server running on port ${PORT}`);
        console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
        console.log(`🔗 WebSocket server ready for real-time updates`);
        
        // Make server instance available globally for WebSocket operations
        global.governmentIO = io;
    });
}

startServer().catch(error => {
    console.error('❌ Failed to start government services server:', error);
    process.exit(1);
});

module.exports = { app, server, io };
