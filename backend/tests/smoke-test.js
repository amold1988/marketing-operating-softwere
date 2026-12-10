/**
 * MOS smoke + business-rule tests.  Run:  npm test      (no database / npm packages needed)
 *
 * 1. Loads app.js and EVERY route file with stubbed packages, and fails if any route
 *    is registered with a missing/undefined handler (the classic "Route.get() requires a callback").
 * 2. Runs the real Task / Creative / Permission controllers against in-memory fake models
 *    to verify the business rules (assignee-only access, verification, scoring, mass-assignment).
 */
const Module = require('module');
const path   = require('path');
const crypto = require('crypto');
const SRC    = path.join(__dirname, '..', 'src');

// ───────────────────────── package stubs ─────────────────────────
const universal = (() => {
  const f = function () { return p; };
  const p = new Proxy(f, {
    get: (t, k) => (k === 'then' || k === Symbol.toPrimitive || k === 'toJSON') ? undefined : p,
    apply: () => p, construct: () => p, set: () => true,
  });
  return p;
})();

const mounts = [];
const makeRouter = () => {
  const routes = [];
  const check = (where, handlers) => handlers.flat(Infinity).forEach((h, i) => {
    if (typeof h !== 'function') throw new Error(`${where}: handler #${i + 1} is ${typeof h} (undefined controller function?)`);
  });
  const r = function () {};
  r.__routes = routes;
  ['get', 'post', 'put', 'delete', 'patch'].forEach(m => {
    r[m] = (p, ...h) => { check(`${m.toUpperCase()} ${p}`, h); routes.push(`${m.toUpperCase()} ${p}`); return r; };
  });
  r.use = (...a) => { check('router.use', a.filter(x => typeof x !== 'string')); return r; };
  r.route = (p) => {
    const o = {};
    ['get', 'post', 'put', 'delete', 'patch'].forEach(m => {
      o[m] = (...h) => { check(`${m.toUpperCase()} ${p}`, h); routes.push(`${m.toUpperCase()} ${p}`); return o; };
    });
    return o;
  };
  return r;
};
const express = () => {
  const app = {};
  app.use = (...a) => { const fns = a.filter(x => typeof x !== 'string'); if (fns.some(f => typeof f !== 'function')) throw new Error('app.use() got a non-function for ' + a[0]); if (typeof a[0] === 'string') mounts.push(a[0]); return app; };
  ['get', 'set', 'post', 'listen'].forEach(m => { app[m] = () => app; });
  return app;
};
express.Router = makeRouter;
express.json = express.urlencoded = express.static = () => (() => {});

const mongooseStub = new Proxy(function () {}, {
  get: (t, k) => {
    if (k === 'then') return undefined;
    if (k === 'isValidObjectId') return id => /^[a-f0-9]{24}$/i.test(String(id));
    if (k === 'Schema') {
      function Schema() { this.methods = {}; this.statics = {}; }
      ['index', 'pre', 'post', 'virtual', 'plugin'].forEach(m => { Schema.prototype[m] = function () { return this; }; });
      Schema.Types = { ObjectId: 'ObjectId', Mixed: 'Mixed' };
      return Schema;
    }
    if (k === 'model') return () => {
      // generic fake model: create/insertMany return real objects/arrays with _id, like Mongoose does
      const id = () => crypto.randomBytes(12).toString('hex');
      const q = () => { const o = { populate: () => o, select: () => o, sort: () => o, skip: () => o, limit: () => o, lean: () => o, then: (a, b) => Promise.resolve([]).then(a, b) }; return o; };
      return { create: async (d) => Array.isArray(d) ? d.map(x => ({ _id: id(), ...x })) : ({ _id: id(), ...d }),
               insertMany: async (a) => a.map(x => ({ _id: id(), ...x })), deleteMany: async () => ({}),
               find: q, findOne: q, findById: q, countDocuments: async () => 0, aggregate: async () => [], updateOne: async () => ({}) };
    };
    return universal;
  },
});

