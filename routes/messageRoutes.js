const router = require('express').Router();
const c = require('../controllers/messageController');
const { requireLogin, requireRole } = require('../middleware/auth');

router.get('/projects/:id/messages', requireLogin, requireRole('student', 'supervisor'), c.list);
router.post('/projects/:id/messages', requireLogin, requireRole('student', 'supervisor'), c.send);

module.exports = router;
