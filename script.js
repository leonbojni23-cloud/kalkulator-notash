/* =========================================================
   script.js - Login + Admin Panel + Teacher App (Grades)
   Përshtatur për HTML-në me id:
   - loginForm, loginUsername, loginPassword
   - admin-panel, adminLogoutBtn, adminCreateUserForm, newFullName, newUsernameAuto, newUserPassword, newUserRole, usersTableBody
   - teacher-app, teacherGreeting, teacherLogoutBtn
   - className, btnAddClass, classList
   - classSelectStudent, studentName, btnAddStudent, studentList
   - classSelectGrade, studentSelectGrade, gradeValue, btnAddGrade, gradesBody
   - statsList
========================================================= */

const USERS_KEY = "users_db_v1";
const SESSION_KEY = "session_v1";
const GRADES_KEY = "grades_data_v1";

const $ = (id) => document.getElementById(id);

/* ---------------- Storage helpers ---------------- */
function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* ---------------- Defaults ---------------- */
function ensureDefaults() {
  const users = loadJSON(USERS_KEY, []);

  // Admin default
  if (!users.some(u => u.username === "admin")) {
    users.push({
      fullName: "Administrator Sistemi",
      username: "admin",
      password: "admin123",
      role: "admin"
    });
  }

  // Teacher default (për test)
  if (!users.some(u => u.username === "klevis.jata")) {
    users.push({
      fullName: "Klevis Jata",
      username: "klevis.jata",
      password: "1234",
      role: "teacher"
    });
  }

  saveJSON(USERS_KEY, users);
}

/* ---------------- Username generator ---------------- */
function normalizeForUsername(fullName) {
  return String(fullName || "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // hiq thekse
    .replace(/[^a-z\s]/g, "") // hiq simbole
    .trim()
    .replace(/\s+/g, ".");
}

function generateUniqueUsername(fullName, users) {
  const base = normalizeForUsername(fullName);
  if (!base) return "";

  let candidate = base;
  let i = 1;
  while (users.some(u => u.username === candidate)) {
    i++;
    candidate = base + i; // klevis.jata2...
  }
  return candidate;
}

/* ---------------- Session / Auth ---------------- */
function setSession(user) {
  saveJSON(SESSION_KEY, { username: user.username, role: user.role });
}
function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}
function getSession() {
  return loadJSON(SESSION_KEY, null);
}
function getUsers() {
  return loadJSON(USERS_KEY, []);
}
function findUser(username, password) {
  const u = String(username || "").trim().toLowerCase();
  const p = String(password || "").trim();
  return getUsers().find(x => x.username.toLowerCase() === u && x.password === p) || null;
}
function getUserByUsername(username) {
  const u = String(username || "").trim().toLowerCase();
  return getUsers().find(x => x.username.toLowerCase() === u) || null;
}

/* ---------------- Routing UI ---------------- */
function hideAll() {
  if ($("login")) $("login").style.display = "none";
  if ($("admin-panel")) $("admin-panel").style.display = "none";
  if ($("teacher-app")) $("teacher-app").style.display = "none";
}

function showLogin() {
  hideAll();
  $("login").style.display = "block";
}

function showAdmin() {
  hideAll();
  $("admin-panel").style.display = "block";
  renderUsersTable();
}

function showTeacher(user) {
  hideAll();
  $("teacher-app").style.display = "block";
  renderTeacherGreeting(user);
  renderTeacherAll(user);
}

