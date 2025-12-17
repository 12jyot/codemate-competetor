const mongoose = require('mongoose');

const competitorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  website: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  twitterUrl: {
    type: String,
    trim: true,
    default: ''
  },
  instagramUrl: {
    type: String,
    trim: true,
    default: ''
  },
  linkedinUrl: {
    type: String,
    trim: true,
    default: ''
  },
  marketingStrategy: {
    type: String,
    trim: true,
    default: ''
  },
  competitorRank: {
    type: Number,
    required: true,
    min: 1,
    max: 15
  },
  twitterData: {
    handle: String,
    followers: Number,
    following: Number,
    postsCount: Number,
    averageLikes: Number,
    averageRetweets: Number,
    postingFrequency: String,
    topKeywords: [String],
    lastScraped: Date
  },
  websiteData: {
    title: String,
    metaDescription: String,
    ogDescription: String,
    keywords: [String],
    lastScraped: Date
  },
  lastScraped: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Create indexes for performance
competitorSchema.index({ name: 1 });
competitorSchema.index({ competitorRank: 1 });
competitorSchema.index({ category: 1 });
competitorSchema.index({ lastScraped: 1 });

// Static method for upserting competitor data
competitorSchema.statics.upsertCompetitor = async function(competitorData) {
  const { name, ...updateData } = competitorData;
  
  return this.findOneAndUpdate(
    { name },
    {
      $set: updateData,
      $setOnInsert: { name, createdAt: new Date() }
    },
    {
      new: true,
      upsert: true,
      runValidators: true
    }
  );
};

module.exports = mongoose.model('Competitor', competitorSchema);