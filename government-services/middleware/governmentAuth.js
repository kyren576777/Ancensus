/**
 * Government Authentication Middleware
 * Handles role-based access control for government officials
 */

const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');

// Government role hierarchy
const GOVERNMENT_ROLES = {
    SUPER_ADMIN: 'super_admin',
    MINISTRY_HEAD: 'ministry_head',
    DEPARTMENT_HEAD: 'department_head',
    SENIOR_OFFICER: 'senior_officer',
    OFFICER: 'officer',
    DATA_ANALYST: 'data_analyst',
    FIELD_WORKER: 'field_worker'
};

// Permission levels
const PERMISSION_LEVELS = {
    READ: 'read',
    WRITE: 'write',
    DELETE: 'delete',
    ADMIN: 'admin'
};

// Department types
const DEPARTMENTS = {
    CENSUS: 'census',
    STATISTICS: 'statistics',
    PLANNING: 'planning',
    HEALTH: 'health',
    EDUCATION: 'education',
    RURAL_DEVELOPMENT: 'rural_development',
    URBAN_DEVELOPMENT: 'urban_development',
    SOCIAL_WELFARE: 'social_welfare',
    FINANCE: 'finance',
    IT: 'it'
};

/**
 * Role-based access control matrix
 */
const ROLE_PERMISSIONS = {
    [GOVERNMENT_ROLES.SUPER_ADMIN]: {
        departments: Object.values(DEPARTMENTS),
        permissions: [PERMISSION_LEVELS.READ, PERMISSION_LEVELS.WRITE, PERMISSION_LEVELS.DELETE, PERMISSION_LEVELS.ADMIN],
        canAccessAllData: true,
        canManageUsers: true,
        canExportData: true,
        canViewSensitiveData: true
    },
    [GOVERNMENT_ROLES.MINISTRY_HEAD]: {
        departments: Object.values(DEPARTMENTS),
        permissions: [PERMISSION_LEVELS.READ, PERMISSION_LEVELS.WRITE, PERMISSION_LEVELS.DELETE],
        canAccessAllData: true,
        canManageUsers: false,
        canExportData: true,
        canViewSensitiveData: true
    },
    [GOVERNMENT_ROLES.DEPARTMENT_HEAD]: {
        departments: [], // Set based on user's department
        permissions: [PERMISSION_LEVELS.READ, PERMISSION_LEVELS.WRITE, PERMISSION_LEVELS.DELETE],
        canAccessAllData: false,
        canManageUsers: false,
        canExportData: true,
        canViewSensitiveData: true
    },
    [GOVERNMENT_ROLES.SENIOR_OFFICER]: {
        departments: [], // Set based on user's department
        permissions: [PERMISSION_LEVELS.READ, PERMISSION_LEVELS.WRITE],
        canAccessAllData: false,
        canManageUsers: false,
        canExportData: true,
        canViewSensitiveData: false
    },
    [GOVERNMENT_ROLES.OFFICER]: {
        departments: [], // Set based on user's department
        permissions: [PERMISSION_LEVELS.READ, PERMISSION_LEVELS.WRITE],
        canAccessAllData: false,
        canManageUsers: false,
        canExportData: false,
        canViewSensitiveData: false
    },
    [GOVERNMENT_ROLES.DATA_ANALYST]: {
        departments: [DEPARTMENTS.STATISTICS, DEPARTMENTS.CENSUS],
        permissions: [PERMISSION_LEVELS.READ],
        canAccessAllData: false,
        canManageUsers: false,
        canExportData: true,
        canViewSensitiveData: false
    },
    [GOVERNMENT_ROLES.FIELD_WORKER]: {
        departments: [], // Set based on user's department
        permissions: [PERMISSION_LEVELS.READ],
        canAccessAllData: false,
        canManageUsers: false,
        canExportData: false,
        canViewSensitiveData: false
    }
};

/**
 * Government authentication middleware
 */
const governmentAuth = async (req, res, next) => {
    try {
        const user = req.user;
        
        if (!user) {
            return res.status(401).json({
                error: 'Authentication required',
                code: 'AUTH_REQUIRED'
            });
        }
        
        // Check if user has government role
        if (!user.role || !Object.values(GOVERNMENT_ROLES).includes(user.role)) {
            return res.status(403).json({
                error: 'Government access required',
                code: 'GOV_ACCESS_REQUIRED'
            });
        }
        
        // Check if user account is active
        if (user.status !== 'active') {
            return res.status(403).json({
                error: 'Account is not active',
                code: 'ACCOUNT_INACTIVE'
            });
        }
        
        // Add government-specific user data
        req.govUser = {
            ...user,
            permissions: ROLE_PERMISSIONS[user.role] || {},
            department: user.department,
            region: user.region,
            accessLevel: getAccessLevel(user.role)
        };
        
        // Log government access
        console.log('Government Access:', {
            userId: user.id,
            role: user.role,
            department: user.department,
            endpoint: req.path,
            method: req.method,
            ip: req.ip,
            timestamp: new Date().toISOString()
        });
        
        next();
    } catch (error) {
        console.error('Government auth error:', error);
        res.status(500).json({
            error: 'Authentication service error',
            code: 'AUTH_SERVICE_ERROR'
        });
    }
};

/**
 * Check specific permission
 */