/* ---------------- Admin: Users Table ---------------- */
function renderUsersTable() {
  const tbody = $("usersTableBody");
  if (!tbody) return;

  const users = getUsers();
  tbody.innerHTML = "";

  if (users.length === 0) {
    tbody.innerHTML = `<tr><td colspan="3">Nuk ka përdorues ende.</td></tr>`;
    return;
  }

  users.forEach(u => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${u.fullName}</td>
      <td>${u.username}</td>
      <td>${u.role === "admin" ? "admin" : "teacher"}</td>
    `;
    tbody.appendChild(tr);
  });
}

/* ---------------- Teacher: Grades DB ----------------
   GRADES_KEY structure:
   {
     "klevis.jata": {
       classes: [
         { name: "10A", students: [ { name:"...", grades:[8,9] } ] }
       ]
     }
   }
------------------------------------------------------ */
function loadGradesDB() {
  return loadJSON(GRADES_KEY, {});
}
function saveGradesDB(db) {
  saveJSON(GRADES_KEY, db);
}
function ensureTeacherData(username) {
  const db = loadGradesDB();
  if (!db[username]) db[username] = { classes: [] };
  saveGradesDB(db);
  return db[username];
}
function getTeacherData(user) {
  const db = loadGradesDB();
  const key = user.username;
  if (!db[key]) db[key] = { classes: [] };
  return { db, data: db[key] };
}
function saveTeacherData(user, db, data) {
  db[user.username] = data;
  saveGradesDB(db);
}

/* ---------------- Teacher: Greeting ---------------- */
function greetingByHour() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "Mirëmëngjes";
  if (h >= 12 && h < 18) return "Mirëdita";
  return "Mirëmbrëma";
}

function renderTeacherGreeting(user) {
  const p = $("teacherGreeting");
  if (!p) return;
  p.innerHTML = `${greetingByHour()}, <strong>${user.fullName}</strong>`;
}

/* ---------------- Teacher: Render UI ---------------- */
function renderTeacherAll(user) {
  const { data } = getTeacherData(user);
  renderClassList(user, data);
  renderClassSelects(user, data);
  renderStudentsList(user, data, $("classSelectStudent").value || "");
  renderGradeStudentSelect(user, data, $("classSelectGrade").value || "");
  renderGradesTable(user, data, $("classSelectGrade").value || "", $("studentSelectGrade").value || "");
  renderStats(user, data);
}

function renderClassList(user, data) {
  const ul = $("classList");
  if (!ul) return;

  ul.innerHTML = "";
  if (!data.classes.length) {
    ul.innerHTML = `<li>Nuk ka klasa ende.</li>`;
    return;
  }
  data.classes.forEach(c => {
    const li = document.createElement("li");
    li.textContent = `${c.name} (${c.students.length} nxënës)`;
    ul.appendChild(li);
  });
}

function renderClassSelects(user, data) {
  const selStudent = $("classSelectStudent");
  const selGrade = $("classSelectGrade");
  if (!selStudent || !selGrade) return;

  const options =
    [`<option value="">-- Zgjidh klasën --</option>`]
      .concat(data.classes.map(c => `<option value="${c.name}">${c.name}</option>`))
      .join("");

  const prev1 = selStudent.value;
  const prev2 = selGrade.value;

  selStudent.innerHTML = options;
  selGrade.innerHTML = options;

  // ruaj zgjedhjen nëse ekziston, përndryshe zgjedh të parën
  if (prev1 && data.classes.some(c => c.name === prev1)) selStudent.value = prev1;
  else if (data.classes.length) selStudent.value = data.classes[0].name;

  if (prev2 && data.classes.some(c => c.name === prev2)) selGrade.value = prev2;
  else if (data.classes.length) selGrade.value = data.classes[0].name;
}

function renderStudentsList(user, data, className) {
  const ul = $("studentList");
  if (!ul) return;

  ul.innerHTML = "";
  if (!className) {
    ul.innerHTML = `<li>Zgjidh një klasë.</li>`;
    return;
  }

  const cls = data.classes.find(c => c.name === className);
  if (!cls) {
    ul.innerHTML = `<li>Klasa nuk u gjet.</li>`;
    return;
  }

  if (!cls.students.length) {
    ul.innerHTML = `<li>Nuk ka nxënës ende në ${cls.name}.</li>`;
    return;
  }

  cls.students.forEach(s => {
    const li = document.createElement("li");
    li.textContent = `${s.name} (nota: ${s.grades.length})`;
    ul.appendChild(li);
  });
}

function renderGradeStudentSelect(user, data, className) {
  const sel = $("studentSelectGrade");
  if (!sel) return;

  sel.innerHTML = `<option value="">-- Zgjidh nxënësin --</option>`;
  if (!className) return;

  const cls = data.classes.find(c => c.name === className);
  if (!cls) return;

  cls.students.forEach(s => {
    const opt = document.createElement("option");
    opt.value = s.name;
    opt.textContent = s.name;
    sel.appendChild(opt);
  });

  if (cls.students.length && !sel.value) {
    sel.value = cls.students[0].name;
  }
}

function renderGradesTable(user, data, className, studentName) {
  const body = $("gradesBody");
  if (!body) return;

  body.innerHTML = "";
  if (!className || !studentName) {
    body.innerHTML = `<tr><td colspan="2">Zgjidh një nxënës për të parë notat.</td></tr>`;
    return;
  }

  const cls = data.classes.find(c => c.name === className);
  const st = cls?.students.find(s => s.name === studentName);

  if (!cls || !st) {
    body.innerHTML = `<tr><td colspan="2">Nxënësi ose klasa nuk u gjet.</td></tr>`;
    return;
  }

  if (!st.grades.length) {
    body.innerHTML = `<tr><td colspan="2">Nuk ka nota ende.</td></tr>`;
    return;
  }

  st.grades.forEach((g, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${i + 1}</td><td>${g}</td>`;
    body.appendChild(tr);
  });
}

