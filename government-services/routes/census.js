/**
 * Government Census Routes
 * Handles census data collection, management, and analysis
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const { 
    requirePermission, 
    requireDepartment, 
    requireDataAccess,
    requireRegionalAccess,
    governmentValidation,
    handleValidationErrors,
    PERMISSION_LEVELS,
    DEPARTMENTS 
} = require('../middleware/governmentAuth');
const CensusService = require('../services/CensusService');
const DataValidationService = require('../services/DataValidationService');
const MLIntegrationService = require('../services/MLIntegrationService');

// Configure multer for file uploads
const upload = multer({
    dest: 'uploads/census/',
    limits: {
        fileSize: 100 * 1024 * 1024, // 100MB limit
        files: 10
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            'text/csv',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/json',
            'text/plain'
        ];
        
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only CSV, Excel, JSON, and text files are allowed.'));
        }
    }
});

/**
 * GET /api/gov/census/overview
 * Get census data overview
 */
router.get('/overview', 
    requirePermission(PERMISSION_LEVELS.READ),
    requireDepartment(DEPARTMENTS.CENSUS),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const { year, state, district } = req.query;
            
            const overview = await CensusService.getOverview({
                year: year ? parseInt(year) : undefined,
                state: state || govUser.region,
                district,
                userRole: govUser.role,
                department: govUser.department
            });
            
            res.json({
                success: true,
                data: overview,
                metadata: {
                    generatedAt: new Date().toISOString(),
                    filters: { year, state: state || govUser.region, district },
                    userAccess: govUser.accessLevel
                }
            });
            
        } catch (error) {
            console.error('Census overview error:', error);
            res.status(500).json({
                error: 'Failed to load census overview',
                code: 'CENSUS_OVERVIEW_ERROR'
            });
        }
    }
);

/**
 * POST /api/gov/census/upload
 * Upload census data files
 */
router.post('/upload',
    requirePermission(PERMISSION_LEVELS.WRITE),
    requireDepartment(DEPARTMENTS.CENSUS),
    upload.array('censusFiles', 10),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const files = req.files;
            const { 
                year, 
                state, 
                district, 
                dataType, 
                description,
                validateData = true 
            } = req.body;
            
            if (!files || files.length === 0) {
                return res.status(400).json({
                    error: 'No files uploaded',
                    code: 'NO_FILES'
                });
            }
            
            // Process uploaded files
            const uploadResults = await CensusService.processUploadedFiles({
                files,
                metadata: {
                    year: parseInt(year),
                    state,
                    district,
                    dataType,
                    description,
                    uploadedBy: govUser.id,
                    uploadedAt: new Date().toISOString()
                },
                validateData: validateData === 'true',
                userRole: govUser.role
            });
            
            // Send real-time notification
            if (global.governmentIO) {
                global.governmentIO.to(`dept-${DEPARTMENTS.CENSUS}`).emit('census-upload', {
                    message: 'New census data uploaded',
                    uploadedBy: govUser.id,
                    files: files.length,
                    state,
                    district,
                    timestamp: new Date().toISOString()
                });
            }
            
            res.json({
                success: true,
                data: uploadResults,
                summary: {
                    filesProcessed: files.length,
                    recordsImported: uploadResults.totalRecords,
                    validationErrors: uploadResults.validationErrors?.length || 0,
                    processingTime: uploadResults.processingTime
                }
            });
            
        } catch (error) {
            console.error('Census upload error:', error);
            res.status(500).json({
                error: 'Failed to upload census data',
                code: 'CENSUS_UPLOAD_ERROR',
                details: error.message
            });
        }
    }
);

/**
 * GET /api/gov/census/data
 * Get census data with filtering and pagination
 */
router.get('/data',
    requirePermission(PERMISSION_LEVELS.READ),
    requireDepartment(DEPARTMENTS.CENSUS),
    requireRegionalAccess,
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const {
                year,
                state,
                district,
                village,
                dataType,
                page = 1,
                limit = 100,
                sortBy = 'created_at',
                sortOrder = 'desc',
                format = 'json'
            } = req.query;
            
            const censusData = await CensusService.getCensusData({
                filters: {
                    year: year ? parseInt(year) : undefined,
                    state: state || govUser.region,
                    district,
                    village,
                    dataType
                },
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit)
                },
                sorting: {
                    sortBy,
                    sortOrder
                },
                userRole: govUser.role,
                accessLevel: govUser.accessLevel
            });
            
            if (format === 'csv') {
                const csvData = await CensusService.exportToCSV(censusData.records);
                res.setHeader('Content-Type', 'text/csv');
                res.setHeader('Content-Disposition', 'attachment; filename=census-data.csv');
                return res.send(csvData);
            }
            
            res.json({
                success: true,
                data: censusData.records,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: censusData.totalPages,
                    totalRecords: censusData.totalRecords,
                    hasNext: censusData.hasNext,
                    hasPrev: censusData.hasPrev
                },
                filters: {
                    year,
                    state: state || govUser.region,
                    district,
                    village,
                    dataType
                }
            });
            
        } catch (error) {
            console.error('Census data retrieval error:', error);
            res.status(500).json({
                error: 'Failed to retrieve census data',
                code: 'CENSUS_DATA_ERROR'
            });
        }
    }
);

