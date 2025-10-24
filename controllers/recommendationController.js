const Recommendation = require('../models/Recommendation');
const Query = require('../models/Query');

exports.addRecommendation = async (req, res) => {
  const data = req.body;

  if (!data.recommendedProductId) {
    return res.status(400).json({ error: "recommendedProductId is required" });
  }

  const recommendation = await Recommendation.create({
    ...data,
    queryId: data.queryId,
    timestamp: new Date(),
  });

  await Query.findByIdAndUpdate(data.queryId, { $inc: { recommendationCount: 1 } });

  res.json(recommendation);
};

exports.getRecommendationsByProduct = async (req, res) => {
  const result = await Recommendation.find({ recommendedProductId: req.params.id });
  res.json(result);
};

exports.deleteRecommendation = async (req, res) => {
  const recommendation = await Recommendation.findByIdAndDelete(req.params.id);
  if (!recommendation) {
    return res.status(404).json({ error: 'Not found' });
  }

  await Query.findByIdAndUpdate(recommendation.queryId, { $inc: { recommendationCount: -1 } });
  res.json({ message: 'Deleted & count updated' });
};

exports.getMyRecommendations = async (req, res) => {
  const email = req.query.email;
  const result = await Recommendation.find({ recommenderEmail: email });
  res.json(result);
};

exports.getRecommendationsForMe = async (req, res) => {
  const email = req.query.email;
  const userQueries = await Query.find({ userEmail: email });
  const queryIds = userQueries.map(q => q._id);
  const recommendations = await Recommendation.find({ queryId: { $in: queryIds } });
  res.json(recommendations);
};
