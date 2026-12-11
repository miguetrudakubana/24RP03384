const { Message, Project, Student } = require('../models');

async function allowed(project, user) {
  if (!project || !user) return false;
  return (user.role === 'student' && project.studentRegNumber === user.loginId) ||
    (user.role === 'supervisor' && project.Student?.supervisorEmail === user.loginId);
}

exports.list = async (req, res) => {
  const project = await Project.findByPk(req.params.id, { include: [Student] });
  const supervisorEmail = project?.Student?.supervisorEmail;
  if (!await allowed(project, req.session.user) || !supervisorEmail) {
    return res.status(403).render('error', { title: 'Messaging unavailable', detail: 'Messaging is available to the student and assigned supervisor after assignment.' });
  }
  const messages = await Message.findAll({
    where: { projectCode: project.projectCode }, order: [['createdAt', 'ASC']]
  });
  res.render('messages', { project, messages });
};

exports.send = async (req, res) => {
  const project = await Project.findByPk(req.params.id, { include: [Student] });
  const supervisorEmail = project?.Student?.supervisorEmail;
  if (!await allowed(project, req.session.user) || !supervisorEmail || !req.body.content?.trim()) {
    return res.status(403).render('error', { title: 'Message not sent', detail: 'Check the project assignment and message.' });
  }
  const student = req.session.user.role === 'student';
  await Message.create({
    projectCode: project.projectCode,
    content: req.body.content.trim(),
    senderLoginId: req.session.user.loginId,
    receiverLoginId: student ? supervisorEmail : project.studentRegNumber
  });
  res.redirect(`/projects/${project.projectCode}/messages`);
};
