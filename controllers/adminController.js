const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { db, Project, Student, Option, Supervisor, Account, Message } = require('../models');

exports.dashboard = async (req, res) => {
  const students = await Student.findAll({
    include: [
      { model: Project, attributes: ['projectCode'], required: false },
      { model: Supervisor, required: false }
    ],
    order: [['studentRegNumber', 'ASC']]
  });
  const projects = await Project.findAll({
    include: [
      { model: Student, include: [{ model: Supervisor, required: false }] },
      Option
    ],
    order: [['createdAt', 'DESC']]
  });
  const supervisors = await Supervisor.findAll({ order: [['supervisorEmail', 'ASC']] });
  res.render('admin', { students, projects, supervisors });
};

exports.deleteProject = async (req, res) => {
  const count = await Project.destroy({ where: { projectCode: req.params.id } });
  req.session.message = count ? 'Project deleted by administrator.' : 'Project not found.';
  res.redirect('/admin');
};

exports.assignSupervisorToStudent = async (req, res) => {
  try {
    const student = await Student.findByPk(req.params.id);
    if (!student) {
      req.session.message = 'Student not found.';
      return res.redirect('/admin');
    }

    const supervisorEmail = String(req.body.supervisorEmail || '').trim();
    if (!supervisorEmail) {
      await student.update({ supervisorEmail: null });
      req.session.message = 'Supervisor removed from this student.';
      return res.redirect('/admin');
    }

    const supervisor = await Supervisor.findByPk(supervisorEmail);
    if (!supervisor) {
      req.session.message = 'Selected supervisor was not found.';
      return res.redirect('/admin');
    }

    await student.update({ supervisorEmail: supervisor.supervisorEmail });
    req.session.message = `${supervisor.firstName} ${supervisor.lastName} assigned to ${student.studentFirstName} ${student.studentLastName}.`;
  } catch (err) {
    req.session.message = 'Could not assign the supervisor. Please try again.';
  }
  res.redirect('/admin');
};

exports.editStudentForm = async (req, res) => {
  const student = await Student.findByPk(req.params.id);
  if (!student) return res.status(404).render('error', { title: 'Student not found', detail: 'The student account could not be found.' });
  res.render('admin-user-form', { person: student, type: 'student' });
};

exports.updateStudent = async (req, res) => {
  try {
    const student = await Student.findByPk(req.params.id);
    if (!student) return res.status(404).render('error', { title: 'Student not found', detail: 'The student account could not be found.' });
    const { firstName, lastName, gender, email, phone, password } = req.body;
    if (![firstName, lastName, gender, email, phone].every(v => v && v.trim())) {
      return res.status(400).render('error', { title: 'Missing information', detail: 'Complete all student information fields.' });
    }
    if (password && password.trim() && password.length < 6) {
      return res.status(400).render('error', { title: 'Weak password', detail: 'Password must have at least 6 characters.' });
    }
    await student.update({ studentFirstName: firstName.trim(), studentLastName: lastName.trim(), studentGender: gender, studentEmail: email.trim(), studentPhoneNumber: phone.trim() });
    if (password && password.trim()) {
      await Account.update({ passwordHash: await bcrypt.hash(password, 10) }, { where: { loginId: student.studentRegNumber, role: 'student' } });
    }
    req.session.message = 'Student information updated.';
    res.redirect('/admin');
  } catch (err) {
    res.status(400).render('error', { title: 'Could not update student', detail: 'Email or phone may already belong to another account.' });
  }
};

exports.deleteStudent = async (req, res) => {
  const transaction = await db.transaction();
  try {
    const student = await Student.findByPk(req.params.id, { transaction });
    if (!student) {
      await transaction.rollback();
      req.session.message = 'Student not found.';
      return res.redirect('/admin');
    }
    const projects = await Project.findAll({ where: { studentRegNumber: student.studentRegNumber }, attributes: ['projectCode'], transaction });
    const projectCodes = projects.map(project => project.projectCode);
    if (projectCodes.length) {
      await Message.destroy({ where: { projectCode: { [Op.in]: projectCodes } }, transaction });
      await Project.destroy({ where: { projectCode: { [Op.in]: projectCodes } }, transaction });
    }
    await Account.destroy({ where: { loginId: student.studentRegNumber }, transaction });
    await student.destroy({ transaction });
    await transaction.commit();
    req.session.message = 'Student account and their project records deleted.';
  } catch (err) {
    await transaction.rollback();
    req.session.message = 'Could not delete student. Please check related records.';
  }
  res.redirect('/admin');
};

