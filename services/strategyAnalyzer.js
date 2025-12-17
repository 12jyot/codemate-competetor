const logger = require('../utils/logger');

class StrategyAnalyzer {
  /**
   * Analyze marketing strategy from combined Twitter and website data
   * @param {Object} competitor - Competitor object with scraped data
   * @returns {string} - Marketing strategy classification and summary
   */
  static analyzeMarketingStrategy(competitor) {
    try {
      const { name, twitterData, websiteData } = competitor;
      
      logger.info(`Analyzing marketing strategy for: ${name}`);

      const strategy = this.classifyMarketingStrategy(twitterData, websiteData);
      const summary = this.generateStrategySummary(strategy, twitterData, websiteData);

      logger.info(`Marketing strategy analyzed for ${name}: ${strategy}`);
      return { strategy, summary };

    } catch (error) {
      logger.error(`Error analyzing marketing strategy for ${competitor.name}:`, error);
      return {
        strategy: 'Mixed Strategy',
        summary: 'Unable to determine marketing strategy due to insufficient data.'
      };
    }
  }

  /**
   * Classify marketing strategy based on data patterns
   * @param {Object} twitterData - Twitter scraped data
   * @param {Object} websiteData - Website scraped data
   * @returns {string} - Strategy classification
   */
  static classifyMarketingStrategy(twitterData, websiteData) {
    const scores = {
      educational: 0,
      productLed: 0,
      community: 0,
      enterprise: 0
    };

    // Analyze Twitter data
    if (twitterData && twitterData.topKeywords) {
      const keywords = twitterData.topKeywords;
      
      // Educational content indicators
      const educationalKeywords = ['tutorial', 'guide', 'learn', 'education', 'howto', 'tips', 'best practices'];
      scores.educational += this.countKeywordMatches(keywords, educationalKeywords);

      // Product-led growth indicators
      const productKeywords = ['product', 'feature', 'launch', 'update', 'release', 'tool', 'software'];
      scores.productLed += this.countKeywordMatches(keywords, productKeywords);

      // Community-driven indicators
      const communityKeywords = ['community', 'team', 'users', 'developer', 'open source', 'code', 'github'];
      scores.community += this.countKeywordMatches(keywords, communityKeywords);

      // Enterprise-focused indicators
      const enterpriseKeywords = ['enterprise', 'business', 'corporate', 'scaling', 'security', 'compliance'];
      scores.enterprise += this.countKeywordMatches(keywords, enterpriseKeywords);

      // Consider posting frequency
      if (twitterData.postingFrequency === 'high' || twitterData.postingFrequency === 'very_high') {
        scores.community += 1; // High engagement suggests community focus
      }
    }

    // Analyze website data
    if (websiteData && websiteData.keywords) {
      const keywords = websiteData.keywords;
      
      const educationalKeywords = ['learn', 'education', 'tutorial', 'course', 'training'];
      scores.educational += this.countKeywordMatches(keywords, educationalKeywords) * 0.5;

      const productKeywords = ['product', 'solution', 'platform', 'tool', 'service'];
      scores.productLed += this.countKeywordMatches(keywords, productKeywords) * 0.5;

      const communityKeywords = ['community', 'developers', 'open source', 'collaboration'];
      scores.community += this.countKeywordMatches(keywords, communityKeywords) * 0.5;

      const enterpriseKeywords = ['enterprise', 'business', 'corporate', 'professional'];
      scores.enterprise += this.countKeywordMatches(keywords, enterpriseKeywords) * 0.5;
    }

    // Determine dominant strategy
    const maxScore = Math.max(...Object.values(scores));
    if (maxScore === 0) {
      return 'Mixed Strategy';
    }

    const dominantStrategy = Object.entries(scores)
      .find(([, score]) => score === maxScore)[0];

    // Map to strategy names
    const strategyMap = {
      educational: 'Educational Content',
      productLed: 'Product-Led Growth',
      community: 'Community-Driven',
      enterprise: 'Enterprise-Focused'
    };

    return strategyMap[dominantStrategy] || 'Mixed Strategy';
  }

