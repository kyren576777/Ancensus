/**
 * Government Policy Routes
 * Handles policy planning, implementation tracking, and impact analysis
 */

const express = require('express');
const router = express.Router();
const { 
    requirePermission, 
    requireDepartment, 
    requireDataAccess,
    PERMISSION_LEVELS,
    DEPARTMENTS 
} = require('../middleware/governmentAuth');
const PolicyService = require('../services/PolicyService');
const ImpactAnalysisService = require('../services/ImpactAnalysisService');
const MLIntegrationService = require('../services/MLIntegrationService');

/**
 * GET /api/gov/policy/overview
 * Get policy overview and dashboard
 */
router.get('/overview', 
    requirePermission(PERMISSION_LEVELS.READ),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const { status = 'all', department, timeframe = '1year' } = req.query;
            
            const overview = await PolicyService.getOverview({
                status,
                department: department || govUser.department,
                timeframe,
                region: govUser.region,
                userRole: govUser.role,
                accessLevel: govUser.accessLevel
            });
            
            res.json({
                success: true,
                data: overview,
                summary: {
                    totalPolicies: overview.totalPolicies,
                    activePolicies: overview.activePolicies,
                    draftPolicies: overview.draftPolicies,
                    implementedPolicies: overview.implementedPolicies,
                    averageImplementationTime: overview.averageImplementationTime
                }
            });
            
        } catch (error) {
            console.error('Policy overview error:', error);
            res.status(500).json({
                error: 'Failed to load policy overview',
                code: 'POLICY_OVERVIEW_ERROR'
            });
        }
    }
);

/**
 * POST /api/gov/policy/create
 * Create new policy
 */
router.post('/create',
    requirePermission(PERMISSION_LEVELS.WRITE),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const {
                title,
                description,
                objectives,
                targetBeneficiaries,
                budget,
                timeline,
                department,
                priority = 'medium',
                tags = [],
                attachments = []
            } = req.body;
            
            const newPolicy = await PolicyService.createPolicy({
                title,
                description,
                objectives,
                targetBeneficiaries,
                budget,
                timeline,
                department: department || govUser.department,
                priority,
                tags,
                attachments,
                createdBy: govUser.id,
                createdAt: new Date().toISOString(),
                status: 'draft'
            });
            
            // Send real-time notification
            if (global.governmentIO) {
                global.governmentIO.to(`dept-${department || govUser.department}`).emit('policy-created', {
                    message: 'New policy created',
                    policyId: newPolicy.id,
                    title,
                    createdBy: govUser.id,
                    priority,
                    timestamp: new Date().toISOString()
                });
            }
            
            res.status(201).json({
                success: true,
                policy: newPolicy,
                message: 'Policy created successfully'
            });
            
        } catch (error) {
            console.error('Policy creation error:', error);
            res.status(500).json({
                error: 'Failed to create policy',
                code: 'POLICY_CREATE_ERROR'
            });
        }
    }
);

/**
 * GET /api/gov/policy/:id
 * Get specific policy details
 */
router.get('/:id',
    requirePermission(PERMISSION_LEVELS.READ),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const { id } = req.params;
            const { includeHistory = false, includeAnalytics = false } = req.query;
            
            const policy = await PolicyService.getPolicyById({
                id,
                includeHistory: includeHistory === 'true',
                includeAnalytics: includeAnalytics === 'true',
                userRole: govUser.role,
                accessLevel: govUser.accessLevel
            });
            
            if (!policy) {
                return res.status(404).json({
                    error: 'Policy not found',
                    code: 'POLICY_NOT_FOUND'
                });
            }
            
            res.json({
                success: true,
                policy,
                metadata: {
                    accessLevel: govUser.accessLevel,
                    canEdit: policy.department === govUser.department || govUser.accessLevel >= 8,
                    canApprove: govUser.accessLevel >= 9
                }
            });
            
        } catch (error) {
            console.error('Policy retrieval error:', error);
            res.status(500).json({
                error: 'Failed to retrieve policy',
                code: 'POLICY_RETRIEVAL_ERROR'
            });
        }
    }
);

/**
 * PUT /api/gov/policy/:id
 * Update policy
 */
router.put('/:id',
    requirePermission(PERMISSION_LEVELS.WRITE),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const { id } = req.params;
            const updates = req.body;
            
            const updatedPolicy = await PolicyService.updatePolicy({
                id,
                updates,
                updatedBy: govUser.id,
                userRole: govUser.role,
                department: govUser.department
            });
            
            // Send real-time notification
            if (global.governmentIO) {
                global.governmentIO.to(`dept-${updatedPolicy.department}`).emit('policy-updated', {
                    message: 'Policy updated',
                    policyId: id,
                    updatedBy: govUser.id,
                    changes: Object.keys(updates),
                    timestamp: new Date().toISOString()
                });
            }
            
            res.json({
                success: true,
                policy: updatedPolicy,
                message: 'Policy updated successfully'
            });
            
        } catch (error) {
            console.error('Policy update error:', error);
            res.status(500).json({
                error: 'Failed to update policy',
                code: 'POLICY_UPDATE_ERROR'
            });
        }
    }
);

