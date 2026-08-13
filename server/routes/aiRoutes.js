const express = require('express');
const { protect } = require('../middleware/auth');
const { analyzeTranscript, generateFinalMinutesHandler } = require('../controllers/aiController');
const router = express.Router();

router.use(protect);
router.post('/analyze-transcript', analyzeTranscript);
router.post('/generate-final-minutes', generateFinalMinutesHandler);

module.exports = router;
