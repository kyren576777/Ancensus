const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const pool = require('../db');
const Joi = require('joi');

// Validation schema for census search
const searchSchema = Joi.object({
  first_name: Joi.string().min(1).max(100).optional(),
  last_name: Joi.string().max(100).optional(),
  year: Joi.number().integer().min(1800).max(2030).optional(),
  region: Joi.string().max(255).optional(),
  age_range: Joi.object({
    min: Joi.number().integer().min(0).max(150).optional(),
    max: Joi.number().integer().min(0).max(150).optional()
  }).optional()
});

// Search census records
router.post('/search', auth(), async (req, res) => {
  try {
    const { error, value } = searchSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { first_name, last_name, year, region, age_range } = value;

    // Build dynamic query
    let query = 'SELECT * FROM census_records WHERE 1=1';
    let params = [];
    let paramCount = 0;

    if (year) {
      paramCount++;
      query += ` AND year = $${paramCount}`;
      params.push(year);
    }

    if (region) {
      paramCount++;
      query += ` AND region ILIKE $${paramCount}`;
      params.push(`%${region}%`);
    }

    // For name search, we'll search in the household_data JSONB field
    if (first_name) {
      paramCount++;
      query += ` AND household_data::text ILIKE $${paramCount}`;
      params.push(`%${first_name}%`);
    }

    if (last_name) {
      paramCount++;
      query += ` AND household_data::text ILIKE $${paramCount}`;
      params.push(`%${last_name}%`);
    }

    query += ' ORDER BY year DESC, region ASC LIMIT 50';

    const results = await pool.query(query, params);

    // In a real application, this would return actual census records
    // For now, we'll return mock data based on search criteria
    const mockResults = [
      {
        id: 1,
        year: year || 1901,
        region: region || 'Maharashtra',
        household_data: {
          head_of_household: `${first_name || 'Ramesh'} ${last_name || 'Patel'}`,
          age: 45,
          occupation: 'Farmer',
          family_members: [
            { name: 'Sita Patel', age: 40, relation: 'Wife' },
            { name: 'Arjun Patel', age: 18, relation: 'Son' },
            { name: 'Priya Patel', age: 15, relation: 'Daughter' }
          ]
        },
        population_data: {
          total_population: 25000,
          male_population: 13000,
          female_population: 12000
        },
        source: 'British India Census'
      },
      {
        id: 2,
        year: year || 1911,
        region: region || 'Gujarat',
        household_data: {
          head_of_household: `${first_name || 'Mohan'} ${last_name || 'Shah'}`,
          age: 52,
          occupation: 'Merchant',
          family_members: [
            { name: 'Kamala Shah', age: 48, relation: 'Wife' },
            { name: 'Vijay Shah', age: 25, relation: 'Son' },
            { name: 'Meera Shah', age: 22, relation: 'Daughter-in-law' }
          ]
        },
        population_data: {
          total_population: 18500,
          male_population: 9800,
          female_population: 8700
        },
        source: 'British India Census'
      }
    ];

    res.json({
      total_results: mockResults.length,
      search_criteria: value,
      results: mockResults
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get available census years
router.get('/years', auth(), async (req, res) => {
  try {
    // In a real application, this would query the database
    const availableYears = [
      { year: 1871, description: 'First British India Census' },
      { year: 1881, description: 'Second British India Census' },
      { year: 1891, description: 'Third British India Census' },
      { year: 1901, description: 'Fourth British India Census' },
      { year: 1911, description: 'Fifth British India Census' },
      { year: 1921, description: 'Sixth British India Census' },
      { year: 1931, description: 'Seventh British India Census' },
      { year: 1941, description: 'Eighth British India Census' },
      { year: 1951, description: 'First Post-Independence Census' },
      { year: 1961, description: 'Second Post-Independence Census' },
      { year: 1971, description: 'Third Post-Independence Census' },
      { year: 1981, description: 'Fourth Post-Independence Census' },
      { year: 1991, description: 'Fifth Post-Independence Census' },
      { year: 2001, description: 'Sixth Post-Independence Census' },
      { year: 2011, description: 'Seventh Post-Independence Census' }
    ];

    res.json(availableYears);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get available regions
router.get('/regions', auth(), async (req, res) => {
  try {
    const regions = [
      { name: 'Andhra Pradesh', type: 'State' },
      { name: 'Arunachal Pradesh', type: 'State' },
      { name: 'Assam', type: 'State' },
      { name: 'Bihar', type: 'State' },
      { name: 'Chhattisgarh', type: 'State' },
      { name: 'Goa', type: 'State' },
      { name: 'Gujarat', type: 'State' },
      { name: 'Haryana', type: 'State' },
      { name: 'Himachal Pradesh', type: 'State' },
      { name: 'Jharkhand', type: 'State' },
      { name: 'Karnataka', type: 'State' },
      { name: 'Kerala', type: 'State' },
      { name: 'Madhya Pradesh', type: 'State' },
      { name: 'Maharashtra', type: 'State' },
      { name: 'Manipur', type: 'State' },
      { name: 'Meghalaya', type: 'State' },
      { name: 'Mizoram', type: 'State' },
      { name: 'Nagaland', type: 'State' },
      { name: 'Odisha', type: 'State' },
      { name: 'Punjab', type: 'State' },
      { name: 'Rajasthan', type: 'State' },
      { name: 'Sikkim', type: 'State' },
      { name: 'Tamil Nadu', type: 'State' },
      { name: 'Telangana', type: 'State' },
      { name: 'Tripura', type: 'State' },
      { name: 'Uttar Pradesh', type: 'State' },
      { name: 'Uttarakhand', type: 'State' },
      { name: 'West Bengal', type: 'State' },
      { name: 'Delhi', type: 'Union Territory' },
      { name: 'Mumbai', type: 'City' },
      { name: 'Kolkata', type: 'City' },
      { name: 'Chennai', type: 'City' },
      { name: 'Bangalore', type: 'City' }
    ];

    res.json(regions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get census statistics for a region and year
router.get('/statistics/:year/:region', auth(), async (req, res) => {
  try {
    const year = parseInt(req.params.year);
    const region = req.params.region;

    // Mock statistics data
    const statistics = {
      year,
      region,
      total_population: Math.floor(Math.random() * 10000000) + 1000000,
      male_population: Math.floor(Math.random() * 5000000) + 500000,
      female_population: Math.floor(Math.random() * 5000000) + 500000,
      literacy_rate: Math.floor(Math.random() * 50) + 30,
      urban_population: Math.floor(Math.random() * 3000000) + 200000,
      rural_population: Math.floor(Math.random() * 7000000) + 800000,
      households: Math.floor(Math.random() * 2000000) + 200000,
      languages: [
        { name: 'Hindi', speakers: Math.floor(Math.random() * 3000000) + 500000 },
        { name: 'English', speakers: Math.floor(Math.random() * 1000000) + 100000 },
        { name: 'Regional Language', speakers: Math.floor(Math.random() * 5000000) + 1000000 }
      ],
      occupations: [
        { name: 'Agriculture', workers: Math.floor(Math.random() * 2000000) + 300000 },
        { name: 'Manufacturing', workers: Math.floor(Math.random() * 1000000) + 100000 },
        { name: 'Services', workers: Math.floor(Math.random() * 1500000) + 200000 },
        { name: 'Others', workers: Math.floor(Math.random() * 500000) + 50000 }
      ]
    };

    res.json(statistics);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add census record (for government officials)
router.post('/records', auth(['official', 'admin']), async (req, res) => {
  try {
    const recordSchema = Joi.object({
      year: Joi.number().integer().min(1800).max(2030).required(),
      region: Joi.string().max(255).required(),
      household_data: Joi.object().required(),
      population_data: Joi.object().required(),
      source: Joi.string().max(255).optional()
    });

    const { error, value } = recordSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { year, region, household_data, population_data, source } = value;

    const newRecord = await pool.query(
      'INSERT INTO census_records (year, region, household_data, population_data, source) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [year, region, JSON.stringify(household_data), JSON.stringify(population_data), source]
    );

    res.status(201).json(newRecord.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all census records (for government officials)
router.get('/records', auth(['official', 'admin']), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const records = await pool.query(
      'SELECT * FROM census_records ORDER BY year DESC, region ASC LIMIT $1 OFFSET $2',
      [limit, offset]
    );

    const totalCount = await pool.query('SELECT COUNT(*) FROM census_records');

    res.json({
      records: records.rows,
      pagination: {
        current_page: page,
        total_pages: Math.ceil(totalCount.rows[0].count / limit),
        total_records: parseInt(totalCount.rows[0].count),
        records_per_page: limit
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
