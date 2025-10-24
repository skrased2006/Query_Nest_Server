const express = require('express');
const router = express.Router();
const verifyFirebaseToken = require('../middleware/verifyFirebaseToken');
const {
  createQuery,
  getAllQueries,
  getQueryById,
  getQueriesByEmail,
  deleteQuery,
  updateQuery
} = require('../controllers/queryController');

router.post('/', createQuery);
router.get('/', getAllQueries);
router.get('/id/:id', getQueryById);
router.get('/email/:email', verifyFirebaseToken, getQueriesByEmail);
router.delete('/:id', deleteQuery);
router.patch('/id/:id', updateQuery);

module.exports = router;