function renderStats(user, data) {
  const ul = $("statsList");
  if (!ul) return;

  const allGrades = [];
  data.classes.forEach(c => c.students.forEach(s => allGrades.push(...s.grades)));

  if (!allGrades.length) {
    ul.innerHTML = `
      <li>Mesatarja: -</li>
      <li>Moda: -</li>
      <li>Numri i notave: 0</li>
    `;
    return;
  }

  const avg = allGrades.reduce((a, b) => a + b, 0) / allGrades.length;

  const freq = {};
  allGrades.forEach(g => { freq[g] = (freq[g] || 0) + 1; });

  let mode = allGrades[0];
  let best = 0;
  Object.keys(freq).forEach(k => {
    if (freq[k] > best) {
      best = freq[k];
      mode = Number(k);
    }
  });

  ul.innerHTML = `
    <li>Mesatarja: ${avg.toFixed(2)}</li>
    <li>Moda: ${mode}</li>
    <li>Numri i notave: ${allGrades.length}</li>
  `;
}

/* ---------------- Teacher: Actions ---------------- */
function addClass(user) {
  const name = String($("className").value || "").trim().toUpperCase();
  if (!name) return alert("Shkruaj emrin e klasës (p.sh. 10A).");

  const { db, data } = getTeacherData(user);
  if (data.classes.some(c => c.name === name)) return alert("Kjo klasë ekziston.");

  data.classes.push({ name, students: [] });
  saveTeacherData(user, db, data);

  $("className").value = "";
  renderTeacherAll(user);
}

function addStudent(user) {
  const className = $("classSelectStudent").value || "";
  const studentName = String($("studentName").value || "").trim();

  if (!className) return alert("Zgjidh klasën.");
  if (studentName.split(" ").filter(Boolean).length < 2) {
    return alert("Shkruaj emër dhe mbiemër të nxënësit.");
  }

  const { db, data } = getTeacherData(user);
  const cls = data.classes.find(c => c.name === className);
  if (!cls) return alert("Klasa nuk u gjet.");

  if (cls.students.some(s => s.name.toLowerCase() === studentName.toLowerCase())) {
    return alert("Ky nxënës ekziston në këtë klasë.");
  }

  cls.students.push({ name: studentName, grades: [] });
  saveTeacherData(user, db, data);

  $("studentName").value = "";
  renderTeacherAll(user);
}

function addGrade(user) {
  const className = $("classSelectGrade").value || "";
  const studentName = $("studentSelectGrade").value || "";
  const grade = Number($("gradeValue").value);

  if (!className) return alert("Zgjidh klasën.");
  if (!studentName) return alert("Zgjidh nxënësin.");
  if (!Number.isFinite(grade) || grade < 4 || grade > 10) {
    return alert("Nota duhet të jetë nga 4 deri në 10.");
  }

  const { db, data } = getTeacherData(user);
  const cls = data.classes.find(c => c.name === className);
  const st = cls?.students.find(s => s.name === studentName);

  if (!cls || !st) return alert("Nxënësi ose klasa nuk u gjet.");

  st.grades.push(grade);
  saveTeacherData(user, db, data);

  $("gradeValue").value = "";
  renderTeacherAll(user);
}

