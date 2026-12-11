const { Op } = require('sequelize');
const { Project, Student, Option, Supervisor } = require('../models');

exports.search = async (req, res) => {
  const q = String(req.query.q || '').trim();
  const where = { status: 'Approved' };

  if (q) {
    where[Op.or] = [
      { projectName: { [Op.like]: `%${q}%` } },
      { projectProblems: { [Op.like]: `%${q}%` } },
      { projectSolutions: { [Op.like]: `%${q}%` } },
      { projectAbstract: { [Op.like]: `%${q}%` } },
      { '$Option.optionName$': { [Op.like]: `%${q}%` } },
      { '$Option.optionCode$': { [Op.like]: `%${q}%` } }
    ];
  }

  const projects = await Project.findAll({
    where,
    include: [
      { model: Option, required: false },
      { model: Student, required: false, include: [{ model: Supervisor, required: false }] }
    ],
    order: [['createdAt', 'DESC']]
  });

  let myProjects = [];
  if (req.session.user?.role === 'student') {
    myProjects = await Project.findAll({
      where: { studentRegNumber: req.session.user.loginId },
      include: [Option, { model: Student, required: false, include: [{ model: Supervisor, required: false }] }],
      order: [['createdAt', 'DESC']]
    });
  }

  res.render('projects', { projects, myProjects, q });
};

exports.newForm = async (req, res) => {
  const options = await Option.findAll();
  res.render('project-form', { project: null, options });
};

exports.create = async (req, res) => {
  try {
    const { projectName, projectProblems, projectSolutions, projectAbstract, optionCode } = req.body;
    if (![projectName, projectProblems, projectSolutions, projectAbstract, optionCode].every(v => v && v.trim())) {
      return res.status(400).render('error', { title: 'Missing information', detail: 'Complete all required project fields.' });
    }
    await Project.create({
      projectName: projectName.trim(), projectProblems: projectProblems.trim(),
      projectSolutions: projectSolutions.trim(), projectAbstract: projectAbstract.trim(),
      optionCode, studentRegNumber: req.session.user.loginId
    });
    req.session.message = 'Your project proposal has been submitted.';
    res.redirect('/projects');
  } catch (err) {
    res.status(400).render('error', { title: 'Could not submit', detail: 'Please check your project information.' });
  }
};

exports.editForm = async (req, res) => {
  const project = await Project.findOne({ where: { projectCode: req.params.id, studentRegNumber: req.session.user.loginId, status: 'Pending' } });
  if (!project) return res.status(404).render('error', { title: 'Not available', detail: 'Only your pending proposals can be edited.' });
  const options = await Option.findAll();
  res.render('project-form', { project, options });
};

exports.update = async (req, res) => {
  const project = await Project.findOne({ where: { projectCode: req.params.id, studentRegNumber: req.session.user.loginId, status: 'Pending' } });
  if (!project) return res.status(404).render('error', { title: 'Not available', detail: 'Only your pending proposals can be updated.' });
  const { projectName, projectProblems, projectSolutions, projectAbstract, optionCode } = req.body;
  await project.update({ projectName, projectProblems, projectSolutions, projectAbstract, optionCode });
  req.session.message = 'Proposal updated.';
  res.redirect('/projects');
};

exports.remove = async (req, res) => {
  const count = await Project.destroy({ where: { projectCode: req.params.id, studentRegNumber: req.session.user.loginId, status: { [Op.ne]: 'Approved' } } });
  req.session.message = count ? 'Proposal deleted.' : 'You cannot delete a project after your supervisor has approved it.';
  res.redirect('/projects');
};

exports.details = async (req, res) => {
  const project = await Project.findByPk(req.params.id, {
    include: [
      { model: Student, include: [{ model: Supervisor, required: false }] },
      Option
    ]
  });
  const user = req.session.user;
  const isOwner = user?.role === 'student' && user.loginId === project?.studentRegNumber;
  const isAdmin = user?.role === 'admin';
  const isAssignedSupervisor = user?.role === 'supervisor' && project?.Student?.supervisorEmail === user.loginId;
  if (!project || (project.status !== 'Approved' && !isOwner && !isAdmin && !isAssignedSupervisor)) {
    return res.status(404).render('error', { title: 'Project not found', detail: 'This project is not available to your account.' });
  }
  res.render('project-details', { project });
};