const requirePermission = (permission) => {
    return (req, res, next) => {
        const govUser = req.govUser;
        
        if (!govUser) {
            return res.status(401).json({
                error: 'Government authentication required',
                code: 'GOV_AUTH_REQUIRED'
            });
        }
        
        const userPermissions = govUser.permissions.permissions || [];
        
        if (!userPermissions.includes(permission)) {
            return res.status(403).json({
                error: `Permission '${permission}' required`,
                code: 'INSUFFICIENT_PERMISSIONS',
                required: permission,
                current: userPermissions
            });
        }
        
        next();
    };
};

/**
 * Check department access
 */
const requireDepartment = (department) => {
    return (req, res, next) => {
        const govUser = req.govUser;
        
        if (!govUser) {
            return res.status(401).json({
                error: 'Government authentication required',
                code: 'GOV_AUTH_REQUIRED'
            });
        }
        
        const userDepartments = govUser.permissions.departments || [];
        const userDepartment = govUser.department;
        
        // Super admin and ministry head can access all departments
        if (govUser.role === GOVERNMENT_ROLES.SUPER_ADMIN || 
            govUser.role === GOVERNMENT_ROLES.MINISTRY_HEAD) {
            return next();
        }
        
        // Check if user has access to the required department
        if (!userDepartments.includes(department) && userDepartment !== department) {
            return res.status(403).json({
                error: `Access to department '${department}' required`,
                code: 'DEPARTMENT_ACCESS_DENIED',
                required: department,
                current: userDepartment
            });
        }
        
        next();
    };
};

/**
 * Check data access level
 */
const requireDataAccess = (level) => {
    return (req, res, next) => {
        const govUser = req.govUser;
        
        if (!govUser) {
            return res.status(401).json({
                error: 'Government authentication required',
                code: 'GOV_AUTH_REQUIRED'
            });
        }
        
        const permissions = govUser.permissions;
        
        switch (level) {
            case 'all':
                if (!permissions.canAccessAllData) {
                    return res.status(403).json({
                        error: 'Access to all data required',
                        code: 'ALL_DATA_ACCESS_DENIED'
                    });
                }
                break;
                
            case 'sensitive':
                if (!permissions.canViewSensitiveData) {
                    return res.status(403).json({
                        error: 'Access to sensitive data required',
                        code: 'SENSITIVE_DATA_ACCESS_DENIED'
                    });
                }
                break;
                
            case 'export':
                if (!permissions.canExportData) {
                    return res.status(403).json({
                        error: 'Data export permission required',
                        code: 'EXPORT_ACCESS_DENIED'
                    });
                }
                break;
        }
        
        next();
    };
};

/**
 * Regional access control
 */
const requireRegionalAccess = (req, res, next) => {
    const govUser = req.govUser;
    const requestedRegion = req.params.region || req.query.region;
    
    if (!govUser) {
        return res.status(401).json({
            error: 'Government authentication required',
            code: 'GOV_AUTH_REQUIRED'
        });
    }
    
    // Super admin and ministry head can access all regions
    if (govUser.role === GOVERNMENT_ROLES.SUPER_ADMIN || 
        govUser.role === GOVERNMENT_ROLES.MINISTRY_HEAD) {
        return next();
    }
    
    // Check if user has access to the requested region
    if (requestedRegion && govUser.region && govUser.region !== requestedRegion) {
        return res.status(403).json({
            error: 'Regional access denied',
            code: 'REGIONAL_ACCESS_DENIED',
            userRegion: govUser.region,
            requestedRegion: requestedRegion
        });
    }
    
    next();
};

/**
 * Get access level based on role
 */
function getAccessLevel(role) {
    const levels = {
        [GOVERNMENT_ROLES.SUPER_ADMIN]: 10,
        [GOVERNMENT_ROLES.MINISTRY_HEAD]: 9,
        [GOVERNMENT_ROLES.DEPARTMENT_HEAD]: 8,
        [GOVERNMENT_ROLES.SENIOR_OFFICER]: 6,
        [GOVERNMENT_ROLES.OFFICER]: 4,
        [GOVERNMENT_ROLES.DATA_ANALYST]: 3,
        [GOVERNMENT_ROLES.FIELD_WORKER]: 1
    };
    
    return levels[role] || 0;
}

/**
 * Validation schemas for government requests
 */
const governmentValidation = {
    createUser: [
        body('email').isEmail().normalizeEmail(),
        body('role').isIn(Object.values(GOVERNMENT_ROLES)),
        body('department').isIn(Object.values(DEPARTMENTS)),
        body('region').optional().isString().trim(),
        body('employeeId').isString().trim().isLength({ min: 5, max: 20 })
    ],
    
    updateUser: [
        body('role').optional().isIn(Object.values(GOVERNMENT_ROLES)),
        body('department').optional().isIn(Object.values(DEPARTMENTS)),
        body('region').optional().isString().trim(),
        body('status').optional().isIn(['active', 'inactive', 'suspended'])
    ],
    
    censusData: [
        body('state').isString().trim(),
        body('district').isString().trim(),
        body('year').isInt({ min: 1900, max: new Date().getFullYear() }),
        body('data').isObject()
    ]
};

/**
 * Handle validation errors
 */
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            error: 'Validation failed',
            code: 'VALIDATION_ERROR',
            details: errors.array()
        });
    }
    next();
};

module.exports = {
    governmentAuth,
    requirePermission,
    requireDepartment,
    requireDataAccess,
    requireRegionalAccess,
    governmentValidation,
    handleValidationErrors,
    GOVERNMENT_ROLES,
    PERMISSION_LEVELS,
    DEPARTMENTS,
    ROLE_PERMISSIONS
};