/**
 * POST /api/gov/census/validate
 * Validate census data quality
 */
router.post('/validate',
    requirePermission(PERMISSION_LEVELS.READ),
    requireDepartment(DEPARTMENTS.CENSUS),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const { datasetId, validationRules, strictMode = false } = req.body;
            
            const validationResults = await DataValidationService.validateCensusData({
                datasetId,
                validationRules,
                strictMode,
                userId: govUser.id,
                userRole: govUser.role
            });
            
            res.json({
                success: true,
                validation: validationResults,
                summary: {
                    totalRecords: validationResults.totalRecords,
                    validRecords: validationResults.validRecords,
                    invalidRecords: validationResults.invalidRecords,
                    validationRate: validationResults.validationRate,
                    criticalErrors: validationResults.criticalErrors?.length || 0,
                    warnings: validationResults.warnings?.length || 0
                }
            });
            
        } catch (error) {
            console.error('Census validation error:', error);
            res.status(500).json({
                error: 'Failed to validate census data',
                code: 'CENSUS_VALIDATION_ERROR'
            });
        }
    }
);

/**
 * GET /api/gov/census/analytics
 * Get census data analytics and insights
 */
router.get('/analytics',
    requirePermission(PERMISSION_LEVELS.READ),
    requireDepartment(DEPARTMENTS.CENSUS),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const {
                analysisType = 'demographic',
                timeframe = '1year',
                compareWith,
                includeProjections = false
            } = req.query;
            
            const analytics = await CensusService.getAnalytics({
                analysisType,
                timeframe,
                compareWith,
                includeProjections: includeProjections === 'true',
                region: govUser.region,
                userRole: govUser.role,
                accessLevel: govUser.accessLevel
            });
            
            res.json({
                success: true,
                analytics,
                insights: {
                    keyTrends: analytics.keyTrends,
                    significantChanges: analytics.significantChanges,
                    recommendations: analytics.recommendations,
                    dataQuality: analytics.dataQuality
                }
            });
            
        } catch (error) {
            console.error('Census analytics error:', error);
            res.status(500).json({
                error: 'Failed to generate census analytics',
                code: 'CENSUS_ANALYTICS_ERROR'
            });
        }
    }
);

/**
 * POST /api/gov/census/ml-analysis
 * Run ML analysis on census data
 */
router.post('/ml-analysis',
    requirePermission(PERMISSION_LEVELS.READ),
    requireDepartment(DEPARTMENTS.CENSUS),
    requireDataAccess('all'),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const {
                analysisType,
                datasetId,
                parameters,
                includeVisualization = false
            } = req.body;
            
            const mlAnalysis = await MLIntegrationService.runCensusAnalysis({
                analysisType,
                datasetId,
                parameters,
                includeVisualization,
                userId: govUser.id,
                userRole: govUser.role
            });
            
            res.json({
                success: true,
                analysis: mlAnalysis,
                metadata: {
                    analysisType,
                    processedAt: new Date().toISOString(),
                    processingTime: mlAnalysis.processingTime,
                    confidence: mlAnalysis.confidence
                }
            });
            
        } catch (error) {
            console.error('Census ML analysis error:', error);
            res.status(500).json({
                error: 'Failed to run ML analysis on census data',
                code: 'CENSUS_ML_ERROR'
            });
        }
    }
);

/**
 * GET /api/gov/census/reports
 * Generate census reports
 */
router.get('/reports',
    requirePermission(PERMISSION_LEVELS.READ),
    requireDepartment(DEPARTMENTS.CENSUS),
    requireDataAccess('export'),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const {
                reportType = 'summary',
                year,
                state,
                district,
                format = 'pdf',
                includeCharts = true
            } = req.query;
            
            const report = await CensusService.generateReport({
                reportType,
                filters: {
                    year: year ? parseInt(year) : undefined,
                    state: state || govUser.region,
                    district
                },
                format,
                includeCharts: includeCharts === 'true',
                generatedBy: govUser.id,
                userRole: govUser.role
            });
            
            if (format === 'pdf') {
                res.setHeader('Content-Type', 'application/pdf');
                res.setHeader('Content-Disposition', `attachment; filename=census-report-${Date.now()}.pdf`);
                return res.send(report.buffer);
            }
            
            res.json({
                success: true,
                report,
                metadata: {
                    reportType,
                    generatedAt: new Date().toISOString(),
                    generatedBy: govUser.id,
                    filters: { year, state: state || govUser.region, district }
                }
            });
            
        } catch (error) {
            console.error('Census report error:', error);
            res.status(500).json({
                error: 'Failed to generate census report',
                code: 'CENSUS_REPORT_ERROR'
            });
        }
    }
);

