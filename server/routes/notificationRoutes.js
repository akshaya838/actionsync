const express = require('express');
const { protect } = require('../middleware/auth');
const c = require('../controllers/notificationController');
const router = express.Router();

router.use(protect);
router.get('/', c.getNotifications);
router.put('/:id/read', c.markRead);
router.put('/read-all', c.markAllRead);

module.exports = router;
