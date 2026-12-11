const { DataTypes } = require('sequelize');
const db = require('../config/db');

const Account = db.define('Account', {
  loginId: { type: DataTypes.STRING(100), primaryKey: true },
  passwordHash: { type: DataTypes.STRING(255), allowNull: false },
  role: { type: DataTypes.ENUM('student', 'supervisor', 'admin'), allowNull: false }
}, { tableName: 'accounts', timestamps: false });

const Student = db.define('Student', {
  studentRegNumber: { type: DataTypes.STRING(30), primaryKey: true },
  studentFirstName: { type: DataTypes.STRING(60), allowNull: false },
  studentLastName: { type: DataTypes.STRING(60), allowNull: false },
  studentGender: { type: DataTypes.STRING(20), allowNull: false },
  studentEmail: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  studentPhoneNumber: { type: DataTypes.STRING(20), allowNull: false, unique: true },
  supervisorEmail: { type: DataTypes.STRING(100), allowNull: true }
}, { tableName: 'students', timestamps: false });

const Option = db.define('Option', {
  optionCode: { type: DataTypes.STRING(20), primaryKey: true },
  optionName: { type: DataTypes.STRING(100), allowNull: false }
}, { tableName: 'options', timestamps: false });

const Department = db.define('Department', {
  departmentCode: { type: DataTypes.STRING(20), primaryKey: true },
  departmentName: { type: DataTypes.STRING(100), allowNull: false }
}, { tableName: 'departments', timestamps: false });

const Project = db.define('Project', {
  projectCode: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  projectName: { type: DataTypes.STRING(150), allowNull: false },
  projectProblems: { type: DataTypes.TEXT, allowNull: false },
  projectSolutions: { type: DataTypes.TEXT, allowNull: false },
  projectAbstract: { type: DataTypes.TEXT, allowNull: false },
  projectDissertation: { type: DataTypes.STRING(255), allowNull: true },
  projectSourceCodes: { type: DataTypes.STRING(255), allowNull: true },
  status: { type: DataTypes.ENUM('Pending', 'Approved', 'Rejected'), defaultValue: 'Pending' }
}, { tableName: 'projects', timestamps: true });

const Supervisor = db.define('Supervisor', {
  supervisorEmail: { type: DataTypes.STRING(100), primaryKey: true },
  firstName: { type: DataTypes.STRING(60), allowNull: false },
  lastName: { type: DataTypes.STRING(60), allowNull: false },
  phoneNumber: { type: DataTypes.STRING(20), allowNull: false }
}, { tableName: 'supervisors', timestamps: false });

const Message = db.define('Message', {
  messageId: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  content: { type: DataTypes.TEXT, allowNull: false },
  senderLoginId: { type: DataTypes.STRING(100), allowNull: false },
  receiverLoginId: { type: DataTypes.STRING(100), allowNull: false },
  projectCode: { type: DataTypes.INTEGER, allowNull: false }
}, { tableName: 'messages', timestamps: true });

Student.hasOne(Account, { foreignKey: 'loginId', sourceKey: 'studentRegNumber', constraints: false });
Option.hasMany(Project, { foreignKey: 'optionCode' });
Project.belongsTo(Option, { foreignKey: 'optionCode' });
Student.hasMany(Project, { foreignKey: 'studentRegNumber' });
Project.belongsTo(Student, { foreignKey: 'studentRegNumber' });
// A supervisor is assigned to a student, not to an individual project.
// This one-to-many relationship allows one supervisor to guide many students.
Student.belongsTo(Supervisor, { foreignKey: 'supervisorEmail', constraints: false });
Supervisor.hasMany(Student, { foreignKey: 'supervisorEmail', constraints: false });
// Keep the old project association for compatibility with existing project records.
Supervisor.hasMany(Project, { foreignKey: 'supervisorEmail' });
Project.belongsTo(Supervisor, { foreignKey: 'supervisorEmail' });
Department.belongsTo(Option, { foreignKey: 'optionCode' });
Option.hasMany(Department, { foreignKey: 'optionCode' });

module.exports = { db, Account, Student, Option, Department, Project, Supervisor, Message };
