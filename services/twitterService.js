const fetch = require('node-fetch');
const Tweet = require('../models/Tweet');
const logger = require('../utils/logger');

const fetchTweets = async () => {
  try {
    logger.info('Fetching tweets from Twitter API');
    
    const options = {
      method: 'GET',
      headers: {
        'X-API-Key': process.env.TWITTER_API_KEY
      }
    };

    const response = await fetch('https://api.twitterapi.io/twitter/tweets', options);
    
    if (!response.ok) {
      throw new Error(`Twitter API request failed with status: ${response.status}`);
    }

    const data = await response.json();
    logger.info('Successfully fetched tweets from Twitter API', { count: data.length || 'unknown' });

    // Save tweets to MongoDB
    const savedTweets = [];
    if (Array.isArray(data)) {
      for (const tweetData of data) {
        try {
          const tweet = new Tweet({
            text: tweetData.text || '',
            user: tweetData.user || 'Unknown',
            date: tweetData.date ? new Date(tweetData.date) : new Date(),
            likes: tweetData.likes || 0,
            retweets: tweetData.retweets || 0
          });

          const savedTweet = await tweet.save();
          savedTweets.push(savedTweet);
        } catch (saveError) {
          logger.error('Error saving individual tweet', saveError);
        }
      }
    }

    logger.info(`Successfully saved ${savedTweets.length} tweets to MongoDB`);
    return data;

  } catch (error) {
    logger.error('Error fetching tweets from Twitter API', error);
    throw error;
  }
};

module.exports = {
  fetchTweets
};