/**
 * POST /api/gov/policy/:id/approve
 * Approve policy for implementation
 */
router.post('/:id/approve',
    requirePermission(PERMISSION_LEVELS.ADMIN),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const { id } = req.params;
            const { comments, conditions = [] } = req.body;
            
            const approvedPolicy = await PolicyService.approvePolicy({
                id,
                approvedBy: govUser.id,
                comments,
                conditions,
                approvedAt: new Date().toISOString()
            });
            
            // Send real-time notification
            if (global.governmentIO) {
                global.governmentIO.to(`dept-${approvedPolicy.department}`).emit('policy-approved', {
                    message: 'Policy approved for implementation',
                    policyId: id,
                    approvedBy: govUser.id,
                    timestamp: new Date().toISOString()
                });
            }
            
            res.json({
                success: true,
                policy: approvedPolicy,
                message: 'Policy approved successfully'
            });
            
        } catch (error) {
            console.error('Policy approval error:', error);
            res.status(500).json({
                error: 'Failed to approve policy',
                code: 'POLICY_APPROVAL_ERROR'
            });
        }
    }
);

/**
 * GET /api/gov/policy/:id/impact-analysis
 * Get policy impact analysis
 */
router.get('/:id/impact-analysis',
    requirePermission(PERMISSION_LEVELS.READ),
    requireDataAccess('all'),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const { id } = req.params;
            const { 
                analysisType = 'comprehensive',
                timeframe = '1year',
                includeProjections = false 
            } = req.query;
            
            const impactAnalysis = await ImpactAnalysisService.analyzePolicyImpact({
                policyId: id,
                analysisType,
                timeframe,
                includeProjections: includeProjections === 'true',
                userRole: govUser.role,
                accessLevel: govUser.accessLevel
            });
            
            res.json({
                success: true,
                analysis: impactAnalysis,
                insights: {
                    overallImpactScore: impactAnalysis.overallImpactScore,
                    beneficiariesReached: impactAnalysis.beneficiariesReached,
                    budgetEfficiency: impactAnalysis.budgetEfficiency,
                    socialImpact: impactAnalysis.socialImpact,
                    economicImpact: impactAnalysis.economicImpact,
                    recommendations: impactAnalysis.recommendations
                }
            });
            
        } catch (error) {
            console.error('Policy impact analysis error:', error);
            res.status(500).json({
                error: 'Failed to analyze policy impact',
                code: 'POLICY_IMPACT_ERROR'
            });
        }
    }
);

/**
 * POST /api/gov/policy/:id/ml-prediction
 * Run ML prediction on policy outcomes
 */
router.post('/:id/ml-prediction',
    requirePermission(PERMISSION_LEVELS.READ),
    requireDataAccess('all'),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const { id } = req.params;
            const {
                predictionType = 'success_probability',
                parameters = {},
                timeHorizon = '2years'
            } = req.body;
            
            const mlPrediction = await MLIntegrationService.predictPolicyOutcome({
                policyId: id,
                predictionType,
                parameters,
                timeHorizon,
                userId: govUser.id,
                userRole: govUser.role
            });
            
            res.json({
                success: true,
                prediction: mlPrediction,
                metadata: {
                    predictionType,
                    confidence: mlPrediction.confidence,
                    modelVersion: mlPrediction.modelVersion,
                    generatedAt: new Date().toISOString()
                }
            });
            
        } catch (error) {
            console.error('Policy ML prediction error:', error);
            res.status(500).json({
                error: 'Failed to generate ML prediction',
                code: 'POLICY_ML_ERROR'
            });
        }
    }
);

/**
 * GET /api/gov/policy/search
 * Search policies with advanced filters
 */
router.get('/search',
    requirePermission(PERMISSION_LEVELS.READ),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const {
                query,
                status,
                department,
                priority,
                tags,
                dateFrom,
                dateTo,
                page = 1,
                limit = 20,
                sortBy = 'created_at',
                sortOrder = 'desc'
            } = req.query;
            
            const searchResults = await PolicyService.searchPolicies({
                query,
                filters: {
                    status,
                    department: department || govUser.department,
                    priority,
                    tags: tags ? tags.split(',') : undefined,
                    dateFrom,
                    dateTo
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
            
            res.json({
                success: true,
                results: searchResults.policies,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: searchResults.totalPages,
                    totalResults: searchResults.totalResults,
                    hasNext: searchResults.hasNext,
                    hasPrev: searchResults.hasPrev
                },
                facets: searchResults.facets
            });
            
        } catch (error) {
            console.error('Policy search error:', error);
            res.status(500).json({
                error: 'Failed to search policies',
                code: 'POLICY_SEARCH_ERROR'
            });
        }
    }
);