  /**
   * Count keyword matches in an array
   * @param {Array} targetKeywords - Keywords to search in
   * @param {Array} matchKeywords - Keywords to match against
   * @returns {number} - Number of matches
   */
  static countKeywordMatches(targetKeywords, matchKeywords) {
    return targetKeywords.reduce((count, keyword) => {
      const lowerKeyword = keyword.toLowerCase();
      const hasMatch = matchKeywords.some(match => 
        lowerKeyword.includes(match.toLowerCase()) || match.toLowerCase().includes(lowerKeyword)
      );
      return count + (hasMatch ? 1 : 0);
    }, 0);
  }

  /**
   * Generate human-readable strategy summary
   * @param {string} strategy - Classified strategy
   * @param {Object} twitterData - Twitter data
   * @param {Object} websiteData - Website data
   * @returns {string} - Strategy summary
   */
  static generateStrategySummary(strategy, twitterData, websiteData) {
    const summaries = {
      'Educational Content': this.generateEducationalSummary(twitterData, websiteData),
      'Product-Led Growth': this.generateProductLedSummary(twitterData, websiteData),
      'Community-Driven': this.generateCommunitySummary(twitterData, websiteData),
      'Enterprise-Focused': this.generateEnterpriseSummary(twitterData, websiteData),
      'Mixed Strategy': this.generateMixedSummary(twitterData, websiteData)
    };

    return summaries[strategy] || summaries['Mixed Strategy'];
  }

  static generateEducationalSummary(twitterData, websiteData) {
    let summary = 'Focuses on educational content marketing, providing valuable learning resources and tutorials';
    
    if (twitterData && twitterData.postingFrequency === 'high') {
      summary += ' with regular educational content on social media';
    }
    
    if (websiteData && websiteData.metaDescription) {
      summary += ', emphasizing knowledge sharing and skill development';
    }
    
    return summary + '.';
  }

  static generateProductLedSummary(twitterData, websiteData) {
    let summary = 'Employs product-led growth strategy, highlighting features and product benefits';
    
    if (twitterData && twitterData.averageLikes > 100) {
      summary += ' with strong engagement on product announcements';
    }
    
    if (websiteData && websiteData.title) {
      summary += ', focusing on product value propositions';
    }
    
    return summary + '.';
  }

  static generateCommunitySummary(twitterData, websiteData) {
    let summary = 'Builds community-driven marketing, engaging users and developers';
    
    if (twitterData && twitterData.followers > 10000) {
      summary += ' with substantial social media following';
    }
    
    if (twitterData && twitterData.topKeywords.includes('open source')) {
      summary += ', leveraging open source community engagement';
    }
    
    return summary + '.';
  }

  static generateEnterpriseSummary(twitterData, websiteData) {
    let summary = 'Targets enterprise market with business-focused messaging';
    
    if (websiteData && websiteData.metaDescription) {
      summary += ', emphasizing business value and corporate solutions';
    }
    
    if (twitterData && twitterData.postingFrequency === 'medium') {
      summary += ' with professional, consistent communication';
    }
    
    return summary + '.';
  }

  static generateMixedSummary(twitterData, websiteData) {
    let summary = 'Employs mixed marketing strategy across multiple channels';
    
    if (twitterData && twitterData.topKeywords.length > 0) {
      summary += ', covering diverse topics including ' + twitterData.topKeywords.slice(0, 3).join(', ');
    }
    
    if (websiteData && websiteData.title) {
      summary += ', with balanced product and audience messaging';
    }
    
    return summary + '.';
  }

  /**
   * Batch analyze marketing strategies for multiple competitors
   * @param {Array} competitors - Array of competitor objects
   * @returns {Array} - Array of strategy analysis results
   */
  static async batchAnalyzeStrategies(competitors) {
    const results = [];
    
    for (const competitor of competitors) {
      try {
        const analysis = this.analyzeMarketingStrategy(competitor);
        results.push({
          name: competitor.name,
          success: true,
          strategy: analysis.strategy,
          summary: analysis.summary
        });
      } catch (error) {
        logger.error(`Failed to analyze strategy for ${competitor.name}:`, error);
        results.push({
          name: competitor.name,
          success: false,
          error: error.message
        });
      }
    }
    
    return results;
  }
}

module.exports = StrategyAnalyzer;