// ───────────────────────── in-memory fakes ─────────────────────────
const OVERRIDE = {};
const oid = () => crypto.randomBytes(12).toString('hex');
const db = { tasks: [], creatives: [], users: [], notifs: [] };
const state = { lastTaskFind: null };

const query = (val) => { const q = { populate: () => q, select: () => q, sort: () => q, skip: () => q, limit: () => q, lean: () => q,
  then: (res, rej) => Promise.resolve(val).then(res, rej) }; return q; };

class FakeDoc {
  constructor(o) { Object.assign(this, o); if (!this._id) this._id = oid(); if (!this.comments) this.comments = []; if (!this.history) this.history = []; }
  async save() { return this; }
  async deleteOne() { this.__deleted = true; }
}
class FakeTask extends FakeDoc {
  constructor(o) { super(o); this.status = this.status || 'pending'; this.resubmitCount = this.resubmitCount || 0; this.scoreAwarded = this.scoreAwarded || 0;
    this.maxScore = this.maxScore || 10; if (this.verificationRequired === undefined) this.verificationRequired = true; }
}
FakeTask.findById = (id) => query(db.tasks.find(t => String(t._id) === String(id)) || null);
FakeTask.create   = async (d) => { const t = new FakeTask(d); db.tasks.push(t); return t; };
FakeTask.find     = (f) => { state.lastTaskFind = f; return query(db.tasks); };
FakeTask.countDocuments = async () => db.tasks.length;
FakeTask.aggregate = async () => [];

class FakeCreative extends FakeDoc {
  constructor(o) { super(o); this.status = this.status || 'requested'; this.revisionCount = this.revisionCount || 0; }
}
FakeCreative.findById = (id) => query(db.creatives.find(t => String(t._id) === String(id)) || null);
FakeCreative.create   = async (d) => { const t = new FakeCreative(d); db.creatives.push(t); return t; };
FakeCreative.find = () => query(db.creatives);
FakeCreative.countDocuments = async () => db.creatives.length;
FakeCreative.aggregate = async () => [];

for (const F of [FakeTask, FakeCreative]) { F.deleteMany = async () => ({}); F.insertMany = async (a) => a; }
const FakeUser = {
  findOne: (f) => query(db.users.find(u => String(u._id) === String(f._id) && (f.isActive === undefined || u.isActive === f.isActive) && (!f.role || u.role === f.role)) || null),
  find: (f) => query(db.users.filter(u => !f || !f.role || u.role === f.role)),
};
const FakeNotif = {
  create: async (n) => { db.notifs.push(n); return n; },
  createBulk: async (r, d) => { r.forEach(x => db.notifs.push({ ...d, recipient: x })); },
};
const set = (rel, exp) => { OVERRIDE[path.join(SRC, rel)] = exp; };
set('utils/logger', { info() {}, warn() {}, debug() {}, error: (...a) => console.log('   logger.error:', ...a.map(x => (x && x.stack) ? x.stack.split('\n').slice(0, 4).join('\n      ') : x)) });
set('models/Task', FakeTask);
set('models/CreativeRequest', FakeCreative);
set('models/RolePermission', { find: () => ({ lean: async () => [] }), deleteMany: async () => ({}), insertMany: async (a) => a });
set('config/database', { connectDB: async () => {}, getDBStatus: () => ({ status: 'connected' }) });
// User fake is only injected for the logic tests (see below)

// ───────────────────────── module loader hook ─────────────────────────
const realLoad = Module._load;
let injectFakes = false;
Module._load = function (request, parent, isMain) {
  if (request.startsWith('node:') || Module.builtinModules.includes(request)) return realLoad.apply(this, arguments);
  if (!request.startsWith('.') && !request.startsWith('/')) {
    if (request === 'express')  return express;
    if (request === 'mongoose') return mongooseStub;
    return universal;
  }
  const abs = Module._resolveFilename(request, parent).replace(/\.js$/, '');
  if (injectFakes) {
    if (abs === path.join(SRC, 'models/User')) return FakeUser;
    if (abs === path.join(SRC, 'services/notifications/notificationService')) return FakeNotif;
  }
  if (OVERRIDE[abs]) return OVERRIDE[abs];
  return realLoad.apply(this, arguments);
};

