require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('node:path');
const { DataTypes } = require('sequelize');
const db = require('./config/db');
const { Account, Student, Option, Department, Project, Supervisor } = require('./models');

const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const adminRoutes = require('./routes/adminRoutes');
const messageRoutes = require('./routes/messageRoutes');
const supervisorRoutes = require('./routes/supervisorRoutes');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'local-cat-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' }
}));

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.message = req.session.message || null;
  delete req.session.message;
  next();
});

app.get('/', (req, res) => {
  if (!req.session.user) return res.render('home');
  if (req.session.user.role === 'admin') return res.redirect('/admin');
  if (req.session.user.role === 'supervisor') return res.redirect('/supervisor');
  return res.redirect('/projects');
});

app.use('/', authRoutes);
app.use('/projects', projectRoutes);
app.use('/admin', adminRoutes);
app.use('/supervisor', supervisorRoutes);
app.use('/', messageRoutes);

app.use((req, res) => res.status(404).render('error', { title: 'Page not found', detail: 'The page you requested does not exist.' }));

async function start() {
  await db.authenticate();
  await db.sync();
  await ensureStudentSupervisorColumn();
  await seedDemoData();
  const port = Number(process.env.PORT || 5000);
  app.listen(port, '127.0.0.1', () => console.log(`Open http://127.0.0.1:${port}`));
}


// Add the student-level supervisor field to databases created by older versions.
async function ensureStudentSupervisorColumn() {
  const queryInterface = db.getQueryInterface();
  const columns = await queryInterface.describeTable('students');
  if (!columns.supervisorEmail) {
    await queryInterface.addColumn('students', 'supervisorEmail', {
      type: DataTypes.STRING(100),
      allowNull: true
    });
  }

  // Preserve an old project-level assignment when all of a student's projects
  // were assigned to the same supervisor. Conflicting assignments are left
  // unassigned so the administrator can choose one supervisor for the student.
  const projectColumns = await queryInterface.describeTable('projects');
  if (!projectColumns.supervisorEmail) return;

  await db.query(`
    UPDATE students s
    JOIN (
      SELECT studentRegNumber, MIN(supervisorEmail) AS supervisorEmail
      FROM projects
      WHERE supervisorEmail IS NOT NULL AND supervisorEmail <> ''
      GROUP BY studentRegNumber
      HAVING COUNT(DISTINCT supervisorEmail) = 1
    ) old_assignments ON old_assignments.studentRegNumber = s.studentRegNumber
    SET s.supervisorEmail = old_assignments.supervisorEmail
    WHERE s.supervisorEmail IS NULL
  `);

  // The student table is now the single source of truth for supervision.
  // Clearing the legacy project field prevents an intentionally unassigned
  // student from being reassigned on the next application restart.
  await db.query('UPDATE projects SET supervisorEmail = NULL WHERE supervisorEmail IS NOT NULL');
}

async function seedDemoData() {
  const bcrypt = require('bcryptjs');
  const { Account, Option, Department, Supervisor } = require('./models');
  const admin = await Account.findOne({ where: { loginId: 'admin', role: 'admin' } });
  if (!admin) await Account.create({
    loginId: 'admin', passwordHash: await bcrypt.hash('Admin123!', 10), role: 'admin'
  });

  const options = [
    ['IT', 'Information Technology'],
    ['ECOM', 'E-commerce'],
    ['ELEC', 'Electrical Engineering'],
    ['EAUTO', 'Electrical Automation'],
    ['CIVIL', 'Civil Engineering'],
    ['WATSAN', 'Water and Sanitation'],
    ['CULART', 'Culinary Arts'],
    ['ROOM', 'Room Division']
  ];
  for (const [optionCode, optionName] of options) {
    const existingOption = await Option.findByPk(optionCode);
    if (!existingOption) await Option.create({ optionCode, optionName });
  }
  const department = await Department.findByPk('ICT');
  if (!department) await Department.create({
    departmentCode: 'ICT', departmentName: 'Information and Communication Technology', optionCode: 'IT'
  });

  const supervisor = await Supervisor.findByPk('supervisor@rpmc.ac.rw');
  if (!supervisor) await Supervisor.create({
    supervisorEmail: 'supervisor@rpmc.ac.rw',
    firstName: 'Demo', lastName: 'Supervisor', phoneNumber: '0780000000'
  });
  const supervisorAccount = await Account.findOne({ where: { loginId: 'supervisor@rpmc.ac.rw' } });
  if (!supervisorAccount) await Account.create({
    loginId: 'supervisor@rpmc.ac.rw',
    passwordHash: await bcrypt.hash('Supervisor123!', 10),
    role: 'supervisor'
  });
}

start().catch(err => {
  console.error('Application could not start:', err.message);
  process.exit(1);
});
