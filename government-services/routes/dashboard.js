/**
 * Government Dashboard Routes
 * Provides comprehensive dashboards for government officials
 */

const express = require('express');
const router = express.Router();
const { requirePermission, requireDataAccess, PERMISSION_LEVELS } = require('../middleware/governmentAuth');
const DashboardService = require('../services/DashboardService');
const AnalyticsService = require('../services/AnalyticsService');
const CensusService = require('../services/CensusService');

/**
 * GET /api/gov/dashboard/overview
 * Get comprehensive dashboard overview
 */
router.get('/overview', requirePermission(PERMISSION_LEVELS.READ), async (req, res) => {
    try {
        const govUser = req.govUser;
        const { timeframe = '1year', region } = req.query;
        
        // Get dashboard data based on user's access level
        const dashboardData = await DashboardService.getOverview({
            userId: govUser.id,
            role: govUser.role,
            department: govUser.department,
            region: region || govUser.region,
            timeframe,
            accessLevel: govUser.accessLevel
        });
        
        res.json({
            success: true,
            data: dashboardData,
            metadata: {
                generatedAt: new Date().toISOString(),
                timeframe,
                region: region || govUser.region,
                userRole: govUser.role
            }
        });
        
    } catch (error) {
        console.error('Dashboard overview error:', error);
        res.status(500).json({
            error: 'Failed to load dashboard overview',
            code: 'DASHBOARD_ERROR'
        });
    }
});

/**
 * GET /api/gov/dashboard/population-stats
 * Get population statistics and demographics
 */
router.get('/population-stats', requirePermission(PERMISSION_LEVELS.READ), async (req, res) => {
    try {
        const govUser = req.govUser;
        const { 
            state, 
            district, 
            year = new Date().getFullYear(),
            breakdown = 'age_gender'
        } = req.query;
        
        const populationStats = await DashboardService.getPopulationStatistics({
            state: state || govUser.region,
            district,
            year: parseInt(year),
            breakdown,
            userRole: govUser.role,
            department: govUser.department
        });
        
        res.json({
            success: true,
            data: populationStats,
            filters: {
                state: state || govUser.region,
                district,
                year: parseInt(year),
                breakdown
            }
        });
        
    } catch (error) {
        console.error('Population stats error:', error);
        res.status(500).json({
            error: 'Failed to load population statistics',
            code: 'POPULATION_STATS_ERROR'
        });
    }
});

/**
 * GET /api/gov/dashboard/census-progress
 * Get census data collection progress
 */
router.get('/census-progress', requirePermission(PERMISSION_LEVELS.READ), async (req, res) => {
    try {
        const govUser = req.govUser;
        const { year = new Date().getFullYear(), level = 'district' } = req.query;
        
        const censusProgress = await CensusService.getCollectionProgress({
            year: parseInt(year),
            level,
            region: govUser.region,
            department: govUser.department,
            userRole: govUser.role
        });
        
        res.json({
            success: true,
            data: censusProgress,
            summary: {
                totalTargets: censusProgress.totalTargets,
                completed: censusProgress.completed,
                completionRate: censusProgress.completionRate,
                pendingAreas: censusProgress.pendingAreas?.length || 0
            }
        });
        
    } catch (error) {
        console.error('Census progress error:', error);
        res.status(500).json({
            error: 'Failed to load census progress',
            code: 'CENSUS_PROGRESS_ERROR'
        });
    }
});

/**
 * GET /api/gov/dashboard/policy-impact
 * Get policy impact analysis
 */
