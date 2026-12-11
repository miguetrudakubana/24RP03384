const router = require('express').Router();
const c = require('../controllers/projectController');
const { requireLogin, requireRole } = require('../middleware/auth');

router.get('/', c.search);
router.get('/new', requireLogin, requireRole('student'), c.newForm);
router.post('/', requireLogin, requireRole('student'), c.create);
router.get('/:id/edit', requireLogin, requireRole('student'), c.editForm);
router.post('/:id/update', requireLogin, requireRole('student'), c.update);
router.post('/:id/delete', requireLogin, requireRole('student'), c.remove);
router.get('/:id', c.details);

module.exports = router;
