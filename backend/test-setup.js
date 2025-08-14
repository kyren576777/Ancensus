// Test setup and utility functions
const request = require('supertest');
const app = require('./server');

// Test database configuration
const testConfig = {
  host: 'localhost',
  port: 5432,
  database: 'ancensus_test',
  user: 'postgres',
  password: 'password'
};

// Test user credentials
const testUsers = {
  citizen: {
    email: 'citizen@test.com',
    password: 'password123',
    first_name: 'Test',
    last_name: 'Citizen',
    role: 'citizen'
  },
  official: {
    email: 'official@test.com',
    password: 'password123',
    first_name: 'Test',
    last_name: 'Official',
    role: 'official'
  },
  researcher: {
    email: 'researcher@test.com',
    password: 'password123',
    first_name: 'Test',
    last_name: 'Researcher',
    role: 'researcher'
  }
};

// Helper function to register and login user
async function registerAndLogin(userType = 'citizen') {
  const userData = testUsers[userType];
  
  // Register user
  const registerResponse = await request(app)
    .post('/api/auth/register')
    .send(userData);
  
  if (registerResponse.status !== 201) {
    // User might already exist, try login
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: userData.email,
        password: userData.password
      });
    
    return {
      token: loginResponse.body.token,
      user: loginResponse.body.user
    };
  }
  
  return {
    token: registerResponse.body.token,
    user: registerResponse.body.user
  };
}

// Helper function to create test family tree
async function createTestFamilyTree(token) {
  const response = await request(app)
    .post('/api/family-trees')
    .set('Authorization', `Bearer ${token}`)
    .send({
      tree_name: 'Test Family Tree',
      description: 'A test family tree for testing purposes'
    });
  
  return response.body;
}

// Helper function to create test person
async function createTestPerson(token, treeId) {
  const response = await request(app)
    .post('/api/persons')
    .set('Authorization', `Bearer ${token}`)
    .send({
      tree_id: treeId,
      first_name: 'John',
      last_name: 'Doe',
      birth_date: '1980-01-01',
      gender: 'male',
      birth_place: 'Mumbai, India'
    });
  
  return response.body;
}

module.exports = {
  app,
  testConfig,
  testUsers,
  registerAndLogin,
  createTestFamilyTree,
  createTestPerson
};
