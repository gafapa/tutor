import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { Store } from '../electron/store';
import { Lms } from '../electron/lms';
import { LmsCredentials } from '../electron/lms-credentials';
import { startMoodleHttpFixture } from '../scripts/moodle-http-fixture.mjs';

async function fixture() {
  const remote = await startMoodleHttpFixture();
  const root = resolve('.tools/test-data', randomUUID()); await mkdir(root, { recursive: true });
  const key = randomBytes(32), store = await Store.open(join(root, 'learning.sqlite'), key, resolve('node_modules/sql.js/dist/sql-wasm.wasm'));
  const lms = new Lms(store, new LmsCredentials(join(root, 'credentials.tutor'), key));
  const discovery = await lms.discover({ siteUrl: remote.siteUrl, token: remote.token });
  const [connection] = await lms.connectCourses({ discoveryId: discovery.id, courses: [{ courseId: 1 }], autoMinutes: 0 });
  await lms.sync(connection.id);
  return { remote, store, lms, connection, close: async () => { lms.close(); store.close(); await remote.stop(); } };
}

test('expired credentials, lost enrolment and malformed responses retain complete history and recover on the next read', async () => {
  const f = await fixture(); try {
    for (const mode of ['expiredToken', 'unenrolledCourse', 'malformedContents'] as const) {
      const before = f.store.snapshot();
      (f.remote.state as any)[mode] = mode === 'unenrolledCourse' ? 1 : true;
      const run = await f.lms.sync(f.connection.id);
      assert.equal(run.status, 'failed');
      const after = f.store.snapshot();
      for (const key of ['lmsItems', 'lmsVersions', 'tasks', 'materials', 'attempts'] as const) assert.deepEqual(after[key], before[key]);
      (f.remote.state as any)[mode] = mode === 'unenrolledCourse' ? 0 : false;
      const recovered = await f.lms.sync(f.connection.id); assert.notEqual(recovered.status, 'failed');
      assert.equal(f.store.snapshot().lmsVersions.length, before.lmsVersions.length);
    }
  } finally { await f.close(); }
});

test('submission and grade permission loss preserves earlier personal work while allowing other content to refresh', async () => {
  const f = await fixture(); try {
    const before = f.store.snapshot(), original = before.lmsItems.find(row => row.data.kind === 'activity')!;
    f.remote.state.deniedFunctions = ['mod_assign_get_submission_status', 'gradereport_user_get_grade_items']; f.remote.state.revision++;
    const run = await f.lms.sync(f.connection.id);
    assert.equal(run.scopes.submissions, 'partial'); assert.equal(run.scopes.grades, 'unavailable');
    const current = f.store.snapshot().lmsItems.find(row => row.id === original.id)!;
    if (current.data.kind !== 'activity' || original.data.kind !== 'activity') throw new Error('Expected activity');
    assert.deepEqual(current.data.submission, original.data.submission);
    assert.equal(current.active, true); assert.ok(f.store.snapshot().materials.some(row => row.text.includes('v2')));
    f.remote.state.deniedFunctions = []; await f.lms.sync(f.connection.id);
    assert.ok(f.remote.requests.every(row => !/submit|update|create|delete/.test(row.fn)));
  } finally { await f.close(); }
});

test('a cancelled in-flight read cannot withdraw tasks, and visibility changes withdraw and reactivate the same source', async () => {
  const f = await fixture(); try {
    const before = f.store.snapshot(), item = before.lmsItems.find(row => row.data.kind === 'activity')!;
    f.remote.state.delayMs = 300;
    const pending = f.lms.sync(f.connection.id); setTimeout(() => f.lms.cancel(f.connection.id), 50);
    assert.equal((await pending).status, 'cancelled'); assert.deepEqual(f.store.snapshot().lmsItems, before.lmsItems);
    f.remote.state.delayMs = 0; f.remote.state.hiddenAssignment = true; await f.lms.sync(f.connection.id);
    assert.equal(f.store.snapshot().lmsItems.find(row => row.id === item.id)!.active, false);
    f.remote.state.hiddenAssignment = false; await f.lms.sync(f.connection.id);
    assert.equal(f.store.snapshot().lmsItems.find(row => row.id === item.id)!.active, true);
    assert.equal(f.store.snapshot().tasks.filter(row => row.lms?.itemId === item.id).length, 1);
    assert.ok(f.store.snapshot().estimates.every(row => row.status === 'unseen'));
  } finally { await f.close(); }
});