// ───────────────────────── tiny test runner ─────────────────────────
let passed = 0, failed = 0;
const ok = (cond, name, extra = '') => { if (cond) { passed++; console.log('  ✓', name); } else { failed++; console.log('  ✗ FAIL:', name, extra); } };
const section = (t) => console.log('\n' + t);

const call = (handler, { user, params = {}, body = {}, query: q = {} }) => new Promise((resolve) => {
  const out = {};
  const res = { status(c) { out.status = c; return this; }, json(b) { out.body = b; resolve(out); return this; } };
  const next = (e) => { if (e) out.error = e; else out.nexted = true; resolve(out); };
  setTimeout(() => { out.timeout = true; resolve(out); }, 2000);
  handler({ user, params, body, query: q }, res, next);
});

(async () => {
  // ═════════ PART 1 — every route file must load, and every handler must exist ═════════
  section('PART 1 — Route loading (undefined handlers / bad requires)');
  const fs = require('fs');
  const routeFiles = fs.readdirSync(path.join(SRC, 'routes')).filter(f => f.endsWith('.js'));
  for (const f of routeFiles) {
    try { const r = require(path.join(SRC, 'routes', f)); ok(typeof r === 'function', `routes/${f} (${(r.__routes || []).length} endpoints)`); }
    catch (e) { ok(false, `routes/${f}`, e.message); }
  }
  try { require(path.join(SRC, 'app.js')); ok(true, 'app.js loads'); } catch (e) { ok(false, 'app.js loads', e.message); }
  ['/api/gbp', '/api/creatives', '/api/tasks', '/api/team', '/api/roles', '/api/auth', '/api/leads', '/api/integrations']
    .forEach(m => ok(mounts.includes(m), `app mounts ${m}`));
  // Run the seed script end-to-end against stub models: catches ReferenceErrors / bad helpers in the seed logic.
  {
    const realExit = process.exit; let seedExit = null;
    process.exit = (c) => { seedExit = c; };
    try { require(path.join(SRC, 'seed', 'index.js')); } catch (e) { console.log('   seed threw:', e.message); seedExit = 1; }
    for (let i = 0; i < 60 && seedExit === null; i++) await new Promise(r => setTimeout(r, 50));
    process.exit = realExit;
    ok(seedExit === 0, 'seed script runs end-to-end without errors', `(exit code ${seedExit})`);
  }

  // ═════════ PART 2 — business rules ═════════
  injectFakes = true;
  for (const k of Object.keys(require.cache)) if (k.startsWith(SRC)) delete require.cache[k];
  const perm  = require(path.join(SRC, 'middleware/permission'));
  const tasks = require(path.join(SRC, 'controllers/taskController'));
  const creat = require(path.join(SRC, 'controllers/creativeController'));

  const mk = (role, name) => { const u = { _id: oid(), name, role, isActive: true }; db.users.push(u); return u; };
  const manager = mk('admin', 'Manager'), boss = mk('super_admin', 'Boss');
  const priya = mk('marketing_executive', 'Priya'), rohit = mk('marketing_executive', 'Rohit');
  const meera = mk('designer', 'Meera'), viewer = mk('management', 'Viewer');

  section('PART 2a — Permission matrix');
  ok(await perm.can('super_admin', 'tasks_verify'),            'super_admin can verify');
  ok(await perm.can('admin', 'tasks_verify'),                  'admin can verify tasks');
  ok(!(await perm.can('marketing_executive', 'tasks_verify')), 'executive can NOT verify tasks');
  ok(!(await perm.can('marketing_executive', 'tasks_create')), 'executive can NOT create/assign tasks');
  ok(!(await perm.can('designer', 'tasks_create')),            'designer can NOT create tasks');
  ok(await perm.can('designer', 'creatives_design'),           'designer can design creatives');
  ok(!(await perm.can('designer', 'creatives_approve')),       'designer can NOT approve creatives');
  ok(!(await perm.can('management', 'tasks_view')),            'management can NOT see tasks');
  const mw = perm.requirePermission('tasks_create');
  const r1 = await call(mw, { user: priya });
  ok(r1.error && r1.error.statusCode === 403, 'requirePermission blocks executive with 403');
  const r2 = await call(mw, { user: manager });
  ok(!r2.error && r2.nexted, 'requirePermission lets manager through (next() called)');

  section('PART 2b — Task creation (mass-assignment protection)');
  let r = await call(tasks.createTask, { user: manager, body: {
    title: 'Hack attempt', assignedTo: priya._id, dueDate: '2030-01-01', maxScore: 500,
    status: 'verified', scoreAwarded: 100, verifiedBy: manager._id, assignedBy: rohit._id } });
  const created = db.tasks[0];
  ok(r.status === 201 && created, 'task created');
  ok(created.status === 'pending',        'client-sent status="verified" is ignored → pending');
  ok(created.scoreAwarded === 0,          'client-sent scoreAwarded=100 is ignored → 0');
  ok(!created.verifiedBy,                 'client-sent verifiedBy is ignored');
  ok(String(created.assignedBy) === String(manager._id), 'assignedBy is always the logged-in user');
  ok(created.maxScore === 100,            'maxScore 500 is clamped to 100');
  ok(db.notifs.some(n => String(n.recipient) === String(priya._id) && n.type === 'task_assigned'), 'assignee gets a notification');
  r = await call(tasks.createTask, { user: manager, body: { title: 'x', assignedTo: oid(), dueDate: '2030-01-01' } });
  ok(r.error && r.error.statusCode === 400, 'unknown assignee rejected (400)');
  r = await call(tasks.createTask, { user: manager, body: { assignedTo: priya._id, dueDate: '2030-01-01' } });
  ok(r.error && r.error.statusCode === 400, 'missing title rejected (400)');

  section('PART 2c — "Only the assigned person can access / act"');
  const task = created; task.maxScore = 10;
  r = await call(tasks.getTask, { user: rohit, params: { id: task._id } });
  ok(r.error && r.error.statusCode === 403, "Rohit can NOT open Priya's task");
  r = await call(tasks.getTask, { user: priya, params: { id: task._id } });
  ok(r.status === 200, 'Priya can open her own task');
  r = await call(tasks.getTask, { user: manager, params: { id: task._id } });
  ok(r.status === 200, 'manager can open any task');
  r = await call(tasks.addComment, { user: rohit, params: { id: task._id }, body: { text: 'hi' } });
  ok(r.error && r.error.statusCode === 403, "Rohit can NOT comment on Priya's task");
  r = await call(tasks.startTask, { user: rohit, params: { id: task._id } });
  ok(r.error && r.error.statusCode === 403, "Rohit can NOT start Priya's task");
  await call(tasks.getTasks, { user: priya, query: { assignedTo: rohit._id } });
  ok(String(state.lastTaskFind.assignedTo) === String(priya._id), "list is forced to Priya's own tasks even if she asks for Rohit's");
  await call(tasks.getTasks, { user: manager, query: {} });
  ok(!state.lastTaskFind.assignedTo, 'manager list is not restricted');

  section('PART 2d — Submit → Verify flow (the verification rule)');
  r = await call(tasks.submitTask, { user: priya, params: { id: task._id }, body: { completionNote: 'done' } });
  ok(r.error && r.error.statusCode === 400, 'cannot submit a task that was never started');
  await call(tasks.startTask, { user: priya, params: { id: task._id } });
  ok(task.status === 'in_progress', 'Priya starts → in_progress');
  r = await call(tasks.submitTask, { user: priya, params: { id: task._id }, body: { completionNote: '   ' } });
  ok(r.error && r.error.statusCode === 400, 'blank completion note rejected');
  db.notifs.length = 0;
  r = await call(tasks.submitTask, { user: priya, params: { id: task._id }, body: { completionNote: 'All 4 outlines done' } });
  ok(task.status === 'pending_verification', 'submit → pending_verification (NOT closed)');
  ok(task.scoreAwarded === 0, 'no points before verification');
  ok(db.notifs.some(n => String(n.recipient) === String(manager._id) && n.type === 'task_submitted'), 'manager is notified to verify');

  r = await call(tasks.verifyTask, { user: boss, params: { id: task._id }, body: { approved: true, verificationNote: '' } });
  ok(r.error && r.error.statusCode === 400 && task.status === 'pending_verification', 'verification WITHOUT a message is rejected');
  // self-verification: pretend Priya somehow holds verify permission
  r = await call(tasks.verifyTask, { user: priya, params: { id: task._id }, body: { approved: true, verificationNote: 'self' } });
  ok(r.error && r.error.statusCode === 403 && task.status === 'pending_verification', 'a user can NEVER verify their own task');

  db.notifs.length = 0;
  r = await call(tasks.verifyTask, { user: manager, params: { id: task._id }, body: { approved: false, verificationNote: 'Missing keywords' } });
  ok(task.status === 'rejected' && task.resubmitCount === 1 && task.scoreAwarded === 0, 'reject → rejected, resubmitCount=1, 0 pts');
  ok(db.notifs.some(n => n.type === 'task_rejected' && String(n.recipient) === String(priya._id)), 'assignee is told why it was rejected');

  r = await call(tasks.resubmitTask, { user: rohit, params: { id: task._id }, body: { completionNote: 'x' } });
  ok(r.error && r.error.statusCode === 403, 'only the assignee can resubmit');
  r = await call(tasks.resubmitTask, { user: priya, params: { id: task._id }, body: { completionNote: 'Added keywords' } });
  ok(task.status === 'pending_verification', 'resubmit → pending_verification again');

  r = await call(tasks.verifyTask, { user: manager, params: { id: task._id }, body: { approved: true, verificationNote: 'Good now', score: 7 } });
  ok(task.status === 'verified' && task.scoreAwarded === 7, 'approve with score 7 → verified, 7 pts');
  ok(String(task.verifiedBy) === String(manager._id) && task.verifiedAt, 'verifier + time recorded');
  r = await call(tasks.verifyTask, { user: manager, params: { id: task._id }, body: { approved: true, verificationNote: 'again', score: 10 } });
  ok(r.error && r.error.statusCode === 400 && task.scoreAwarded === 7, 'an already-verified task cannot be re-scored');

  section('PART 2e — Scoring edge cases');
  const mkPending = async () => { const t = new FakeTask({ title: 'T', assignedTo: rohit._id, assignedBy: manager._id, dueDate: new Date(), status: 'pending_verification', maxScore: 10 }); db.tasks.push(t); return t; };
  let t = await mkPending();
  await call(tasks.verifyTask, { user: manager, params: { id: t._id }, body: { approved: true, verificationNote: 'poor', score: 0 } });
  ok(t.status === 'verified' && t.scoreAwarded === 0, 'score 0 is honoured (0 pts, NOT full marks)');
  t = await mkPending();
  await call(tasks.verifyTask, { user: manager, params: { id: t._id }, body: { approved: true, verificationNote: 'wow', score: 999 } });
  ok(t.scoreAwarded === 10, 'score 999 is clamped to maxScore (10)');
  t = await mkPending();
  await call(tasks.verifyTask, { user: manager, params: { id: t._id }, body: { approved: true, verificationNote: 'ok', score: -5 } });
  ok(t.scoreAwarded === 0, 'negative score is clamped to 0');
  t = await mkPending();
  await call(tasks.verifyTask, { user: manager, params: { id: t._id }, body: { approved: true, verificationNote: 'ok' } });
  ok(t.scoreAwarded === 10, 'no score given → defaults to full marks');

  section('PART 2f — Editing cannot be abused to bypass verification');
  t = new FakeTask({ title: 'Edit me', assignedTo: priya._id, assignedBy: manager._id, dueDate: new Date(), status: 'pending' }); db.tasks.push(t);
  await call(tasks.updateTask, { user: manager, params: { id: t._id }, body: { title: 'Renamed', status: 'verified', scoreAwarded: 100 } });
  ok(t.title === 'Renamed', 'allowed fields are updated');
  ok(t.status === 'pending' && t.scoreAwarded === 0, 'status / score cannot be changed through update');
  t.status = 'verified';
  r = await call(tasks.updateTask, { user: manager, params: { id: t._id }, body: { title: 'Nope' } });
  ok(r.error && r.error.statusCode === 400, 'a verified task cannot be edited');
  r = await call(tasks.getTask, { user: manager, params: { id: 'not-an-id' } });
  ok(r.error && r.error.statusCode === 400, 'malformed id → clean 400 (not a crash)');

  section('PART 2g — Creative requests workflow');
  r = await call(creat.create, { user: priya, body: { title: 'Banner', platform: 'meta_ads', type: 'banner', deadline: '2030-01-01', status: 'approved', approvedBy: priya._id } });
  const cr = db.creatives[0];
  ok(r.status === 201 && cr.status === 'requested' && !cr.approvedBy, 'create ignores client-sent status/approvedBy');
  r = await call(creat.create, { user: priya, body: { platform: 'meta_ads', type: 'banner', deadline: '2030-01-01' } });
  ok(r.error && r.error.statusCode === 400, 'missing title rejected');
  r = await call(creat.assign, { user: manager, params: { id: cr._id }, body: { designerId: priya._id } });
  ok(r.error && r.error.statusCode === 400, 'can only assign to a designer (not an executive)');
  r = await call(creat.assign, { user: manager, params: { id: cr._id }, body: { designerId: meera._id, note: 'urgent' } });
  ok(cr.status === 'assigned' && String(cr.assignedDesigner) === String(meera._id), 'assigned to designer');
  ok(db.notifs.some(n => String(n.recipient) === String(meera._id) && n.type === 'creative_approval'), 'designer is notified');
  r = await call(creat.getOne, { user: meera, params: { id: cr._id } });
  ok(r.status === 200, 'assigned designer can open it');
  const other = mk('designer', 'Other Designer');
  r = await call(creat.getOne, { user: other, params: { id: cr._id } });
  ok(r.error && r.error.statusCode === 403, "another designer can NOT open Meera's request");
  r = await call(creat.submitDraft, { user: other, params: { id: cr._id }, body: { note: 'mine' } });
  ok(r.error && r.error.statusCode === 403, "another designer can NOT submit Meera's request");
  r = await call(creat.approve, { user: manager, params: { id: cr._id }, body: {} });
  ok(r.error && r.error.statusCode === 400, 'cannot approve before a draft is submitted');
  await call(creat.start, { user: meera, params: { id: cr._id } });
  ok(cr.status === 'in_progress', 'designer starts work → in_progress');
  r = await call(creat.submitDraft, { user: meera, params: { id: cr._id }, body: { note: '' } });
  ok(r.error && r.error.statusCode === 400, 'draft needs a note');
  await call(creat.submitDraft, { user: meera, params: { id: cr._id }, body: { note: 'Figma link' } });
  ok(cr.status === 'draft_submitted', 'draft submitted');
  r = await call(creat.requestChanges, { user: manager, params: { id: cr._id }, body: { note: '' } });
  ok(r.error && r.error.statusCode === 400, 'change request needs a description');
  await call(creat.requestChanges, { user: manager, params: { id: cr._id }, body: { note: 'Bigger logo' } });
  ok(cr.status === 'changes_requested' && cr.revisionCount === 1, 'changes requested → revisionCount 1');
  await call(creat.submitDraft, { user: meera, params: { id: cr._id }, body: { note: 'v2' } });
  await call(creat.approve, { user: manager, params: { id: cr._id }, body: { note: 'Perfect' } });
  ok(cr.status === 'approved' && String(cr.approvedBy) === String(manager._id), 'approved by manager');
  ok(cr.history.length >= 6, `full audit trail recorded (${cr.history.length} entries)`);
  r = await call(creat.update, { user: manager, params: { id: cr._id }, body: { title: 'x' } });
  ok(r.error && r.error.statusCode === 400, 'approved request is locked from edits');

  section('PART 2h — Two-step login: the OTP must NEVER leak outside development');
  const authPath = path.join(SRC, 'controllers/authController');
  const loadAuth = () => { delete require.cache[require.resolve(authPath)]; return require(authPath); };
  const mkLoginUser = () => ({ _id: oid(), name: 'Sec User', email: 'sec@mos.com', twoFAEnabled: true, isActive: true,
    isLocked: () => false, comparePassword: async (p) => p === 'Correct@123', resetLoginAttempts: async () => {}, incrementLoginAttempts: async () => {},
    generateOTP() { this.otp = '123456'; return '123456'; }, async save() { return this; }, toJSON() { return { _id: this._id }; } });
  const origFindOne = FakeUser.findOne;
  const prevEnv = process.env.NODE_ENV; delete process.env.SMTP_USER; delete process.env.SMTP_PASS;

  let lu = mkLoginUser(); FakeUser.findOne = () => query(lu);
  process.env.NODE_ENV = 'production';
  let auth = loadAuth();
  r = await call(auth.login, { body: { email: 'sec@mos.com', password: 'Correct@123' } });
  ok(r.error && r.error.statusCode === 503, 'production + no SMTP → login refused (503) instead of leaking the OTP');
  ok(!r.body && !JSON.stringify(r).includes('123456'), 'the OTP appears nowhere in the production response');
  ok(lu.otp === undefined, 'the unsent OTP is discarded');

  process.env.NODE_ENV = 'development'; lu = mkLoginUser(); FakeUser.findOne = () => query(lu); auth = loadAuth();
  r = await call(auth.login, { body: { email: 'sec@mos.com', password: 'Correct@123' } });
  ok(r.body && r.body.data.requiresTwoFA === true && r.body.data.devOtp === '123456', 'development: OTP is shown on screen for easy testing');

  r = await call(auth.login, { body: { email: 'sec@mos.com', password: 'wrong' } });
  ok(r.error && r.error.statusCode === 401, 'wrong password → 401');

  // production WITH working e-mail: OTP goes by mail only
  OVERRIDE[path.join(SRC, 'services/email/emailService')] = { sendOTP: async () => ({ messageId: 'abc' }) };
  process.env.NODE_ENV = 'production'; lu = mkLoginUser(); FakeUser.findOne = () => query(lu); auth = loadAuth();
  r = await call(auth.login, { body: { email: 'sec@mos.com', password: 'Correct@123' } });
  ok(r.body && r.body.data.requiresTwoFA === true && !('devOtp' in r.body.data), 'production + SMTP working → 2FA step starts, no OTP in response');
  ok(r.body && /\*\*\*/.test(r.body.data.email), 'e-mail address is masked in the response');

  FakeUser.findOne = origFindOne; process.env.NODE_ENV = prevEnv;

  console.log(`\n════════════════════════════════\n  ${passed} passed, ${failed} failed\n════════════════════════════════`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR:', e); process.exit(2); });
