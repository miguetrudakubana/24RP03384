const router = require('express').Router();
const { requireLogin, requireRole } = require('../middleware/auth');
const { Project, Student, Option } = require('../models');

router.use(requireLogin, requireRole('supervisor'));

router.get('/', async (req, res) => {
  const students = await Student.findAll({
    where: { supervisorEmail: req.session.user.loginId },
    include: [{
      model: Project,
      include: [{ model: Option, required: false }],
      required: false
    }],
    order: [['studentRegNumber', 'ASC']]
  });
  res.render('supervisor', { students });
});

router.post('/projects/:id/decision', async (req, res) => {
  const project = await Project.findOne({
    where: { projectCode: req.params.id },
    include: [{ model: Student, where: { supervisorEmail: req.session.user.loginId }, required: true }]
  });
  if (!project) {
    req.session.message = 'This project is not assigned to you.';
  } else if (project.status === 'Approved') {
    req.session.message = 'This project has already been approved.';
  } else if (['Approved', 'Rejected'].includes(req.body.status) && project.status !== req.body.status) {
    await project.update({ status: req.body.status });
    req.session.message = `Project ${req.body.status.toLowerCase()}.`;
  } else {
    req.session.message = 'Invalid project decision.';
  }
  res.redirect('/supervisor');
});

module.exports = router;
