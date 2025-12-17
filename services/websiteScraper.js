const fetch = require('node-fetch');
const { JSDOM } = require('jsdom');
const logger = require('../utils/logger');

class WebsiteScraper {
  /**
   * Scrape website metadata from a given URL
   * @param {string} url - Website URL to scrape
   * @returns {Object} - Website metadata object
   */
  static async scrapeWebsiteMetadata(url) {
    try {
      logger.info(`Scraping website metadata for: ${url}`);
      
      if (!url || url.trim() === '') {
        logger.warn('Empty URL provided for website scraping');
        return this.getDefaultWebsiteData();
      }

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1'
        },
        timeout: 10000
      });

      if (!response.ok) {
        logger.warn(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
        return this.getDefaultWebsiteData();
      }

      const html = await response.text();
      const dom = new JSDOM(html);
      const document = dom.window.document;

      const websiteData = {
        title: this.extractTitle(document),
        metaDescription: this.extractMetaDescription(document),
        ogDescription: this.extractOGDescription(document),
        keywords: this.extractKeywords(document),
        lastScraped: new Date()
      };

      logger.info(`Successfully scraped metadata for: ${url}`);
      return websiteData;

    } catch (error) {
      logger.error(`Error scraping website ${url}:`, error);
      return this.getDefaultWebsiteData();
    }
  }

  /**
   * Extract page title
   * @param {Document} document - DOM document
   * @returns {string} - Page title
   */
  static extractTitle(document) {
    const titleElement = document.querySelector('title');
    if (titleElement) {
      return titleElement.textContent.trim();
    }

    // Fallback to h1 if no title
    const h1Element = document.querySelector('h1');
    if (h1Element) {
      return h1Element.textContent.trim();
    }

    return '';
  }

  /**
   * Extract meta description
   * @param {Document} document - DOM document
   * @returns {string} - Meta description
   */
  static extractMetaDescription(document) {
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && metaDesc.getAttribute('content')) {
      return metaDesc.getAttribute('content').trim();
    }
    return '';
  }

  /**
   * Extract Open Graph description
   * @param {Document} document - DOM document
   * @returns {string} - OG description
   */
  static extractOGDescription(document) {
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc && ogDesc.getAttribute('content')) {
      return ogDesc.getAttribute('content').trim();
    }
    return '';
  }

  /**
   * Extract keywords from meta tags
   * @param {Document} document - DOM document
   * @returns {Array} - Array of keywords
   */
  static extractKeywords(document) {
    const keywords = [];

    // From meta keywords tag
    const metaKeywords = document.querySelector('meta[name="keywords"]');
    if (metaKeywords && metaKeywords.getAttribute('content')) {
      const keywordString = metaKeywords.getAttribute('content');
      keywords.push(...keywordString.split(',').map(k => k.trim()).filter(k => k));
    }

    // From common heading tags
    const headings = document.querySelectorAll('h1, h2, h3');
    headings.forEach(heading => {
      const text = heading.textContent.trim();
      if (text && text.length < 100) { // Avoid long headings
        keywords.push(text);
      }
    });

    // From meta tags that might contain relevant keywords
    const relevantMetaTags = document.querySelectorAll('meta[name^="twitter"], meta[property^="og"]');
    relevantMetaTags.forEach(tag => {
      const content = tag.getAttribute('content');
      if (content && content.length < 200) {
        keywords.push(content);
      }
    });

    // Remove duplicates and limit to 20 keywords
    const uniqueKeywords = [...new Set(keywords)].filter(k => k.length > 2);
    return uniqueKeywords.slice(0, 20);
  }

  /**
   * Generate company description from scraped data
   * @param {Object} websiteData - Website metadata
   * @returns {string} - Generated company description
   */
  static generateDescription(websiteData) {
    const { title, metaDescription, ogDescription, keywords } = websiteData;

    // Prioritize meta description
    if (metaDescription && metaDescription.length > 20) {
      return metaDescription;
    }

    // Use OG description as fallback
    if (ogDescription && ogDescription.length > 20) {
      return ogDescription;
    }

    // Generate from title and keywords
    if (title) {
      const keywordStr = keywords.slice(0, 3).join(', ');
      return `${title}. ${keywordStr ? `Focus areas: ${keywordStr}.` : ''}`;
    }

    return 'No description available';
  }

  /**
   * Get default website data object
   * @returns {Object} - Default website data
   */
  static getDefaultWebsiteData() {
    return {
      title: '',
      metaDescription: '',
      ogDescription: '',
      keywords: [],
      lastScraped: new Date()
    };
  }

  /**
   * Batch scrape multiple websites
   * @param {Array} urls - Array of website URLs
   * @returns {Array} - Array of website metadata
   */
  static async batchScrapeWebsites(urls) {
    const results = [];
    
    for (const url of urls) {
      try {
        const metadata = await this.scrapeWebsiteMetadata(url);
        results.push({ url, success: true, data: metadata });
      } catch (error) {
        logger.error(`Failed to scrape ${url}:`, error);
        results.push({ url, success: false, error: error.message });
      }
      
      // Add small delay to be respectful to servers
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    return results;
  }
}

module.exports = WebsiteScraper;