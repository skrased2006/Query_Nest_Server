const express = require('express');
const router = express.Router();
const verifyFirebaseToken = require('../middleware/verifyFirebaseToken');
const {
  addRecommendation,
  getRecommendationsByProduct,
  deleteRecommendation,
  getMyRecommendations,
  getRecommendationsForMe
} = require('../controllers/recommendationController');

router.post('/', addRecommendation);
router.get('/:id', getRecommendationsByProduct);
router.delete('/:id', deleteRecommendation);
router.get('/my/all', verifyFirebaseToken, getMyRecommendations);
router.get('/for-me', verifyFirebaseToken, getRecommendationsForMe);

module.exports = router;