/**
 * GET /api/gov/policy/implementation-status
 * Get implementation status across all policies
 */
router.get('/implementation-status',
    requirePermission(PERMISSION_LEVELS.READ),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const { department, region, timeframe = '1year' } = req.query;
            
            const implementationStatus = await PolicyService.getImplementationStatus({
                department: department || govUser.department,
                region: region || govUser.region,
                timeframe,
                userRole: govUser.role,
                accessLevel: govUser.accessLevel
            });
            
            res.json({
                success: true,
                status: implementationStatus,
                summary: {
                    totalPolicies: implementationStatus.totalPolicies,
                    onTrack: implementationStatus.onTrack,
                    delayed: implementationStatus.delayed,
                    completed: implementationStatus.completed,
                    averageProgress: implementationStatus.averageProgress
                }
            });
            
        } catch (error) {
            console.error('Implementation status error:', error);
            res.status(500).json({
                error: 'Failed to get implementation status',
                code: 'IMPLEMENTATION_STATUS_ERROR'
            });
        }
    }
);

/**
 * POST /api/gov/policy/:id/milestone
 * Add implementation milestone
 */
router.post('/:id/milestone',
    requirePermission(PERMISSION_LEVELS.WRITE),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const { id } = req.params;
            const {
                title,
                description,
                targetDate,
                status = 'pending',
                metrics = {}
            } = req.body;
            
            const milestone = await PolicyService.addMilestone({
                policyId: id,
                milestone: {
                    title,
                    description,
                    targetDate: new Date(targetDate),
                    status,
                    metrics,
                    createdBy: govUser.id,
                    createdAt: new Date().toISOString()
                },
                userRole: govUser.role
            });
            
            res.status(201).json({
                success: true,
                milestone,
                message: 'Milestone added successfully'
            });
            
        } catch (error) {
            console.error('Milestone creation error:', error);
            res.status(500).json({
                error: 'Failed to add milestone',
                code: 'MILESTONE_CREATE_ERROR'
            });
        }
    }
);

/**
 * GET /api/gov/policy/budget-analysis
 * Get budget allocation and utilization analysis
 */
router.get('/budget-analysis',
    requirePermission(PERMISSION_LEVELS.READ),
    requireDataAccess('all'),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const { 
                year = new Date().getFullYear(),
                department,
                breakdown = 'department'
            } = req.query;
            
            const budgetAnalysis = await PolicyService.getBudgetAnalysis({
                year: parseInt(year),
                department: department || govUser.department,
                breakdown,
                region: govUser.region,
                userRole: govUser.role
            });
            
            res.json({
                success: true,
                analysis: budgetAnalysis,
                summary: {
                    totalAllocated: budgetAnalysis.totalAllocated,
                    totalUtilized: budgetAnalysis.totalUtilized,
                    utilizationRate: budgetAnalysis.utilizationRate,
                    savings: budgetAnalysis.savings,
                    overruns: budgetAnalysis.overruns
                }
            });
            
        } catch (error) {
            console.error('Budget analysis error:', error);
            res.status(500).json({
                error: 'Failed to analyze budget',
                code: 'BUDGET_ANALYSIS_ERROR'
            });
        }
    }
);

/**
 * POST /api/gov/policy/comparative-analysis
 * Compare multiple policies
 */
router.post('/comparative-analysis',
    requirePermission(PERMISSION_LEVELS.READ),
    requireDataAccess('all'),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const {
                policyIds,
                comparisonMetrics = ['budget', 'impact', 'timeline'],
                includeRecommendations = true
            } = req.body;
            
            const comparison = await ImpactAnalysisService.comparePolicies({
                policyIds,
                comparisonMetrics,
                includeRecommendations,
                userRole: govUser.role,
                accessLevel: govUser.accessLevel
            });
            
            res.json({
                success: true,
                comparison,
                insights: {
                    bestPerforming: comparison.bestPerforming,
                    mostEfficient: comparison.mostEfficient,
                    recommendations: comparison.recommendations,
                    keyDifferences: comparison.keyDifferences
                }
            });
            
        } catch (error) {
            console.error('Policy comparison error:', error);
            res.status(500).json({
                error: 'Failed to compare policies',
                code: 'POLICY_COMPARISON_ERROR'
            });
        }
    }
);

module.exports = router;
