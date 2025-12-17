const express = require('express');
const router = express.Router();
const CompetitorScrapeController = require('../controllers/competitorScrapeController');

/**
 * @route   GET /api/scrape/competitors
 * @desc    Trigger full scraping pipeline for all top 15 competitors
 * @access  Public
 * @returns {
 *   success: boolean,
 *   message: string,
 *   timestamp: string,
 *   duration: string,
 *   summary: Object,
 *   results: Array,
 *   data: Object
 * }
 */
router.get('/competitors', CompetitorScrapeController.scrapeTopCompetitors);

/**
 * @route   GET /api/scrape/results
 * @desc    Get all scraping results and competitor data
 * @access  Public
 * @returns {
 *   success: boolean,
 *   message: string,
 *   summary: Object,
 *   data: Array
 * }
 */
router.get('/results', CompetitorScrapeController.getScrapingResults);

/**
 * @route   GET /api/scrape/competitor/:id
 * @desc    Get detailed data for a specific competitor
 * @access  Public
 * @param   string id - Competitor MongoDB ID
 * @returns {
 *   success: boolean,
 *   message: string,
 *   data: Object
 * }
 */
router.get('/competitor/:id', CompetitorScrapeController.getCompetitorById);

/**
 * @route   POST /api/scrape/competitor/:id/rescrape
 * @desc    Force re-scrape a specific competitor
 * @access  Public
 * @param   string id - Competitor MongoDB ID
 * @returns {
 *   success: boolean,
 *   message: string,
 *   data: Object
 * }
 */
router.post('/competitor/:id/rescrape', CompetitorScrapeController.rescrapeCompetitor);

module.exports = router;