const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const pool = require('../db');
const Joi = require('joi');

// Validation schema for user profile update
const updateProfileSchema = Joi.object({
  first_name: Joi.string().optional(),
  last_name: Joi.string().optional(),
  phone: Joi.string().optional(),
  address: Joi.string().optional()
});

// Get current user profile
router.get('/profile', auth(), async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await pool.query(
      'SELECT id, email, first_name, last_name, role, phone, address, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (user.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update user profile
router.put('/profile', auth(), async (req, res) => {
  try {
    const { error, value } = updateProfileSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const userId = req.user.userId;
    const { first_name, last_name, phone, address } = value;

    const updatedUser = await pool.query(
      'UPDATE users SET first_name = COALESCE($1, first_name), last_name = COALESCE($2, last_name), phone = COALESCE($3, phone), address = COALESCE($4, address), updated_at = CURRENT_TIMESTAMP WHERE id = $5 RETURNING id, email, first_name, last_name, role, phone, address, created_at',
      [first_name, last_name, phone, address, userId]
    );

    res.json(updatedUser.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all users (admin only)
router.get('/', auth(['official', 'admin']), async (req, res) => {
  try {
    const users = await pool.query(
      'SELECT id, email, first_name, last_name, role, phone, address, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(users.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user by ID (admin only)
router.get('/:id', auth(['official', 'admin']), async (req, res) => {
  try {
    const userId = req.params.id;
    const user = await pool.query(
      'SELECT id, email, first_name, last_name, role, phone, address, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (user.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
