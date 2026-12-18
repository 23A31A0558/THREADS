const express = require('express');
const { getDemands, recordDemand, deleteDemand } = require('../controllers/demandController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, getDemands);
router.post('/', protect, recordDemand);
router.delete('/:id', protect, deleteDemand);

module.exports = router;