/**
 * POST /api/gov/census/bulk-update
 * Bulk update census records
 */
router.post('/bulk-update',
    requirePermission(PERMISSION_LEVELS.WRITE),
    requireDepartment(DEPARTMENTS.CENSUS),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const { updates, filters, dryRun = false } = req.body;
            
            const bulkUpdateResult = await CensusService.bulkUpdate({
                updates,
                filters,
                dryRun,
                userId: govUser.id,
                userRole: govUser.role
            });
            
            if (!dryRun && global.governmentIO) {
                global.governmentIO.to(`dept-${DEPARTMENTS.CENSUS}`).emit('census-bulk-update', {
                    message: 'Bulk census data update completed',
                    updatedBy: govUser.id,
                    recordsAffected: bulkUpdateResult.recordsAffected,
                    timestamp: new Date().toISOString()
                });
            }
            
            res.json({
                success: true,
                result: bulkUpdateResult,
                summary: {
                    recordsAffected: bulkUpdateResult.recordsAffected,
                    successfulUpdates: bulkUpdateResult.successfulUpdates,
                    failedUpdates: bulkUpdateResult.failedUpdates,
                    dryRun
                }
            });
            
        } catch (error) {
            console.error('Census bulk update error:', error);
            res.status(500).json({
                error: 'Failed to perform bulk update',
                code: 'CENSUS_BULK_UPDATE_ERROR'
            });
        }
    }
);

/**
 * GET /api/gov/census/quality-metrics
 * Get data quality metrics
 */
router.get('/quality-metrics',
    requirePermission(PERMISSION_LEVELS.READ),
    requireDepartment(DEPARTMENTS.CENSUS),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const { datasetId, timeframe = '1month' } = req.query;
            
            const qualityMetrics = await DataValidationService.getQualityMetrics({
                datasetId,
                timeframe,
                region: govUser.region,
                userRole: govUser.role
            });
            
            res.json({
                success: true,
                metrics: qualityMetrics,
                summary: {
                    overallQualityScore: qualityMetrics.overallQualityScore,
                    completenessScore: qualityMetrics.completenessScore,
                    accuracyScore: qualityMetrics.accuracyScore,
                    consistencyScore: qualityMetrics.consistencyScore,
                    timelinessScore: qualityMetrics.timelinessScore
                }
            });
            
        } catch (error) {
            console.error('Census quality metrics error:', error);
            res.status(500).json({
                error: 'Failed to get quality metrics',
                code: 'CENSUS_QUALITY_ERROR'
            });
        }
    }
);

/**
 * POST /api/gov/census/schedule-collection
 * Schedule census data collection
 */
router.post('/schedule-collection',
    requirePermission(PERMISSION_LEVELS.WRITE),
    requireDepartment(DEPARTMENTS.CENSUS),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const {
                collectionType,
                targetAreas,
                startDate,
                endDate,
                assignedTeams,
                priority = 'medium'
            } = req.body;
            
            const scheduledCollection = await CensusService.scheduleCollection({
                collectionType,
                targetAreas,
                startDate: new Date(startDate),
                endDate: new Date(endDate),
                assignedTeams,
                priority,
                scheduledBy: govUser.id,
                department: govUser.department
            });
            
            // Notify assigned teams
            if (global.governmentIO) {
                assignedTeams.forEach(teamId => {
                    global.governmentIO.to(`team-${teamId}`).emit('collection-scheduled', {
                        message: 'New census collection scheduled',
                        collectionId: scheduledCollection.id,
                        startDate,
                        endDate,
                        priority,
                        timestamp: new Date().toISOString()
                    });
                });
            }
            
            res.json({
                success: true,
                collection: scheduledCollection,
                notification: {
                    teamsNotified: assignedTeams.length,
                    scheduledFor: startDate,
                    priority
                }
            });
            
        } catch (error) {
            console.error('Census collection scheduling error:', error);
            res.status(500).json({
                error: 'Failed to schedule census collection',
                code: 'CENSUS_SCHEDULE_ERROR'
            });
        }
    }
);

module.exports = router;
