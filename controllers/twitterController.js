const { fetchTweets } = require('../services/twitterService');
const Tweet = require('../models/Tweet');
const logger = require('../utils/logger');

const getTweets = async (req, res) => {
  try {
    logger.info('Received request to fetch tweets');
    
    // Fetch tweets from Twitter API and save to MongoDB
    const tweetsData = await fetchTweets();
    
    // Get all tweets from database
    const allTweets = await Tweet.find().sort({ createdAt: -1 });
    
    logger.info(`Successfully processed tweets request. Total tweets in DB: ${allTweets.length}`);
    
    res.status(200).json({
      success: true,
      message: 'Tweets fetched and saved successfully',
      data: allTweets,
      fetched: tweetsData
    });

  } catch (error) {
    logger.error('Error in getTweets controller', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tweets',
      error: error.message
    });
  }
};

const getStoredTweets = async (req, res) => {
  try {
    logger.info('Received request to get stored tweets');
    
    const tweets = await Tweet.find().sort({ createdAt: -1 });
    
    logger.info(`Retrieved ${tweets.length} tweets from database`);
    
    res.status(200).json({
      success: true,
      message: 'Tweets retrieved successfully',
      data: tweets
    });

  } catch (error) {
    logger.error('Error in getStoredTweets controller', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve tweets',
      error: error.message
    });
  }
};

module.exports = {
  getTweets,
  getStoredTweets
};