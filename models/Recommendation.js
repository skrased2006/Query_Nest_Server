const mongoose = require('mongoose');

const recommendationSchema = new mongoose.Schema({
  queryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Query' },
  recommendedProductId: String,
  recommenderEmail: String,
  comment: String,
  timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Recommendation', recommendationSchema);
