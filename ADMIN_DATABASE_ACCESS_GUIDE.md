# Ancensus Admin Database Access Guide

## Overview
This guide provides comprehensive instructions for administrators to access and export user database information from the Ancensus platform in Excel format and other formats.

## Admin Access Workflow

### 1. Administrator Login
**URL:** `admin-login.html`

**Demo Credentials:**
- **Username:** `admin`
- **Password:** `admin123`
- **2FA Code:** `123456`

**Security Features:**
- Two-factor authentication required
- All access attempts are logged
- Session timeout after inactivity
- IP address tracking

### 2. Admin Dashboard Access
**URL:** `admin-dashboard.html`

**Prerequisites:**
- Valid admin authentication
- Active admin session in localStorage
- Proper permissions (read, write, export, delete)

## Database Export Capabilities

### 3. Available Export Formats

#### Excel Export (.xlsx)
- **Library Used:** SheetJS (xlsx.js)
- **Features:** Multiple worksheets, formatted data, charts
- **Use Case:** Comprehensive reports, data analysis

#### CSV Export (.csv)
- **Format:** Comma-separated values
- **Features:** Universal compatibility, lightweight
- **Use Case:** Data import to other systems

#### JSON Export (.json)
- **Format:** JavaScript Object Notation
- **Features:** Structured data, API integration
- **Use Case:** System integration, backup

### 4. Data Categories Available for Export

#### User Registration Data
```javascript
{
  id: 'USR001',
  name: 'Rajesh Kumar',
  email: 'rajesh.kumar@email.com',
  phone: '+91-9876543210',
  region: 'North India',
  registrationDate: '2024-01-15',
  status: 'Active'
}
```

#### Family Tree Data
```javascript
{
  userId: 'USR001',
  treeName: 'Kumar Family Tree',
  members: 24,
  created: '2024-01-15',
  lastModified: '2024-01-20'
}
```

#### DNA Test Data
```javascript
{
  userId: 'USR001',
  testId: 'DNA001',
  ethnicity: 'North Indian 45%, South Indian 30%',
  matches: 89,
  testDate: '2024-01-10',
  resultsDate: '2024-01-25'
}
```

#### Family Stories Data
```javascript
{
  userId: 'USR001',
  storyTitle: 'Grandfather\'s Journey',
  category: 'Migration',
  views: 234,
  created: '2024-01-18'
}
```

## Step-by-Step Export Process

### 5. Individual Data Export

1. **Access Admin Dashboard**
   - Navigate to `admin-login.html`
   - Enter admin credentials
   - Complete 2FA verification

2. **Select Export Category**
   - Click on desired data category (Users, Family Trees, DNA, Stories)
   - Choose export format (Excel, CSV, JSON)
   - Click export button

3. **Download Process**
   - File automatically downloads to browser's download folder
   - Filename format: `ancensus_[category]_[date].xlsx`
   - Example: `ancensus_users_2024-01-20.xlsx`

### 6. Bulk Data Export

1. **Complete Database Export**
   - Click "Export All Data" button
   - Select preferred format
   - Downloads comprehensive database dump

2. **Multi-Sheet Excel Export**
   - Creates separate worksheets for each data category
   - Includes summary statistics
   - Formatted for easy analysis

### 7. Filtered Export Options

#### Date Range Filtering
```javascript
// Example filter parameters
{
  startDate: '2024-01-01',
  endDate: '2024-01-31',
  category: 'users',
  status: 'active'
}
```

#### User Status Filtering
- **Active Users:** Currently using the platform
- **New Users:** Registered within last 30 days
- **Premium Users:** Paid subscription holders
- **Inactive Users:** No activity for 90+ days

#### Regional Filtering
- North India
- South India
- East India
- West India
- Northeast India
- Central India

## Database Schema Information

### 8. User Table Structure
```sql
CREATE TABLE users (
  id VARCHAR(10) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  phone VARCHAR(15),
  region VARCHAR(50),
  registration_date DATE,
  status ENUM('Active', 'Inactive', 'Premium', 'New'),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### 9. Family Trees Table Structure
```sql
CREATE TABLE family_trees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(10),
  tree_name VARCHAR(100),
  member_count INT DEFAULT 0,
  created_date DATE,
  last_modified TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### 10. DNA Tests Table Structure
