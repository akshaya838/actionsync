const express = require('express');
const { protect } = require('../middleware/auth');
const c = require('../controllers/actionItemController');
const router = express.Router();

router.use(protect);
router.route('/').post(c.createActionItem).get(c.getActionItems);
router.route('/:id').get(c.getActionItem).put(c.updateActionItem).delete(c.deleteActionItem);

module.exports = router;
