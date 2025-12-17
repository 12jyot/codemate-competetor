const Competitor = require('../models/Competitor');
const logger = require('../utils/logger');

const createCompetitor = async (req, res) => {
  try {
    logger.info('Received request to create competitor', { body: req.body });

    const { name, website, twitter, instagram, description, strategy } = req.body;

    // Validate required fields
    if (!name || !website) {
      return res.status(400).json({
        success: false,
        message: 'Name and website are required fields'
      });
    }

    const competitor = new Competitor({
      name,
      website,
      twitter: twitter || '',
      instagram: instagram || '',
      description: description || '',
      strategy: strategy || ''
    });

    const savedCompetitor = await competitor.save();
    
    logger.info('Competitor created successfully', { id: savedCompetitor._id });

    res.status(201).json({
      success: true,
      message: 'Competitor created successfully',
      data: savedCompetitor
    });

  } catch (error) {
    logger.error('Error creating competitor', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to create competitor',
      error: error.message
    });
  }
};

const getCompetitors = async (req, res) => {
  try {
    logger.info('Received request to get all competitors');

    const competitors = await Competitor.find().sort({ createdAt: -1 });
    
    logger.info(`Retrieved ${competitors.length} competitors`);

    res.status(200).json({
      success: true,
      message: 'Competitors retrieved successfully',
      data: competitors
    });

  } catch (error) {
    logger.error('Error retrieving competitors', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve competitors',
      error: error.message
    });
  }
};

const getCompetitorById = async (req, res) => {
  try {
    logger.info('Received request to get competitor by ID', { id: req.params.id });

    const competitor = await Competitor.findById(req.params.id);

    if (!competitor) {
      return res.status(404).json({
        success: false,
        message: 'Competitor not found'
      });
    }

    logger.info('Competitor retrieved successfully', { id: competitor._id });

    res.status(200).json({
      success: true,
      message: 'Competitor retrieved successfully',
      data: competitor
    });

  } catch (error) {
    logger.error('Error retrieving competitor', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve competitor',
      error: error.message
    });
  }
};

const updateCompetitor = async (req, res) => {
  try {
    logger.info('Received request to update competitor', { id: req.params.id, body: req.body });

    const { name, website, twitter, instagram, description, strategy } = req.body;

    const updateData = {
      name,
      website,
      twitter: twitter || '',
      instagram: instagram || '',
      description: description || '',
      strategy: strategy || ''
    };

    const competitor = await Competitor.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!competitor) {
      return res.status(404).json({
        success: false,
        message: 'Competitor not found'
      });
    }

    logger.info('Competitor updated successfully', { id: competitor._id });

    res.status(200).json({
      success: true,
      message: 'Competitor updated successfully',
      data: competitor
    });

  } catch (error) {
    logger.error('Error updating competitor', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to update competitor',
      error: error.message
    });
  }
};

const deleteCompetitor = async (req, res) => {
  try {
    logger.info('Received request to delete competitor', { id: req.params.id });

    const competitor = await Competitor.findByIdAndDelete(req.params.id);

    if (!competitor) {
      return res.status(404).json({
        success: false,
        message: 'Competitor not found'
      });
    }

    logger.info('Competitor deleted successfully', { id: competitor._id });

    res.status(200).json({
      success: true,
      message: 'Competitor deleted successfully',
      data: competitor
    });

  } catch (error) {
    logger.error('Error deleting competitor', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to delete competitor',
      error: error.message
    });
  }
};

module.exports = {
  createCompetitor,
  getCompetitors,
  getCompetitorById,
  updateCompetitor,
  deleteCompetitor
};