exports.editSupervisorForm = async (req, res) => {
  const supervisor = await Supervisor.findByPk(req.params.id);
  if (!supervisor) return res.status(404).render('error', { title: 'Supervisor not found', detail: 'The supervisor account could not be found.' });
  res.render('admin-user-form', { person: supervisor, type: 'supervisor' });
};

exports.updateSupervisor = async (req, res) => {
  try {
    const supervisor = await Supervisor.findByPk(req.params.id);
    if (!supervisor) return res.status(404).render('error', { title: 'Supervisor not found', detail: 'The supervisor account could not be found.' });
    const { firstName, lastName, phone, password } = req.body;
    if (![firstName, lastName, phone].every(v => v && v.trim())) {
      return res.status(400).render('error', { title: 'Missing information', detail: 'Complete all supervisor information fields.' });
    }
    if (password && password.trim() && password.length < 6) {
      return res.status(400).render('error', { title: 'Weak password', detail: 'Password must have at least 6 characters.' });
    }
    await supervisor.update({ firstName: firstName.trim(), lastName: lastName.trim(), phoneNumber: phone.trim() });
    if (password && password.trim()) {
      await Account.update({ passwordHash: await bcrypt.hash(password, 10) }, { where: { loginId: supervisor.supervisorEmail, role: 'supervisor' } });
    }
    req.session.message = 'Supervisor information updated.';
    res.redirect('/admin');
  } catch (err) {
    res.status(400).render('error', { title: 'Could not update supervisor', detail: 'Please check the information and try again.' });
  }
};

exports.deleteSupervisor = async (req, res) => {
  const transaction = await db.transaction();
  try {
    const supervisor = await Supervisor.findByPk(req.params.id, { transaction });
    if (!supervisor) {
      await transaction.rollback();
      req.session.message = 'Supervisor not found.';
      return res.redirect('/admin');
    }
    await Student.update({ supervisorEmail: null }, { where: { supervisorEmail: supervisor.supervisorEmail }, transaction });
    await Project.update({ supervisorEmail: null }, { where: { supervisorEmail: supervisor.supervisorEmail }, transaction });
    await Message.destroy({ where: { [Op.or]: [{ senderLoginId: supervisor.supervisorEmail }, { receiverLoginId: supervisor.supervisorEmail }] }, transaction });
    await Account.destroy({ where: { loginId: supervisor.supervisorEmail }, transaction });
    await supervisor.destroy({ transaction });
    await transaction.commit();
    req.session.message = 'Supervisor account deleted. Their students are now unassigned.';
  } catch (err) {
    await transaction.rollback();
    req.session.message = 'Could not delete supervisor. Please check related records.';
  }
  res.redirect('/admin');
};

exports.supervisorForm = (req, res) => res.render('supervisor-form');

exports.createSupervisor = async (req, res) => {
  try {
    const { email, firstName, lastName, phone, password } = req.body;
    if (![email, firstName, lastName, phone, password].every(Boolean) || password.length < 6) {
      return res.status(400).render('error', { title: 'Invalid information', detail: 'Complete all fields. Password must have at least 6 characters.' });
    }
    await Supervisor.create({ supervisorEmail: email, firstName, lastName, phoneNumber: phone });
    await Account.create({ loginId: email, passwordHash: await bcrypt.hash(password, 10), role: 'supervisor' });
    req.session.message = 'Supervisor account created.';
    res.redirect('/admin');
  } catch (err) {
    res.status(400).render('error', { title: 'Could not create supervisor', detail: 'Email may already be registered.' });
  }
};
