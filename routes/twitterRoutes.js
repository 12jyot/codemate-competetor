const express = require('express');
const router = express.Router();
const { getTweets, getStoredTweets } = require('../controllers/twitterController');

// GET /api/twitter/tweets - Fetch tweets from Twitter API and save to MongoDB
router.get('/tweets', getTweets);

// GET /api/twitter/stored - Get stored tweets from MongoDB
router.get('/stored', getStoredTweets);

module.exports = router;