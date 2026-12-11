const router = require('express').Router();
const c = require('../controllers/adminController');
const { requireLogin, requireRole } = require('../middleware/auth');

router.use(requireLogin, requireRole('admin'));
router.get('/', c.dashboard);
router.post('/projects/:id/delete', c.deleteProject);
router.post('/students/:id/assign-supervisor', c.assignSupervisorToStudent);
router.get('/students/:id/edit', c.editStudentForm);
router.post('/students/:id/edit', c.updateStudent);
router.post('/students/:id/delete', c.deleteStudent);
router.get('/supervisors/new', c.supervisorForm);
router.post('/supervisors', c.createSupervisor);
router.get('/supervisors/:id/edit', c.editSupervisorForm);
router.post('/supervisors/:id/edit', c.updateSupervisor);
router.post('/supervisors/:id/delete', c.deleteSupervisor);

module.exports = router;
