const fetch = require('node-fetch');
const logger = require('../utils/logger');
const CompetitorDiscoveryService = require('./competitorDiscoveryService');

class TwitterScraper {
  /**
   * Scrape Twitter data for a competitor
   * @param {string} twitterUrl - Twitter profile URL
   * @returns {Object} - Twitter data object
   */
  static async scrapeTwitterData(twitterUrl) {
    try {
      if (!twitterUrl || twitterUrl.trim() === '') {
        logger.warn('No Twitter URL provided for scraping');
        return this.getDefaultTwitterData();
      }

      const handle = CompetitorDiscoveryService.extractTwitterHandle(twitterUrl);
      if (!handle) {
        logger.warn(`Could not extract Twitter handle from URL: ${twitterUrl}`);
        return this.getDefaultTwitterData();
      }

      logger.info(`Scraping Twitter data for handle: @${handle}`);

      const options = {
        method: 'GET',
        headers: {
          'X-API-Key': process.env.TWITTER_API_KEY
        }
      };

      const response = await fetch('https://api.twitterapi.io/twitter/tweets', options);

      if (!response.ok) {
        logger.warn(`Twitter API error for @${handle}: ${response.status} ${response.statusText}`);
        return this.getDefaultTwitterData();
      }

      const tweetData = await response.json();
      
      const processedData = this.processTweetData(tweetData, handle);
      logger.info(`Successfully processed Twitter data for @${handle}`);
      
      return processedData;

    } catch (error) {
      logger.error(`Error scraping Twitter data for ${twitterUrl}:`, error);
      return this.getDefaultTwitterData();
    }
  }

  /**
   * Process raw Twitter API response
   * @param {Object} tweetData - Raw Twitter API response
   * @param {string} handle - Twitter handle
   * @returns {Object} - Processed Twitter data
   */
  static processTweetData(tweetData, handle) {
    const processedData = {
      handle: `@${handle}`,
      followers: 0,
      following: 0,
      postsCount: 0,
      averageLikes: 0,
      averageRetweets: 0,
      postingFrequency: 'unknown',
      topKeywords: [],
      lastScraped: new Date()
    };

    if (!tweetData || !tweetData.data) {
      logger.warn(`No tweet data available for @${handle}`);
      return processedData;
    }

    const tweets = tweetData.data;
    
    if (tweets.length === 0) {
      logger.info(`No tweets found for @${handle}`);
      return processedData;
    }

    // Calculate engagement metrics
    let totalLikes = 0;
    let totalRetweets = 0;
    let keywordCounts = {};

    tweets.forEach(tweet => {
      // Engagement metrics
      const likes = tweet.public_metrics?.like_count || 0;
      const retweets = tweet.public_metrics?.retweet_count || 0;
      
      totalLikes += likes;
      totalRetweets += retweets;

      // Extract keywords from tweet text
      if (tweet.text) {
        const keywords = this.extractKeywordsFromText(tweet.text);
        keywords.forEach(keyword => {
          keywordCounts[keyword] = (keywordCounts[keyword] || 0) + 1;
        });
      }
    });

    // Calculate averages
    processedData.averageLikes = Math.round(totalLikes / tweets.length);
    processedData.averageRetweets = Math.round(totalRetweets / tweets.length);
    processedData.postsCount = tweets.length;

    // Get top keywords
    processedData.topKeywords = Object.entries(keywordCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([keyword]) => keyword);

    // Determine posting frequency
    processedData.postingFrequency = this.calculatePostingFrequency(tweets);

    // Try to get profile data if available
    if (tweetData.includes && tweetData.includes.users) {
      const userData = tweetData.includes.users.find(user => user.username === handle);
      if (userData) {
        processedData.followers = userData.public_metrics?.followers_count || 0;
        processedData.following = userData.public_metrics?.following_count || 0;
      }
    }

    return processedData;
  }

  /**
   * Extract keywords from tweet text
   * @param {string} text - Tweet text
   * @returns {Array} - Array of keywords
   */
  static extractKeywordsFromText(text) {
    const keywords = [];
    
    // Remove URLs, mentions, and hashtags for keyword extraction
    const cleanText = text
      .replace(/https?:\/\/\S+/g, '')
      .replace(/@\w+/g, '')
      .replace(/#\w+/g, '')
      .toLowerCase();

    // Split into words and filter out common words
    const words = cleanText.split(/\s+/).filter(word => 
      word.length > 2 && 
      !this.isStopWord(word)
    );

    keywords.push(...words);
    return keywords;
  }

  /**
   * Check if a word is a stop word
   * @param {string} word - Word to check
   * @returns {boolean} - True if stop word
   */
  static isStopWord(word) {
    const stopWords = new Set([
      'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i',
      'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
      'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she',
      'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their',
      'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go',
      'me', 'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know',
      'take', 'people', 'into', 'year', 'your', 'good', 'some', 'could', 'them',
      'see', 'other', 'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over',
      'think', 'also', 'back', 'after', 'use', 'two', 'how', 'our', 'work',
      'first', 'well', 'way', 'even', 'new', 'want', 'because', 'any', 'these',
      'give', 'day', 'most', 'us', 'is', 'was', 'are', 'been', 'has', 'had',
      'were', 'said', 'did', 'get', 'may', 'am', 'rt'
    ]);
    
    return stopWords.has(word);
  }

  /**
   * Calculate posting frequency from tweet timestamps
   * @param {Array} tweets - Array of tweet objects
   * @returns {string} - Posting frequency
   */
  static calculatePostingFrequency(tweets) {
    if (tweets.length < 2) {
      return 'unknown';
    }

    // Sort tweets by creation date if available
    const sortedTweets = tweets
      .filter(tweet => tweet.created_at)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    if (sortedTweets.length < 2) {
      return 'low';
    }

    const latest = new Date(sortedTweets[0].created_at);
    const oldest = new Date(sortedTweets[sortedTweets.length - 1].created_at);
    const daysDiff = (latest - oldest) / (1000 * 60 * 60 * 24);

    if (daysDiff === 0) return 'very_high';
    if (daysDiff < 7) return 'high';
    if (daysDiff < 30) return 'medium';
    return 'low';
  }

  /**
   * Get default Twitter data object
   * @returns {Object} - Default Twitter data
   */
  static getDefaultTwitterData() {
    return {
      handle: '',
      followers: 0,
      following: 0,
      postsCount: 0,
      averageLikes: 0,
      averageRetweets: 0,
      postingFrequency: 'unknown',
      topKeywords: [],
      lastScraped: new Date()
    };
  }

  /**
   * Batch scrape Twitter data for multiple competitors
   * @param {Array} twitterUrls - Array of Twitter URLs
   * @returns {Array} - Array of Twitter data
   */
  static async batchScrapeTwitter(twitterUrls) {
    const results = [];
    
    for (const twitterUrl of twitterUrls) {
      try {
        const twitterData = await this.scrapeTwitterData(twitterUrl);
        results.push({ twitterUrl, success: true, data: twitterData });
      } catch (error) {
        logger.error(`Failed to scrape Twitter for ${twitterUrl}:`, error);
        results.push({ twitterUrl, success: false, error: error.message });
      }
      
      // Add delay to respect API limits
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    return results;
  }
}

module.exports = TwitterScraper;