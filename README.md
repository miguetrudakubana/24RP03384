# RP Musanze College FYP Portal — Level 3 CAT

A simple local teaching project built with Node.js, Express, EJS, Sequelize v6 and MySQL. It follows the MVC and CRUD examples in Unit 3.

## 1. Requirements
- Node.js LTS and npm
- MySQL Server (XAMPP or MySQL Workbench can be used)
- Visual Studio Code

## 2. Setup
1. Rename this folder using your own registration number, as required by the CAT.
2. Open the folder in VS Code.
3. Start MySQL.
4. Open phpMyAdmin or MySQL Workbench and run `database.sql`.
5. Copy `.env.example` and rename the copy to `.env`.
6. Update `DB_USER` and `DB_PASSWORD` in `.env` to match your MySQL settings.
7. Open the VS Code terminal in this folder and run:

```bash
npm install
npm start
```

8. Open `http://127.0.0.1:5000`.

## 3. Demo accounts
- Administrator: `admin` / `Admin123!`
- Supervisor: `supervisor@rpmc.ac.rw` / `Supervisor123!`

Students create their own accounts from the Register page.

## 4. Main functions
### Student
- Register and log in using registration number and password.
- Search approved projects.
- Submit a proposal with project name, problem, solution and abstract.
- Edit or delete a proposal while its status is Pending.
- View the decision and message an assigned supervisor.

### Administrator
- View every registered student immediately, including whether they have submitted a proposal.
- View, edit and delete student and supervisor accounts.
- Review all submitted proposals and delete any project.
- Create supervisor accounts.
- Assign one supervisor to each student. The same supervisor can be assigned to many students.

### Supervisor
- Log in using the email and password created by the administrator.
- View all students assigned to them, including students who have not submitted a project yet.
- Review every project submitted by their assigned students and approve or reject proposals.
- Send and receive messages from assigned students.

## 5. Project structure
```text
YOUR_REGISTRATION_NUMBER_FYP_PORTAL/
  config/db.js
  controllers/
  middleware/auth.js
  models/index.js
  public/style.css
  routes/
  views/
  index.js
  database.sql
  .env.example
  package.json
  README.md
```

## 6. MVC explanation
- **Model:** `models/index.js` defines Student, Option, Department, Project, Supervisor, Account and Message.
- **View:** `views/` contains EJS pages shown in the browser.
- **Controller:** `controllers/` contains the logic for registration, projects, administration and messages.
- **Routes:** `routes/` connects URLs to controller functions.
- **Middleware:** checks whether a user is logged in and has the correct role.

## 7. Database notes
The assignment's main entities are Student, Option, Department, Project and Supervisor. The application adds Account for secure login and Message for student-supervisor communication. A project also stores the student who submitted it and its status.

The first demo option and department are inserted automatically. Sequelize creates the tables on first startup. This is suitable for a classroom demonstration; a production system should use migrations, stronger account administration, HTTPS, CSRF protection, backups and role-based security review.

## 8. CAT demonstration order
1. Show the home page.
2. Register a student and log in.
3. Search the project library.
4. Submit a project proposal.
5. Log out and log in as admin.
6. Assign a supervisor to the student from the Registered Students table.
7. Log in as that supervisor and review the student's project. The supervisor approves or rejects the project.
8. Send a message, then log back in as the student to show the conversation.
9. Explain the MVC folders and the MySQL tables.

## 9. Important
This is a starter CAT implementation. Replace the folder name with your own registration number and test it on your computer. Do not use the demo passwords or this classroom configuration for a real public deployment.


## Project approval and deletion rules
- Students can delete their own proposals until a supervisor approves them.
- Students cannot delete approved projects.
- Only the assigned supervisor can approve or reject a project.
- The administrator can delete any project and assign supervisors to students, but does not approve proposals.
- Available options include Information Technology, E-commerce, Electrical Engineering, Electrical Automation, Civil Engineering, Water and Sanitation, Culinary Arts, and Room Division.


## Administrator user management
The administrator dashboard lists all registered students and supervisors. Admin can edit their profile details and optionally reset their passwords. Admin can also delete student accounts (including their projects and related messages) and supervisor accounts (their assigned students become unassigned). These routes are protected by the admin role.


## Student-level supervisor assignment

The administrator assigns a supervisor to each student from the Registered Students table. A supervisor may be assigned to many students. All project proposals submitted by a student appear under that student's assigned supervisor, who can approve or reject each proposal.

When an older database is opened with this version, the application automatically adds the nullable `supervisorEmail` column to the `students` table. Existing project-level supervisor assignments are copied to the student only when all of that student's projects had the same supervisor. If projects had different supervisors, the student is left unassigned so the administrator can choose the correct supervisor.

Approved projects are displayed in the public project library for all visitors and students, including newly registered students.
