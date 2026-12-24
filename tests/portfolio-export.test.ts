import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { Store } from '../electron/store';
import { portfolioExport, portfolioDocument, portfolioExportInput } from '../electron/portfolio-export';

test('portfolio export keeps complete selected-subject work and only linked evidence without changing learning data', async () => {
  const directory = resolve('.tools/test-data', randomUUID()); await mkdir(directory, { recursive: true });
  const store = await Store.open(join(directory, 'learning.sqlite'), randomBytes(32), resolve('node_modules/sql.js/dist/sql-wasm.wasm'));
  try {
    const subject = store.createDemo(), concept = store.snapshot().concepts.find(row => row.subjectId === subject.id)!;
    const attempt = store.saveAttempt({ subjectId: subject.id, conceptId: concept.id, statement: 'Explica tu razonamiento', answer: 'Mi respuesta completa', outcome: 'ungraded', feedback: 'Revisar', hints: 1, durationSeconds: 35 });
    const content = '<script>alert("unsafe")</script>\n' + 'Trabajo completo. '.repeat(800);
    const entry = store.savePortfolio({ subjectId: subject.id, title: 'Trabajo <img src=x onerror=alert(1)>', kind: 'work', content, reflection: 'Mi reflexión\nCon detalle', conceptIds: [concept.id], evidenceIds: [attempt.id] });
    const before = JSON.parse(store.exportData()).tables, snapshot = store.snapshot();
    const extraSubject = { ...subject, id: randomUUID(), name: 'Other subject' };
    snapshot.subjects.push(extraSubject); snapshot.portfolio.push({ ...entry, id: randomUUID(), subjectId: extraSubject.id, content: 'PRIVATE OTHER SUBJECT' });
    snapshot.attempts.push({ ...attempt, id: randomUUID(), answer: 'UNLINKED PRIVATE ANSWER' });
    const exported = portfolioExport(snapshot, subject.id), json = JSON.stringify(exported), html = portfolioDocument(exported);
    assert.equal(exported.entries.length, 1); assert.equal(exported.entries[0].content, entry.content);
    assert.deepEqual(exported.evidence.map(row => row.id), [attempt.id]); assert.equal(exported.evidence[0].outcome, 'ungraded');
    assert.equal(exported.entries[0].concepts[0].name, concept.name);
    for (const secret of ['PRIVATE OTHER SUBJECT', 'UNLINKED PRIVATE ANSWER', 'codexExecutable', 'moodleConnections']) assert.ok(!json.includes(secret));
    assert.ok(!html.includes('<script>')); assert.ok(!html.includes('<img src=x')); assert.ok(html.includes('&lt;script&gt;'));
    assert.ok(html.includes(entry.content.slice(50))); assert.ok(html.includes('Sin calificar')); assert.ok(html.includes("default-src 'none'"));
    assert.deepEqual(JSON.parse(store.exportData()).tables, before);
    assert.throws(() => portfolioExport(snapshot, randomUUID()), /asignatura/);
    assert.throws(() => portfolioExportInput.parse({ subjectId: subject.id, format: 'html', path: 'arbitrary' }));
  } finally { store.close(); }
});

test('portfolio provenance strips URL credentials and query parameters and missing evidence stays explicit', () => {
  const subjectId = randomUUID();
  const data = { subjects: [{ id: subjectId, name: 'Materia', course: '', level: 'ESO' }], concepts: [], attempts: [], portfolio: [{ id: randomUUID(), subjectId, kind: 'work', title: 'Mi entrega', content: 'Completo', reflection: '', conceptIds: [], evidenceIds: ['missing'], automatic: false, createdAt: '2026-11-01T10:00:00Z', moodlePracticeSource: { url: 'https://user:password@school.example/mod/assign/view.php?id=1&token=SECRET#private', courseName: 'Curso', revision: 2, attempt: 1, instructions: 'Enunciado', feedback: 'Comentario', sourceKey: 'internal' } }] } as unknown as Parameters<typeof portfolioExport>[0];
  const exported = portfolioExport(data, subjectId);
  assert.equal(exported.entries[0].moodleSource?.url, 'https://school.example/mod/assign/view.php');
  assert.ok(!JSON.stringify(exported).includes('SECRET')); assert.ok(!JSON.stringify(exported).includes('password'));
  assert.ok(portfolioDocument(exported).includes('Evidencia no disponible: missing'));
  data.portfolio[0].moodlePracticeSource!.url = 'javascript:alert(1)';
  assert.equal(portfolioExport(data, subjectId).entries[0].moodleSource?.url, '');
  data.portfolio = [];
  assert.ok(portfolioDocument(portfolioExport(data, subjectId)).includes('Todavía no hay entradas'));
});
