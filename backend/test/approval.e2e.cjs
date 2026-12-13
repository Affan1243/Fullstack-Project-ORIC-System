const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const bcrypt = require('bcrypt');
const { DataSource } = require('typeorm');
const { databaseOptions } = require('../dist/database/database-options');
const { Task } = require('../dist/projects/entities/task.entity');
const { Role, User } = require('../dist/users/entities/user.entity');

test('supervisor endorsement unlocks review and approval creates a supervised planning project', { timeout: 45000 }, async () => {
  assert.ok(process.env.TEST_DATABASE_URL, 'Set TEST_DATABASE_URL to a PostgreSQL test database');
  const url = new URL(process.env.TEST_DATABASE_URL);
  const schema = `researchhub_e2e_${randomUUID().replaceAll('-', '')}`;
  const database = await new DataSource(databaseOptions(url.href)).initialize();
  let app;
  let created = false;
  try {
    await database.query(`CREATE SCHEMA "${schema}"`);
    created = true;
    url.searchParams.set('options', `-c search_path=${schema}`);
    Object.assign(process.env, {
      DATABASE_URL: url.href, NODE_ENV: 'test', PORT: '3000', FRONTEND_ORIGIN: 'http://localhost:5173',
      JWT_ACCESS_SECRET: randomUUID(), JWT_REFRESH_SECRET: randomUUID(), AI_API_KEY: '',
    });
    const { createApp } = require('../dist/main');
    app = await createApp({ logger: false, abortOnError: false });
    const db = app.get(DataSource);
    await db.runMigrations();
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl() + '/api';
    const password = 'SamplingStudy26!';
    const passwordHash = await bcrypt.hash(password, 4);
    const accounts = {};
    for (const [role, firstName] of [[Role.ADMIN, 'Amina'], [Role.RESEARCHER, 'Mira'],
      [Role.REVIEWER, 'Dylan'], [Role.SUPERVISOR, 'Elena']]) {
      const email = `${firstName.toLowerCase()}@example.edu`;
      const account = await db.manager.save(User, { email, passwordHash, firstName, lastName: 'Shah', role });
      const { data } = await call('/auth/login', { email, password }, null, 200);
      accounts[role] = { id: account.id, token: data.accessToken };
    }
    const author = accounts[Role.RESEARCHER];
    const admin = accounts[Role.ADMIN];
    const reviewer = accounts[Role.REVIEWER];
    const supervisor = accounts[Role.SUPERVISOR];
    const { data: supervisors } = await call('/users/lookup?role=SUPERVISOR', null, author, 200);
    assert.deepEqual(supervisors.map(({ id }) => id), [supervisor.id]);
    const { data: proposal } = await call('/proposals', {
      title: 'Coastal flood monitoring', abstract: 'Track exposure to coastal flooding.',
      objectives: 'Measure household exposure.', methodology: 'Field surveys and tide records.',
      keywords: ['flooding'], requestedBudget: 25000, durationMonths: 6, department: 'Environmental Science',
    }, author, 201);
    const path = `/proposals/${proposal.id}`;
    await call(`${path}/submit`, {}, author, 409);
    await call(path, { supervisorId: reviewer.id }, author, 409, 'PATCH');
    await call(path, { supervisorId: supervisor.id }, author, 200, 'PATCH');
    await call(`${path}/submit`, {}, author, 200);
    const dueDate = new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);
    const reviewers = { reviewerIds: [reviewer.id], dueDate };
    await call(`${path}/assign-reviewers`, reviewers, admin, 409);
    await assertNotification(supervisor, 'PROPOSAL_SUBMITTED', path);
    const { data: supervised } = await call('/supervision/proposals?status=SUBMITTED', null, supervisor, 200);
    assert.deepEqual(supervised.map(({ id }) => id), [proposal.id]);
    await call('/supervision/proposals', null, author, 403);
    await call(path, null, supervisor, 200);
    await call(`${path}/return`, { note: '  ' }, supervisor, 400);
    const { data: returned } = await call(`${path}/return`, { note: 'Clarify the sampling cadence.' }, supervisor, 200);
    assert.equal(returned.status, 'REVISION_REQUESTED');
    assert.equal(returned.endorsementNote, 'Clarify the sampling cadence.');
    await assertNotification(author, 'PROPOSAL_RETURNED', path);
    await call(`${path}/submit`, {}, author, 409);
    await call(path, { methodology: 'Collect weekly surveys and tide records.' }, author, 200, 'PATCH');
    const { data: resubmitted } = await call(`${path}/submit`, {}, author, 200);
    assert.equal(resubmitted.endorsedAt, null);
    assert.equal(resubmitted.endorsementNote, null);
    await call(`${path}/assign-reviewers`, reviewers, admin, 409);
    await call(`${path}/endorse`, {}, admin, 403);
    const { data: endorsed } = await call(`${path}/endorse`, { note: 'Sampling cadence confirmed.' }, supervisor, 200);
    assert.ok(endorsed.endorsedAt);
    await assertNotification(author, 'PROPOSAL_ENDORSED', path);
    await assertNotification(admin, 'PROPOSAL_ENDORSED', path);
    await call(`${path}/assign-reviewers`, reviewers, admin, 200);
    const decision = { status: 'APPROVED', decisionNote: 'The study plan is ready.' };
    await call(`${path}/decision`, decision, admin, 409);
    const { data: [assignment] } = await call('/proposals/review-queue', null, reviewer, 200);
    await call(`${path}/reviews/${assignment.id}/submit`, {
      originality: 4, feasibility: 5, impact: 4, budget: 4, comments: 'Clear sampling plan.', recommendation: 'APPROVE',
    }, reviewer, 200);
    const { data: approved } = await call(`${path}/decision`, decision, admin, 200);
    assert.equal(approved.status, 'APPROVED');
    await call(`${path}/decision`, decision, admin, 409);
    const { data: [project], meta } = await call('/projects', null, author, 200);
    assert.equal(meta.total, 1);
    assert.equal(project.proposalId, proposal.id);
    assert.equal(project.title, proposal.title);
    assert.equal(project.status, 'PLANNING');
    assert.equal(project.leadId, author.id);
    assert.equal(project.supervisorId, supervisor.id);
    const { data: { members } } = await call(`/projects/${project.id}`, null, author, 200);
    assert.deepEqual(members.map(({ userId, role }) => ({ userId, role })), [{ userId: author.id, role: 'LEAD' }]);
    await call(`/projects/${project.id}`, null, reviewer, 404);
    const projectPath = `/projects/${project.id}`;
    await call(projectPath, null, supervisor, 200);
    await call(projectPath, { title: 'Renamed by supervisor' }, supervisor, 403, 'PATCH');
    const task = { title: 'Read tide records', description: 'Prepare the data for analysis.', dueDate };
    await call(`${projectPath}/tasks`, task, supervisor, 403);
    const { data: taskRecord } = await call(`${projectPath}/tasks`, task, author, 201);
    await call(`${projectPath}/tasks/${taskRecord.id}`, { status: 'DONE' }, supervisor, 403, 'PATCH');
    await db.manager.update(Task, taskRecord.id, { dueDate: '2020-01-01' });
    const { data: [supervisedProject] } = await call('/supervision/projects', null, supervisor, 200);
    assert.deepEqual(supervisedProject, { id: project.id, title: proposal.title, status: 'PLANNING',
      progressPercent: 0, overdueTasks: 1, funding: [] });
    const { data: dashboard } = await call('/analytics/dashboard', null, supervisor, 200);
    assert.equal(dashboard.stats.supervisedProjects, 1);
    assert.equal(dashboard.stats.pendingEndorsements, 0);
    const swagger = await call('/docs-json', null, null, 200);
    for (const action of ['endorse', 'return']) assert.ok(swagger.paths[`/api/proposals/{id}/${action}`].post);
    for (const resource of ['proposals', 'projects']) assert.ok(swagger.paths[`/api/supervision/${resource}`].get);

    async function assertNotification(actor, type, link) {
      const { data } = await call('/notifications', null, actor, 200);
      assert.ok(data.some((item) => item.type === type && item.link === link), `${type} notification was not delivered`);
    }

    async function call(path, body, actor, status, method = body === null ? 'GET' : 'POST') {
      const response = await fetch(base + path, {
        method,
        headers: { 'Content-Type': 'application/json', ...(actor && { Authorization: `Bearer ${actor.token}` }) },
        body: body === null ? undefined : JSON.stringify(body),
      });
      const result = await response.json();
      assert.equal(response.status, status, `${path}: ${JSON.stringify(result.message ?? '')}`);
      return result;
    }
  } finally {
    try { await app?.close(); }
    finally {
      try { if (created) await database.query(`DROP SCHEMA "${schema}" CASCADE`); }
      finally { await database.destroy(); }
    }
  }
});
