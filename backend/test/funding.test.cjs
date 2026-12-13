const assert = require('node:assert/strict');
const test = require('node:test');
const { ProjectFundingService } = require('../dist/projects/project-funding.service');
const { Expense } = require('../dist/projects/entities/expense.entity');
const { Grant } = require('../dist/projects/entities/grant.entity');

test('expense creation locks the grant and rejects spending above the remaining budget', async () => {
  const user = { id: 'lead' };
  const grant = { id: 'grant', projectId: 'project', amount: '100.00' };
  const saved = [];
  let spentCents = 7047;
  let locked = false;
  const manager = {
    async findOne(entity, options) {
      assert.equal(entity, Grant);
      assert.deepEqual(options, { where: { id: grant.id, projectId: grant.projectId }, lock: { mode: 'pessimistic_write' } });
      locked = true;
      return grant;
    },
    async query(sql, [amount, cap, grantId]) {
      assert.ok(locked);
      assert.match(sql, /SUM\(amount\).*<=/);
      assert.equal(grantId, grant.id);
      locked = false;
      return [{ fits: spentCents + Math.round(amount * 100) <= Math.round(Number(cap) * 100) }];
    },
    create: (_entity, values) => values,
    async save(entity, expense) {
      assert.equal(entity, Expense);
      spentCents += Math.round(expense.amount * 100);
      saved.push(expense);
      return expense;
    },
  };
  const projects = { async access(actor, id, manage, transaction) {
    assert.deepEqual([actor, id, manage, transaction], [user, grant.projectId, 'manage', manager]);
    return { id };
  } };
  const service = new ProjectFundingService(null, projects);
  const record = (amount) => service.addExpense(manager, user, grant.projectId, grant.id, {
    amount, category: 'Supplies', description: 'Sampling bottles', spentOn: '2026-05-15',
  });
  await assert.rejects(record(29.54), (error) => error.getStatus() === 409);
  assert.equal(saved.length, 0);
  assert.equal((await record(29.53)).recordedById, user.id);
  await assert.rejects(record(0.01), (error) => error.getStatus() === 409);
  assert.equal(saved.length, 1);
});
