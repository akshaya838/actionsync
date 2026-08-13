const express = require('express');
const { protect } = require('../middleware/auth');
const c = require('../controllers/meetingController');
const router = express.Router();

router.use(protect);
router.route('/').post(c.createMeeting).get(c.getMeetings);
router.get('/by-code/:code', c.getMeetingByCode);
router.route('/:id').get(c.getMeeting).put(c.updateMeeting).delete(c.deleteMeeting);
router.post('/:id/join', c.joinMeeting);
router.post('/:id/leave', c.leaveMeeting);
router.route('/:id/transcript').post(c.appendTranscript).get(c.getTranscript);
router.post('/:id/finalize', c.finalizeMeeting);

module.exports = router;
