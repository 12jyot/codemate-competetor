const Competitor = require('../models/Competitor');
const CompetitorDiscoveryService = require('../services/competitorDiscoveryService');
const WebsiteScraper = require('../services/websiteScraper');
const TwitterScraper = require('../services/twitterScraper');
const StrategyAnalyzer = require('../services/strategyAnalyzer');
const logger = require('../utils/logger');

class CompetitorScrapeController {
  /**
   * Main scraping orchestrator - scrapes all top 15 competitors
   */
  static async scrapeTopCompetitors(req, res) {
    const startTime = Date.now();
    
    try {
      logger.info('Starting full competitor scraping pipeline');
      
      // Step 1: Load top 15 competitors from seed data
      const competitors = CompetitorDiscoveryService.loadTopCompetitors();
      logger.info(`Loaded ${competitors.length} competitors for scraping`);

      let successCount = 0;
      let failureCount = 0;
      const results = [];

      // Step 2: Scrape website metadata for all competitors
      logger.info('Starting website metadata scraping');
      const websiteResults = await WebsiteScraper.batchScrapeWebsites(
        competitors.map(comp => comp.website)
      );

      // Step 3: Scrape Twitter data for all competitors
      logger.info('Starting Twitter data scraping');
      const twitterResults = await TwitterScraper.batchScrapeTwitter(
        competitors.map(comp => comp.twitterUrl)
      );

      // Step 4: Process each competitor and store in database
      logger.info('Processingcompetitors and storing in database');
      
      for (let i = 0; i < competitors.length; i++) {
        const competitor = competitors[i];
        const websiteResult = websiteResults[i];
        const twitterResult = twitterResults[i];

        try {
          // Prepare competitor data with scraped information
          const enrichedCompetitor = { ...competitor };

          // Add website data
          if (websiteResult.success && websiteResult.data) {
            enrichedCompetitor.websiteData = websiteResult.data;
            enrichedCompetitor.description = WebsiteScraper.generateDescription(websiteResult.data);
          } else {
            enrichedCompetitor.websiteData = WebsiteScraper.getDefaultWebsiteData();
            enrichedCompetitor.description = `${competitor.name} - ${competitor.category}`;
          }

          // Add Twitter data
          if (twitterResult.success && twitterResult.data) {
            enrichedCompetitor.twitterData = twitterResult.data;
          } else {
            enrichedCompetitor.twitterData = TwitterScraper.getDefaultTwitterData();
          }

          // Step 5: Analyze marketing strategy
          const strategyAnalysis = StrategyAnalyzer.analyzeMarketingStrategy(enrichedCompetitor);
          enrichedCompetitor.marketingStrategy = strategyAnalysis.strategy;

          // Step 6: Upsert to database
          await Competitor.upsertCompetitor(enrichedCompetitor);
          
          results.push({
            name: competitor.name,
            rank: competitor.competitorRank,
            status: 'success',
            website: websiteResult.success,
            twitter: twitterResult.success,
            strategy: strategyAnalysis.strategy
          });
          
          successCount++;
          logger.info(`Successfully processed competitor: ${competitor.name}`);

        } catch (error) {
          logger.error(`Failed to process competitor ${competitor.name}:`, error);
          
          results.push({
            name: competitor.name,
            rank: competitor.competitorRank,
            status: 'failed',
            error: error.message
          });
          
          failureCount++;
        }
      }

      const endTime = Date.now();
      const duration = (endTime - startTime) / 1000; // Convert to seconds

      logger.info(`Scraping pipeline completed in ${duration.toFixed(2)}s - ${successCount} success, ${failureCount} failures`);

      // Step 7: Return comprehensive response
      const response = {
        success: true,
        message: `Competitor scraping completed successfully`,
        timestamp: new Date().toISOString(),
        duration: `${duration.toFixed(2)}s`,
        summary: {
          total: competitors.length,
          success: successCount,
          failures: failureCount,
          websiteScraping: websiteResults.filter(r => r.success).length,
          twitterScraping: twitterResults.filter(r => r.success).length
        },
        results: results,
        data: {
          competitorsProcessed: successCount,
          strategiesIdentified: [...new Set(results
            .filter(r => r.status === 'success')
            .map(r => r.strategy)
          )]
        }
      };

      return res.status(200).json(response);

    } catch (error) {
      logger.error('Critical error in scraping pipeline:', error);
      
      return res.status(500).json({
        success: false,
        message: 'Scraping pipeline failed',
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get scraping status and results
   */
  static async getScrapingResults(req, res) {
    try {
      const competitors = await Competitor.find({})
        .sort({ competitorRank: 1 })
        .select('name website category competitorRank marketingStrategy lastScraped twitterData.followers websiteData.title');

      if (!competitors || competitors.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No competitor data found. Please run the scraping process first.',
          data: []
        });
      }

      const summary = {
        total: competitors.length,
        withWebsiteData: competitors.filter(c => c.websiteData && c.websiteData.title).length,
        withTwitterData: competitors.filter(c => c.twitterData && c.twitterData.followers > 0).length,
        strategies: [...new Set(competitors.map(c => c.marketingStrategy).filter(Boolean))],
        lastUpdated: Math.max(...competitors.map(c => new Date(c.lastScraped)))
      };

      return res.status(200).json({
        success: true,
        message: 'Competitor data retrieved successfully',
        summary,
        data: competitors
      });

    } catch (error) {
      logger.error('Error retrieving scraping results:', error);
      
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve competitor data',
        error: error.message
      });
    }
  }

