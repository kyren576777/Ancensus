const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const pool = require('../db');
const Joi = require('joi');

// Validation schema for person
const personSchema = Joi.object({
  tree_id: Joi.number().integer().required(),
  first_name: Joi.string().min(1).max(100).required(),
  last_name: Joi.string().max(100).optional(),
  birth_date: Joi.date().optional(),
  death_date: Joi.date().optional(),
  gender: Joi.string().valid('male', 'female', 'other').optional(),
  birth_place: Joi.string().max(255).optional(),
  death_place: Joi.string().max(255).optional(),
  notes: Joi.string().max(1000).optional()
});

// Create a new person
router.post('/', auth(), async (req, res) => {
  try {
    const { error, value } = personSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { tree_id, first_name, last_name, birth_date, death_date, gender, birth_place, death_place, notes } = value;
    
    // Verify tree belongs to user
    const treeCheck = await pool.query(
      'SELECT id FROM family_trees WHERE id = $1 AND user_id = $2',
      [tree_id, req.user.userId]
    );
    
    if (treeCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied to this family tree' });
    }

    const newPerson = await pool.query(
      'INSERT INTO persons (tree_id, first_name, last_name, birth_date, death_date, gender, birth_place, death_place, notes) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *',
      [tree_id, first_name, last_name, birth_date, death_date, gender, birth_place, death_place, notes]
    );

    res.status(201).json(newPerson.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all persons in a tree
router.get('/tree/:treeId', auth(), async (req, res) => {
  try {
    const treeId = req.params.treeId;
    
    // Verify tree belongs to user
    const treeCheck = await pool.query(
      'SELECT id FROM family_trees WHERE id = $1 AND user_id = $2',
      [treeId, req.user.userId]
    );
    
    if (treeCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied to this family tree' });
    }

    const persons = await pool.query(
      'SELECT * FROM persons WHERE tree_id = $1 ORDER BY birth_date ASC',
      [treeId]
    );

    res.json(persons.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get specific person
router.get('/:id', auth(), async (req, res) => {
  try {
    const personId = req.params.id;
    
    const person = await pool.query(
      'SELECT p.* FROM persons p JOIN family_trees ft ON p.tree_id = ft.id WHERE p.id = $1 AND ft.user_id = $2',
      [personId, req.user.userId]
    );

    if (person.rows.length === 0) {
      return res.status(404).json({ error: 'Person not found' });
    }

    res.json(person.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update person
router.put('/:id', auth(), async (req, res) => {
  try {
    const { error, value } = personSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const personId = req.params.id;
    const { first_name, last_name, birth_date, death_date, gender, birth_place, death_place, notes } = value;

    const updatedPerson = await pool.query(
      'UPDATE persons SET first_name = $1, last_name = $2, birth_date = $3, death_date = $4, gender = $5, birth_place = $6, death_place = $7, notes = $8, updated_at = CURRENT_TIMESTAMP WHERE id = $9 AND tree_id IN (SELECT id FROM family_trees WHERE user_id = $10) RETURNING *',
      [first_name, last_name, birth_date, death_date, gender, birth_place, death_place, notes, personId, req.user.userId]
    );

    if (updatedPerson.rows.length === 0) {
      return res.status(404).json({ error: 'Person not found' });
    }

    res.json(updatedPerson.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete person
router.delete('/:id', auth(), async (req, res) => {
  try {
    const personId = req.params.id;

    const deletedPerson = await pool.query(
      'DELETE FROM persons WHERE id = $1 AND tree_id IN (SELECT id FROM family_trees WHERE user_id = $2) RETURNING *',
      [personId, req.user.userId]
    );

    if (deletedPerson.rows.length === 0) {
      return res.status(404).json({ error: 'Person not found' });
    }

    res.json({ message: 'Person deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