router.get('/policy-impact', requirePermission(PERMISSION_LEVELS.READ), async (req, res) => {
    try {
        const govUser = req.govUser;
        const { policyId, timeframe = '6months' } = req.query;
        
        const policyImpact = await AnalyticsService.getPolicyImpactAnalysis({
            policyId,
            timeframe,
            region: govUser.region,
            department: govUser.department,
            userRole: govUser.role
        });
        
        res.json({
            success: true,
            data: policyImpact,
            analysis: {
                effectivenessScore: policyImpact.effectivenessScore,
                beneficiariesReached: policyImpact.beneficiariesReached,
                budgetUtilization: policyImpact.budgetUtilization,
                recommendations: policyImpact.recommendations
            }
        });
        
    } catch (error) {
        console.error('Policy impact error:', error);
        res.status(500).json({
            error: 'Failed to load policy impact analysis',
            code: 'POLICY_IMPACT_ERROR'
        });
    }
});

/**
 * GET /api/gov/dashboard/resource-allocation
 * Get resource allocation insights
 */
router.get('/resource-allocation', requirePermission(PERMISSION_LEVELS.READ), async (req, res) => {
    try {
        const govUser = req.govUser;
        const { sector, year = new Date().getFullYear() } = req.query;
        
        const resourceAllocation = await DashboardService.getResourceAllocation({
            sector,
            year: parseInt(year),
            region: govUser.region,
            department: govUser.department,
            userRole: govUser.role
        });
        
        res.json({
            success: true,
            data: resourceAllocation,
            insights: {
                totalBudget: resourceAllocation.totalBudget,
                utilized: resourceAllocation.utilized,
                utilizationRate: resourceAllocation.utilizationRate,
                topAllocations: resourceAllocation.topAllocations,
                underutilizedAreas: resourceAllocation.underutilizedAreas
            }
        });
        
    } catch (error) {
        console.error('Resource allocation error:', error);
        res.status(500).json({
            error: 'Failed to load resource allocation data',
            code: 'RESOURCE_ALLOCATION_ERROR'
        });
    }
});

/**
 * GET /api/gov/dashboard/demographic-trends
 * Get demographic trends and projections
 */
router.get('/demographic-trends', requirePermission(PERMISSION_LEVELS.READ), async (req, res) => {
    try {
        const govUser = req.govUser;
        const { 
            metric = 'population_growth',
            years = 10,
            includeProjections = true
        } = req.query;
        
        const demographicTrends = await AnalyticsService.getDemographicTrends({
            metric,
            years: parseInt(years),
            includeProjections: includeProjections === 'true',
            region: govUser.region,
            department: govUser.department
        });
        
        res.json({
            success: true,
            data: demographicTrends,
            trends: {
                currentTrend: demographicTrends.currentTrend,
                growthRate: demographicTrends.growthRate,
                projections: demographicTrends.projections,
                keyInsights: demographicTrends.keyInsights
            }
        });
        
    } catch (error) {
        console.error('Demographic trends error:', error);
        res.status(500).json({
            error: 'Failed to load demographic trends',
            code: 'DEMOGRAPHIC_TRENDS_ERROR'
        });
    }
});

/**
 * GET /api/gov/dashboard/health-indicators
 * Get health and wellness indicators
 */
router.get('/health-indicators', requirePermission(PERMISSION_LEVELS.READ), async (req, res) => {
    try {
        const govUser = req.govUser;
        const { indicator = 'all', ageGroup, gender } = req.query;
        
        const healthIndicators = await DashboardService.getHealthIndicators({
            indicator,
            ageGroup,
            gender,
            region: govUser.region,
            department: govUser.department
        });
        
        res.json({
            success: true,
            data: healthIndicators,
            summary: {
                overallHealthIndex: healthIndicators.overallHealthIndex,
                criticalAreas: healthIndicators.criticalAreas,
                improvements: healthIndicators.improvements,
                recommendations: healthIndicators.recommendations
            }
        });
        
    } catch (error) {
        console.error('Health indicators error:', error);
        res.status(500).json({
            error: 'Failed to load health indicators',
            code: 'HEALTH_INDICATORS_ERROR'
        });
    }
});

/**
 * GET /api/gov/dashboard/education-metrics
 * Get education system metrics
 */