```sql
CREATE TABLE dna_tests (
  id VARCHAR(10) PRIMARY KEY,
  user_id VARCHAR(10),
  ethnicity_breakdown TEXT,
  match_count INT DEFAULT 0,
  test_date DATE,
  results_date DATE,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

## Security and Compliance

### 11. Data Protection Measures

#### Encryption
- **At Rest:** AES-256 encryption for stored data
- **In Transit:** TLS 1.3 for data transmission
- **Backup:** Encrypted backup storage

#### Access Control
- **Role-based permissions:** Admin, Moderator, Viewer
- **IP whitelisting:** Restrict access by IP address
- **Session management:** Automatic timeout, secure tokens

#### Audit Trail
```javascript
{
  timestamp: '2024-01-20T10:30:00Z',
  admin_id: 'admin',
  action: 'export_users',
  format: 'excel',
  record_count: 1247,
  ip_address: '192.168.1.100'
}
```

### 12. GDPR Compliance

#### Data Subject Rights
- **Right to Access:** Users can request their data
- **Right to Rectification:** Data correction capabilities
- **Right to Erasure:** Data deletion functionality
- **Right to Portability:** Export in standard formats

#### Privacy Controls
- **Anonymization:** Remove PII for analytics
- **Pseudonymization:** Replace identifiers with pseudonyms
- **Data Minimization:** Export only necessary fields

## Automated Export Features

### 13. Scheduled Exports

#### Daily Exports
- **Time:** 2:00 AM local time
- **Content:** New registrations, activity logs
- **Format:** CSV for quick processing
- **Retention:** 30 days

#### Weekly Reports
- **Day:** Sunday at 6:00 AM
- **Content:** Comprehensive user analytics
- **Format:** Excel with charts and summaries
- **Recipients:** Admin team via email

#### Monthly Archives
- **Date:** 1st of each month
- **Content:** Complete database backup
- **Format:** JSON for system restore
- **Storage:** Secure cloud backup

### 14. Real-time Export API

#### Endpoint Configuration
```javascript
// API endpoint for programmatic access
POST /api/admin/export
Headers: {
  'Authorization': 'Bearer [admin_token]',
  'Content-Type': 'application/json'
}
Body: {
  'category': 'users',
  'format': 'excel',
  'filters': {
    'date_range': '2024-01-01:2024-01-31',
    'status': 'active'
  }
}
```

## Troubleshooting

### 15. Common Issues and Solutions

#### Export Fails
- **Issue:** Large dataset timeout
- **Solution:** Use filtered exports or pagination
- **Prevention:** Schedule during low-traffic hours

#### File Corruption
- **Issue:** Incomplete download
- **Solution:** Clear browser cache, retry export
- **Prevention:** Stable internet connection

#### Access Denied
- **Issue:** Session expired
- **Solution:** Re-authenticate through admin login
- **Prevention:** Regular session refresh

### 16. Support Contacts

#### Technical Support
- **Email:** admin-support@ancensus.com
- **Phone:** +91-1800-ANCENSUS
- **Hours:** 24/7 for critical issues

#### Data Protection Officer
- **Email:** dpo@ancensus.com
- **Response Time:** 48 hours
- **Scope:** Privacy, compliance, data requests

## Best Practices

### 17. Export Guidelines

#### Data Handling
1. **Download to secure location only**
2. **Use encrypted storage for sensitive data**
3. **Delete exports after analysis completion**
4. **Share via secure channels only**

#### Regular Maintenance
1. **Weekly export verification**
2. **Monthly access log review**
3. **Quarterly security assessment**
4. **Annual compliance audit**

#### Documentation
1. **Log all export activities**
2. **Document data usage purpose**
3. **Maintain retention schedules**
4. **Record disposal activities**

---

## Quick Reference

### Admin Login Credentials (Demo)
- **URL:** `admin-login.html`
- **Username:** `admin`
- **Password:** `admin123`
- **2FA:** `123456`

### Export Formats
- **Excel:** `.xlsx` (recommended for analysis)
- **CSV:** `.csv` (universal compatibility)
- **JSON:** `.json` (system integration)

### Key Statistics (Current)
- **Total Users:** 1,247
- **New Registrations:** 23 (today)
- **DNA Tests:** 456
- **Family Trees:** 892

---

*Last Updated: January 2024*
*Version: 1.0*
*Classification: Internal Use Only*