  /**
   * Get single competitor details
   */
  static async getCompetitorById(req, res) {
    try {
      const { id } = req.params;
      
      const competitor = await Competitor.findById(id);
      
      if (!competitor) {
        return res.status(404).json({
          success: false,
          message: 'Competitor not found'
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Competitor retrieved successfully',
        data: competitor
      });

    } catch (error) {
      logger.error('Error retrieving competitor:', error);
      
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve competitor',
        error: error.message
      });
    }
  }

  /**
   * Force re-scrape specific competitor
   */
  static async rescrapeCompetitor(req, res) {
    try {
      const { id } = req.params;
      
      // Find existing competitor
      const existingCompetitor = await Competitor.findById(id);
      if (!existingCompetitor) {
        return res.status(404).json({
          success: false,
          message: 'Competitor not found'
        });
      }

      logger.info(`Force re-scraping competitor: ${existingCompetitor.name}`);

      // Scrape website
      const websiteData = await WebsiteScraper.scrapeWebsiteMetadata(existingCompetitor.website);
      const description = WebsiteScraper.generateDescription(websiteData);

      // Scrape Twitter
      const twitterData = await TwitterScraper.scrapeTwitterData(existingCompetitor.twitterUrl);

      // Analyze strategy
      const competitorForAnalysis = {
        ...existingCompetitor.toObject(),
        websiteData,
        twitterData,
        description
      };
      const strategyAnalysis = StrategyAnalyzer.analyzeMarketingStrategy(competitorForAnalysis);

      // Update database
      const updatedCompetitor = await Competitor.findByIdAndUpdate(
        id,
        {
          websiteData,
          twitterData,
          description,
          marketingStrategy: strategyAnalysis.strategy,
          lastScraped: new Date()
        },
        { new: true }
      );

      logger.info(`Successfully re-scraped competitor: ${existingCompetitor.name}`);

      return res.status(200).json({
        success: true,
        message: 'Competitor re-scraped successfully',
        data: {
          name: updatedCompetitor.name,
          strategy: strategyAnalysis.strategy,
          website: websiteData.title ? 'success' : 'failed',
          twitter: twitterData.followers > 0 ? 'success' : 'failed'
        }
      });

    } catch (error) {
      logger.error('Error re-scraping competitor:', error);
      
      return res.status(500).json({
        success: false,
        message: 'Failed to re-scrape competitor',
        error: error.message
      });
    }
  }
}

module.exports = CompetitorScrapeController;