router.get('/education-metrics', requirePermission(PERMISSION_LEVELS.READ), async (req, res) => {
    try {
        const govUser = req.govUser;
        const { level = 'all', year = new Date().getFullYear() } = req.query;
        
        const educationMetrics = await DashboardService.getEducationMetrics({
            level,
            year: parseInt(year),
            region: govUser.region,
            department: govUser.department
        });
        
        res.json({
            success: true,
            data: educationMetrics,
            metrics: {
                literacyRate: educationMetrics.literacyRate,
                enrollmentRate: educationMetrics.enrollmentRate,
                dropoutRate: educationMetrics.dropoutRate,
                infrastructureIndex: educationMetrics.infrastructureIndex,
                qualityIndex: educationMetrics.qualityIndex
            }
        });
        
    } catch (error) {
        console.error('Education metrics error:', error);
        res.status(500).json({
            error: 'Failed to load education metrics',
            code: 'EDUCATION_METRICS_ERROR'
        });
    }
});

/**
 * GET /api/gov/dashboard/economic-indicators
 * Get economic development indicators
 */
router.get('/economic-indicators', requirePermission(PERMISSION_LEVELS.READ), async (req, res) => {
    try {
        const govUser = req.govUser;
        const { sector = 'all', timeframe = '1year' } = req.query;
        
        const economicIndicators = await AnalyticsService.getEconomicIndicators({
            sector,
            timeframe,
            region: govUser.region,
            department: govUser.department
        });
        
        res.json({
            success: true,
            data: economicIndicators,
            indicators: {
                gdpGrowth: economicIndicators.gdpGrowth,
                employmentRate: economicIndicators.employmentRate,
                povertyIndex: economicIndicators.povertyIndex,
                developmentIndex: economicIndicators.developmentIndex,
                industrialGrowth: economicIndicators.industrialGrowth
            }
        });
        
    } catch (error) {
        console.error('Economic indicators error:', error);
        res.status(500).json({
            error: 'Failed to load economic indicators',
            code: 'ECONOMIC_INDICATORS_ERROR'
        });
    }
});

/**
 * POST /api/gov/dashboard/custom-report
 * Generate custom dashboard report
 */
router.post('/custom-report', 
    requirePermission(PERMISSION_LEVELS.READ),
    requireDataAccess('export'),
    async (req, res) => {
        try {
            const govUser = req.govUser;
            const {
                reportType,
                parameters,
                format = 'json',
                includeCharts = false
            } = req.body;
            
            const customReport = await DashboardService.generateCustomReport({
                reportType,
                parameters,
                format,
                includeCharts,
                userId: govUser.id,
                userRole: govUser.role,
                department: govUser.department,
                region: govUser.region
            });
            
            res.json({
                success: true,
                report: customReport,
                metadata: {
                    generatedBy: govUser.id,
                    generatedAt: new Date().toISOString(),
                    reportType,
                    format
                }
            });
            
        } catch (error) {
            console.error('Custom report error:', error);
            res.status(500).json({
                error: 'Failed to generate custom report',
                code: 'CUSTOM_REPORT_ERROR'
            });
        }
    }
);

/**
 * GET /api/gov/dashboard/alerts
 * Get system alerts and notifications
 */
router.get('/alerts', requirePermission(PERMISSION_LEVELS.READ), async (req, res) => {
    try {
        const govUser = req.govUser;
        const { priority = 'all', status = 'active' } = req.query;
        
        const alerts = await DashboardService.getSystemAlerts({
            priority,
            status,
            userId: govUser.id,
            department: govUser.department,
            region: govUser.region
        });
        
        res.json({
            success: true,
            alerts,
            summary: {
                total: alerts.length,
                critical: alerts.filter(a => a.priority === 'critical').length,
                high: alerts.filter(a => a.priority === 'high').length,
                medium: alerts.filter(a => a.priority === 'medium').length,
                low: alerts.filter(a => a.priority === 'low').length
            }
        });
        
    } catch (error) {
        console.error('Alerts error:', error);
        res.status(500).json({
            error: 'Failed to load alerts',
            code: 'ALERTS_ERROR'
        });
    }
});

module.exports = router;
