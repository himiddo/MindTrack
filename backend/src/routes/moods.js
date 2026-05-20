const express = require('express');
const authenticate = require('../middleware/auth');
const {
  getEntries,
  createEntry,
  updateEntry,
  deleteEntry,
  getDashboard,
} = require('../controllers/moodController');

const router = express.Router();

router.use(authenticate);

router.get('/dashboard', getDashboard);
router.get('/', getEntries);
router.post('/', createEntry);
router.put('/:id', updateEntry);
router.delete('/:id', deleteEntry);

module.exports = router;