/* ---------------- Event Wiring ---------------- */
document.addEventListener("DOMContentLoaded", () => {
  ensureDefaults();

  // Login
  $("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();

    const username = $("loginUsername").value;
    const password = $("loginPassword").value;

    const user = findUser(username, password);
    if (!user) return alert("Username ose password gabim.");

    setSession(user);

    if (user.role === "admin") showAdmin();
    else showTeacher(user);

    $("loginUsername").value = "";
    $("loginPassword").value = "";
  });

  // Admin logout
  $("adminLogoutBtn").addEventListener("click", () => {
    clearSession();
    showLogin();
  });

  // Teacher logout
  $("teacherLogoutBtn").addEventListener("click", () => {
    clearSession();
    showLogin();
  });

  // Admin: auto username preview
  $("newFullName").addEventListener("input", () => {
    const users = getUsers();
    $("newUsernameAuto").value = generateUniqueUsername($("newFullName").value, users);
  });

  // Admin: create user
  $("adminCreateUserForm").addEventListener("submit", (e) => {
    e.preventDefault();

    const fullName = String($("newFullName").value || "").trim();
    const password = String($("newUserPassword").value || "").trim();
    const role = $("newUserRole").value;

    if (fullName.split(" ").filter(Boolean).length < 2) {
      return alert("Shkruaj emër dhe mbiemër. Shembull: Klevis Jata");
    }
    if (password.length < 4) {
      return alert("Password minimumi 4 karaktere.");
    }

    const users = getUsers();
    const username = generateUniqueUsername(fullName, users);
    if (!username) return alert("Nuk mund të gjeneroj username nga ky emër.");

    users.push({ fullName, username, password, role });
    saveJSON(USERS_KEY, users);

    // Clear form
    $("newFullName").value = "";
    $("newUsernameAuto").value = "";
    $("newUserPassword").value = "";
    $("newUserRole").value = "teacher";

    renderUsersTable();
    alert("Përdoruesi u krijua ✅\nUsername: " + username);
  });

  // Teacher: add class/student/grade
  $("btnAddClass").addEventListener("click", () => {
    const sess = getSession();
    const user = sess ? getUserByUsername(sess.username) : null;
    if (!user || user.role !== "teacher") return alert("Duhet të jesh i futur si mësues.");
    addClass(user);
  });

  $("btnAddStudent").addEventListener("click", () => {
    const sess = getSession();
    const user = sess ? getUserByUsername(sess.username) : null;
    if (!user || user.role !== "teacher") return alert("Duhet të jesh i futur si mësues.");
    addStudent(user);
  });

  $("btnAddGrade").addEventListener("click", () => {
    const sess = getSession();
    const user = sess ? getUserByUsername(sess.username) : null;
    if (!user || user.role !== "teacher") return alert("Duhet të jesh i futur si mësues.");
    addGrade(user);
  });

  // Teacher: refresh lists when selects change
  $("classSelectStudent").addEventListener("change", () => {
    const sess = getSession();
    const user = sess ? getUserByUsername(sess.username) : null;
    if (!user || user.role !== "teacher") return;

    const data = ensureTeacherData(user.username);
    renderStudentsList(user, data, $("classSelectStudent").value || "");
    renderStats(user, data);
  });

  $("classSelectGrade").addEventListener("change", () => {
    const sess = getSession();
    const user = sess ? getUserByUsername(sess.username) : null;
    if (!user || user.role !== "teacher") return;

    const data = ensureTeacherData(user.username);
    renderGradeStudentSelect(user, data, $("classSelectGrade").value || "");
    renderGradesTable(user, data, $("classSelectGrade").value || "", $("studentSelectGrade").value || "");
    renderStats(user, data);
  });

  $("studentSelectGrade").addEventListener("change", () => {
    const sess = getSession();
    const user = sess ? getUserByUsername(sess.username) : null;
    if (!user || user.role !== "teacher") return;

    const data = ensureTeacherData(user.username);
    renderGradesTable(user, data, $("classSelectGrade").value || "", $("studentSelectGrade").value || "");
    renderStats(user, data);
  });

  // Auto-route on refresh
  const sess = getSession();
  if (!sess) {
    showLogin();
  } else if (sess.role === "admin") {
    showAdmin();
  } else {
    const user = getUserByUsername(sess.username);
    if (user && user.role === "teacher") showTeacher(user);
    else {
      clearSession();
      showLogin();
    }
  }
});
