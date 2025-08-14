const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const pool = require('../db');
const Joi = require('joi');

// Validation schema for relationship
const relationshipSchema = Joi.object({
  person1_id: Joi.number().integer().required(),
  person2_id: Joi.number().integer().required(),
  relationship_type: Joi.string().valid(
    'parent', 'child', 'spouse', 'sibling', 
    'grandparent', 'grandchild', 'uncle', 'aunt', 
    'nephew', 'niece', 'cousin'
  ).required()
});

// Create a new relationship
router.post('/', auth(), async (req, res) => {
  try {
    const { error, value } = relationshipSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { person1_id, person2_id, relationship_type } = value;
    
    // Verify both persons belong to user's trees
    const personsCheck = await pool.query(
      'SELECT p.id FROM persons p JOIN family_trees ft ON p.tree_id = ft.id WHERE p.id IN ($1, $2) AND ft.user_id = $3',
      [person1_id, person2_id, req.user.userId]
    );
    
    if (personsCheck.rows.length !== 2) {
      return res.status(403).json({ error: 'Access denied to one or both persons' });
    }

    // Check if relationship already exists
    const existingRelationship = await pool.query(
      'SELECT id FROM relationships WHERE (person1_id = $1 AND person2_id = $2) OR (person1_id = $2 AND person2_id = $1)',
      [person1_id, person2_id]
    );

    if (existingRelationship.rows.length > 0) {
      return res.status(400).json({ error: 'Relationship already exists between these persons' });
    }

    const newRelationship = await pool.query(
      'INSERT INTO relationships (person1_id, person2_id, relationship_type) VALUES ($1, $2, $3) RETURNING *',
      [person1_id, person2_id, relationship_type]
    );

    res.status(201).json(newRelationship.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all relationships for a person
router.get('/person/:personId', auth(), async (req, res) => {
  try {
    const personId = req.params.personId;
    
    // Verify person belongs to user's tree
    const personCheck = await pool.query(
      'SELECT p.id FROM persons p JOIN family_trees ft ON p.tree_id = ft.id WHERE p.id = $1 AND ft.user_id = $2',
      [personId, req.user.userId]
    );
    
    if (personCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied to this person' });
    }

    const relationships = await pool.query(`
      SELECT 
        r.*,
        p1.first_name as person1_first_name,
        p1.last_name as person1_last_name,
        p2.first_name as person2_first_name,
        p2.last_name as person2_last_name
      FROM relationships r
      JOIN persons p1 ON r.person1_id = p1.id
      JOIN persons p2 ON r.person2_id = p2.id
      WHERE r.person1_id = $1 OR r.person2_id = $1
      ORDER BY r.created_at DESC
    `, [personId]);

    res.json(relationships.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all relationships in a family tree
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

    const relationships = await pool.query(`
      SELECT 
        r.*,
        p1.first_name as person1_first_name,
        p1.last_name as person1_last_name,
        p2.first_name as person2_first_name,
        p2.last_name as person2_last_name
      FROM relationships r
      JOIN persons p1 ON r.person1_id = p1.id
      JOIN persons p2 ON r.person2_id = p2.id
      WHERE p1.tree_id = $1 AND p2.tree_id = $1
      ORDER BY r.created_at DESC
    `, [treeId]);

    res.json(relationships.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update relationship
router.put('/:id', auth(), async (req, res) => {
  try {
    const { error, value } = relationshipSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const relationshipId = req.params.id;
    const { relationship_type } = value;

    const updatedRelationship = await pool.query(`
      UPDATE relationships 
      SET relationship_type = $1 
      WHERE id = $2 
      AND (person1_id IN (
        SELECT p.id FROM persons p 
        JOIN family_trees ft ON p.tree_id = ft.id 
        WHERE ft.user_id = $3
      ) OR person2_id IN (
        SELECT p.id FROM persons p 
        JOIN family_trees ft ON p.tree_id = ft.id 
        WHERE ft.user_id = $3
      ))
      RETURNING *
    `, [relationship_type, relationshipId, req.user.userId]);

    if (updatedRelationship.rows.length === 0) {
      return res.status(404).json({ error: 'Relationship not found' });
    }

    res.json(updatedRelationship.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete relationship
router.delete('/:id', auth(), async (req, res) => {
  try {
    const relationshipId = req.params.id;

    const deletedRelationship = await pool.query(`
      DELETE FROM relationships 
      WHERE id = $1 
      AND (person1_id IN (
        SELECT p.id FROM persons p 
        JOIN family_trees ft ON p.tree_id = ft.id 
        WHERE ft.user_id = $2
      ) OR person2_id IN (
        SELECT p.id FROM persons p 
        JOIN family_trees ft ON p.tree_id = ft.id 
        WHERE ft.user_id = $2
      ))
      RETURNING *
    `, [relationshipId, req.user.userId]);

    if (deletedRelationship.rows.length === 0) {
      return res.status(404).json({ error: 'Relationship not found' });
    }

    res.json({ message: 'Relationship deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
