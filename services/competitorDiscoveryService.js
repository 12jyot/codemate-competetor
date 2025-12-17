const competitorsSeed = require('../data/competitorsSeed');
const logger = require('../utils/logger');

class CompetitorDiscoveryService {
  /**
   * Load and normalize competitors from seed data
   * @returns {Array} - Normalized competitor objects
   */
  static loadTopCompetitors() {
    try {
      logger.info('Loading top 15 competitors from seed data');
      
      const normalizedCompetitors = competitorsSeed.map(competitor => {
        return {
          name: competitor.name,
          website: competitor.website,
          category: competitor.category,
          twitterUrl: competitor.twitterUrl || '',
          instagramUrl: competitor.instagramUrl || '',
          linkedinUrl: competitor.linkedinUrl || '',
          competitorRank: competitor.rank,
          lastScraped: new Date()
        };
      });

      logger.info(`Successfully loaded ${normalizedCompetitors.length} competitors`);
      return normalizedCompetitors;
    } catch (error) {
      logger.error('Error loading competitor seed data:', error);
      throw new Error('Failed to load competitor seed data');
    }
  }

  /**
   * Normalize URLs to ensure consistent format
   * @param {string} url - URL to normalize
   * @returns {string} - Normalized URL
   */
  static normalizeUrl(url) {
    if (!url || url.trim() === '') return '';
    
    url = url.trim();
    
    // Ensure URL has protocol
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    
    try {
      const urlObj = new URL(url);
      return urlObj.href;
    } catch (error) {
      logger.warn(`Invalid URL format: ${url}`);
      return '';
    }
  }

  /**
   * Extract Twitter handle from Twitter URL
   * @param {string} twitterUrl - Twitter profile URL
   * @returns {string} - Twitter handle
   */
  static extractTwitterHandle(twitterUrl) {
    if (!twitterUrl || twitterUrl.trim() === '') return '';
    
    try {
      const url = new URL(twitterUrl);
      const pathParts = url.pathname.split('/').filter(part => part);
      return pathParts[pathParts.length - 1] || '';
    } catch (error) {
      logger.warn(`Invalid Twitter URL: ${twitterUrl}`);
      return '';
    }
  }

  /**
   * Get competitor by rank
   * @param {number} rank - Competitor rank
   * @returns {Object|null} - Competitor object or null
   */
  static getCompetitorByRank(rank) {
    const competitors = this.loadTopCompetitors();
    return competitors.find(comp => comp.competitorRank === rank) || null;
  }

  /**
   * Get all competitors in a specific category
   * @param {string} category - Category to filter by
   * @returns {Array} - Competitors in the category
   */
  static getCompetitorsByCategory(category) {
    const competitors = this.loadTopCompetitors();
    return competitors.filter(comp => comp.category === category);
  }
}

module.exports = CompetitorDiscoveryService;