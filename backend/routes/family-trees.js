const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const pool = require('../db');
const Joi = require('joi');

// Validation schema for family tree
const treeSchema = Joi.object({
  tree_name: Joi.string().min(3).max(255).required(),
  description: Joi.string().max(1000).optional()
});

// Create a new family tree
router.post('/', auth(), async (req, res) => {
  try {
    const { error, value } = treeSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { tree_name, description } = value;
    const userId = req.user.userId;

    const newTree = await pool.query(
      'INSERT INTO family_trees (user_id, tree_name, description) VALUES ($1, $2, $3) RETURNING *',
      [userId, tree_name, description]
    );

    res.status(201).json(newTree.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all family trees for current user
router.get('/', auth(), async (req, res) => {
  try {
    const userId = req.user.userId;
    const trees = await pool.query(
      'SELECT * FROM family_trees WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );

    res.json(trees.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get specific family tree
router.get('/:id', auth(), async (req, res) => {
  try {
    const treeId = req.params.id;
    const userId = req.user.userId;

    const tree = await pool.query(
      'SELECT * FROM family_trees WHERE id = $1 AND user_id = $2',
      [treeId, userId]
    );

    if (tree.rows.length === 0) {
      return res.status(404).json({ error: 'Family tree not found' });
    }

    res.json(tree.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update family tree
router.put('/:id', auth(), async (req, res) => {
  try {
    const { error, value } = treeSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const treeId = req.params.id;
    const userId = req.user.userId;
    const { tree_name, description } = value;

    const updatedTree = await pool.query(
      'UPDATE family_trees SET tree_name = $1, description = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 AND user_id = $4 RETURNING *',
      [tree_name, description, treeId, userId]
    );

    if (updatedTree.rows.length === 0) {
      return res.status(404).json({ error: 'Family tree not found' });
    }

    res.json(updatedTree.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete family tree
router.delete('/:id', auth(), async (req, res) => {
  try {
    const treeId = req.params.id;
    const userId = req.user.userId;

    const deletedTree = await pool.query(
      'DELETE FROM family_trees WHERE id = $1 AND user_id = $2 RETURNING *',
      [treeId, userId]
    );

    if (deletedTree.rows.length === 0) {
      return res.status(404).json({ error: 'Family tree not found' });
    }

    res.json({ message: 'Family tree deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
