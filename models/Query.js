const mongoose = require('mongoose');

const querySchema = new mongoose.Schema({
  title: String,
  description: String,
  category: String,
  userEmail: String,
  date: { type: Date, default: Date.now },
  recommendationCount: { type: Number, default: 0 },
});

module.exports = mongoose.model('Query', querySchema);
