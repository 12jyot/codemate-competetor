const express = require('express');
const router = express.Router();
const {
  createCompetitor,
  getCompetitors,
  getCompetitorById,
  updateCompetitor,
  deleteCompetitor
} = require('../controllers/competitorController');

// POST /api/competitors - Create a new competitor
router.post('/', createCompetitor);

// GET /api/competitors - Get all competitors
router.get('/', getCompetitors);

// GET /api/competitors/:id - Get a specific competitor by ID
router.get('/:id', getCompetitorById);

// PUT /api/competitors/:id - Update a competitor
router.put('/:id', updateCompetitor);

// DELETE /api/competitors/:id - Delete a competitor
router.delete('/:id', deleteCompetitor);

module.exports = router;