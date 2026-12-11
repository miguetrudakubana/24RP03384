const bcrypt = require('bcryptjs');
const { Account, Student, Option } = require('../models');

exports.registerForm = async (req, res) => {
  const options = await Option.findAll();
  res.render('register', { options });
};

exports.register = async (req, res) => {
  try {
    const { regNo, firstName, lastName, gender, email, phone, optionCode, password } = req.body;
    if (![regNo, firstName, lastName, gender, email, phone, optionCode, password].every(v => v && v.trim())) {
      return res.status(400).render('error', { title: 'Missing information', detail: 'Please complete every required field.' });
    }
    if (password.length < 6) {
      return res.status(400).render('error', { title: 'Weak password', detail: 'Password must contain at least 6 characters.' });
    }
    const existing = await Account.findByPk(regNo);
    if (existing) return res.status(409).render('error', { title: 'Account exists', detail: 'This registration number is already registered.' });

    const hash = await bcrypt.hash(password, 10);
    await Student.create({
      studentRegNumber: regNo.trim(), studentFirstName: firstName.trim(),
      studentLastName: lastName.trim(), studentGender: gender,
      studentEmail: email.trim(), studentPhoneNumber: phone.trim()
    });
    await Account.create({ loginId: regNo.trim(), passwordHash: hash, role: 'student' });
    req.session.message = 'Account created. You can now log in.';
    res.redirect('/login');
  } catch (err) {
    res.status(400).render('error', { title: 'Registration failed', detail: 'Registration number, email or phone may already exist. Check your details.' });
  }
};

exports.loginForm = (req, res) => res.render('login');

exports.login = async (req, res) => {
  const { loginId, password, role } = req.body;
  const allowedRoles = ['student', 'supervisor', 'admin'];
  if (!allowedRoles.includes(role)) {
    return res.status(400).render('login', { error: 'Please choose whether you are a student, supervisor or admin.' });
  }

  const account = await Account.findByPk(loginId);
  if (!account || account.role !== role || !(await bcrypt.compare(password || '', account.passwordHash))) {
    return res.status(401).render('login', { error: 'Incorrect login details or selected account type.' });
  }
  req.session.user = { loginId: account.loginId, role: account.role };
  res.redirect('/');
};

exports.logout = (req, res) => req.session.destroy(() => res.redirect('/'));
