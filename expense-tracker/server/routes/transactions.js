const express = require('express');
const router = express.Router();
const {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getSummary,
  getTrends,
  exportCsv,
} = require('../controllers/transactionController');
const { protect } = require('../middleware/auth');

router.use(protect);

// NOTE: fixed paths (/summary, /trends, /export) must come BEFORE '/:id'
router.get('/summary', getSummary);
router.get('/trends', getTrends);
router.get('/export', exportCsv);
router.route('/').get(getTransactions).post(createTransaction);
router.route('/:id').put(updateTransaction).delete(deleteTransaction);

module.exports = router;
