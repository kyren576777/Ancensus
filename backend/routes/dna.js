const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const pool = require('../db');
const Joi = require('joi');

// Validation schema for DNA profile
const dnaProfileSchema = Joi.object({
  dna_number: Joi.string().min(10).max(50).required(),
  lab_id: Joi.string().max(50).required(),
  test_date: Joi.date().required(),
  ethnicity_prediction: Joi.object().optional()
});

// Book DNA test
router.post('/book-test', auth(), async (req, res) => {
  try {
    const bookingSchema = Joi.object({
      lab_name: Joi.string().required(),
      test_type: Joi.string().valid('ancestry', 'health', 'paternity', 'full').required(),
      collection_method: Joi.string().valid('home', 'lab').required(),
      address: Joi.string().when('collection_method', {
        is: 'home',
        then: Joi.required(),
        otherwise: Joi.optional()
      }),
      preferred_date: Joi.date().min('now').required()
    });

    const { error, value } = bookingSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { lab_name, test_type, collection_method, address, preferred_date } = value;
    const userId = req.user.userId;

    // Generate booking reference
    const bookingRef = `ANC${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;

    // In a real application, this would integrate with actual lab APIs
    const booking = {
      booking_reference: bookingRef,
      user_id: userId,
      lab_name,
      test_type,
      collection_method,
      address,
      preferred_date,
      status: 'pending',
      created_at: new Date()
    };

    res.status(201).json({
      message: 'DNA test booking successful',
      booking_reference: bookingRef,
      status: 'pending',
      next_steps: collection_method === 'home' 
        ? 'Sample collection kit will be delivered to your address within 2-3 business days'
        : 'Please visit the lab on your preferred date with valid ID'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create DNA profile
router.post('/profile', auth(), async (req, res) => {
  try {
    const { error, value } = dnaProfileSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { dna_number, lab_id, test_date, ethnicity_prediction } = value;
    const userId = req.user.userId;

    // Check if DNA number already exists
    const existingProfile = await pool.query(
      'SELECT id FROM dna_profiles WHERE dna_number = $1',
      [dna_number]
    );

    if (existingProfile.rows.length > 0) {
      return res.status(400).json({ error: 'DNA number already exists' });
    }

    const newProfile = await pool.query(
      'INSERT INTO dna_profiles (user_id, dna_number, lab_id, test_date, ethnicity_prediction) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [userId, dna_number, lab_id, test_date, JSON.stringify(ethnicity_prediction)]
    );

    res.status(201).json(newProfile.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user's DNA profiles
router.get('/profiles', auth(), async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const profiles = await pool.query(
      'SELECT * FROM dna_profiles WHERE user_id = $1 ORDER BY test_date DESC',
      [userId]
    );

    res.json(profiles.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get specific DNA profile
router.get('/profiles/:id', auth(), async (req, res) => {
  try {
    const profileId = req.params.id;
    const userId = req.user.userId;

    const profile = await pool.query(
      'SELECT * FROM dna_profiles WHERE id = $1 AND user_id = $2',
      [profileId, userId]
    );

    if (profile.rows.length === 0) {
      return res.status(404).json({ error: 'DNA profile not found' });
    }

    res.json(profile.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Find DNA matches (simplified version)
router.get('/matches/:profileId', auth(), async (req, res) => {
  try {
    const profileId = req.params.profileId;
    const userId = req.user.userId;

    // Verify profile belongs to user
    const profileCheck = await pool.query(
      'SELECT * FROM dna_profiles WHERE id = $1 AND user_id = $2',
      [profileId, userId]
    );

    if (profileCheck.rows.length === 0) {
      return res.status(404).json({ error: 'DNA profile not found' });
    }

    // In a real application, this would use complex algorithms to find genetic matches
    // For now, we'll return a mock response
    const mockMatches = [
      {
        match_id: 'M001',
        shared_dna: '12.5%',
        relationship_estimate: 'Second cousin',
        confidence: 'High',
        user_name: 'Anonymous User 1',
        location: 'Maharashtra, India'
      },
      {
        match_id: 'M002',
        shared_dna: '8.3%',
        relationship_estimate: 'Third cousin',
        confidence: 'Medium',
        user_name: 'Anonymous User 2',
        location: 'Gujarat, India'
      }
    ];

    res.json({
      profile_id: profileId,
      total_matches: mockMatches.length,
      matches: mockMatches
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get ethnicity breakdown
router.get('/ethnicity/:profileId', auth(), async (req, res) => {
  try {
    const profileId = req.params.profileId;
    const userId = req.user.userId;

    const profile = await pool.query(
      'SELECT ethnicity_prediction FROM dna_profiles WHERE id = $1 AND user_id = $2',
      [profileId, userId]
    );

    if (profile.rows.length === 0) {
      return res.status(404).json({ error: 'DNA profile not found' });
    }

    const ethnicityData = profile.rows[0].ethnicity_prediction || {
      "South Asian": 85.2,
      "Central Asian": 8.1,
      "East Asian": 4.3,
      "Middle Eastern": 2.4
    };

    res.json({
      profile_id: profileId,
      ethnicity_breakdown: ethnicityData,
      regions: {
        "South Asian": ["Maharashtra", "Gujarat", "Tamil Nadu", "Karnataka"],
        "Central Asian": ["Afghanistan", "Pakistan"],
        "East Asian": ["Tibet", "Nepal"],
        "Middle Eastern": ["Iran", "Turkey"]
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update DNA profile
router.put('/profiles/:id', auth(), async (req, res) => {
  try {
    const profileId = req.params.id;
    const userId = req.user.userId;
    
    const updateSchema = Joi.object({
      ethnicity_prediction: Joi.object().optional()
    });

    const { error, value } = updateSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { ethnicity_prediction } = value;

    const updatedProfile = await pool.query(
      'UPDATE dna_profiles SET ethnicity_prediction = $1 WHERE id = $2 AND user_id = $3 RETURNING *',
      [JSON.stringify(ethnicity_prediction), profileId, userId]
    );

    if (updatedProfile.rows.length === 0) {
      return res.status(404).json({ error: 'DNA profile not found' });
    }

    res.json(updatedProfile.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
