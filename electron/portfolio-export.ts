import { z } from 'zod';
import type { Snapshot } from '../shared/types.js';
import { id } from './validation.js';

export const portfolioExportInput = z.object({ subjectId: id, format: z.enum(['html', 'json']) }).strict();
type PortfolioData = Pick<Snapshot, 'subjects' | 'portfolio' | 'concepts' | 'attempts'>;

function sourceAddress(value: string): string {
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol)) return '';
    url.username = ''; url.password = ''; url.search = ''; url.hash = '';
    return url.href;
  } catch { return ''; }
}

/** Select educational content explicitly; never serialize workspace settings or credentials. */
export function portfolioExport(data: PortfolioData, subjectId: string) {
  const subject = data.subjects.find(row => row.id === subjectId);
  if (!subject) throw new Error('La asignatura ya no está disponible.');
  const entries = data.portfolio.filter(row => row.subjectId === subjectId).map(row => ({
    id: row.id, title: row.title, kind: row.kind, content: row.content, reflection: row.reflection,
    automatic: row.automatic, createdAt: row.createdAt,
    concepts: row.conceptIds.map(id => ({ id, name: data.concepts.find(c => c.id === id && c.subjectId === subjectId)?.name ?? 'Concepto no disponible' })),
    evidenceIds: [...row.evidenceIds],
    ...(row.moodlePracticeSource ? { moodleSource: {
      url: sourceAddress(row.moodlePracticeSource.url), courseName: row.moodlePracticeSource.courseName,
      revision: row.moodlePracticeSource.revision, attempt: row.moodlePracticeSource.attempt,
      instructions: row.moodlePracticeSource.instructions, feedback: row.moodlePracticeSource.feedback,
      submittedAt: row.moodlePracticeSource.submittedAt ?? null,
    } } : {}),
  }));
  const evidenceIds = new Set(entries.flatMap(row => row.evidenceIds));
  const evidence = data.attempts.filter(row => row.subjectId === subjectId && evidenceIds.has(row.id)).map(row => ({
    id: row.id, conceptId: row.conceptId, statement: row.statement, answer: row.answer,
    feedback: row.feedback, outcome: row.outcome, source: row.source, hints: row.hints,
    durationSeconds: row.durationSeconds, createdAt: row.createdAt,
  }));
  return { format: 'tutor-portfolio' as const, version: 1, subject: { id: subject.id, name: subject.name, course: subject.course, level: subject.level }, entries, evidence };
}

const escape = (value: string | number) => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const kinds = { work: 'Trabajo', project: 'Proyecto', reflection: 'Reflexión', attempt: 'Ejercicio' };
const outcomes = { correct: 'Correcto', incorrect: 'Por revisar', partial: 'Parcial', ungraded: 'Sin calificar' };

export function portfolioDocument(data: ReturnType<typeof portfolioExport>): string {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>Mi portfolio · ${escape(data.subject.name)}</title><style>
  @page{size:A4;margin:18mm}*{box-sizing:border-box}body{font:16px/1.6 'Segoe UI',Arial,sans-serif;color:#263b32;max-width:850px;padding:24px;margin:auto}h1,h2,h3,p,li{overflow-wrap:anywhere}h2,h3{break-after:avoid}p{white-space:pre-wrap}article{border-top:1px solid #ccd6ce;margin-top:28px;padding-top:16px}small{color:#4b6052}a{color:#25543d}nav ul{padding-left:24px}.notice{background:#f0f4ed;padding:16px}section{margin-top:20px}@media print{body{padding:0;font-size:11pt}nav{display:none}}
  </style></head><body><header><h1>Mi portfolio · ${escape(data.subject.name)}</h1><p>${escape(data.subject.course || data.subject.level)} · ${data.entries.length} entradas</p><p class="notice">Selección personal de trabajos, reflexiones y ejercicios. Puedes guardar este archivo o imprimirlo como PDF desde el navegador. Contiene información personal: tú decides con quién compartirla. No constituye una calificación docente ni una copia de seguridad completa.</p></header>
  <nav aria-label="Trabajos incluidos"><h2>Contenido</h2><ul>${data.entries.map((row, index) => `<li><a href="#entry-${index}">${escape(row.title)}</a></li>`).join('')}</ul></nav><main>
  ${data.entries.length ? data.entries.map((row, index) => `<article id="entry-${index}"><h2>${escape(row.title)}</h2><small>${kinds[row.kind]} · ${row.automatic ? 'Guardado automático' : 'Selección personal'} · ${escape(row.createdAt)}</small><p>${escape(row.content)}</p>${row.reflection ? `<section><h3>Mi reflexión</h3><p>${escape(row.reflection)}</p></section>` : ''}${row.concepts.length ? `<p>Conceptos: ${escape(row.concepts.map(c => c.name).join(', '))}</p>` : ''}
  ${row.moodleSource ? `<section><h3>Origen Moodle conservado</h3><p>${escape(row.moodleSource.courseName)} · Revisión ${row.moodleSource.revision} · Intento ${row.moodleSource.attempt}</p><p>${escape(row.moodleSource.url)}</p><h3>Instrucciones</h3><p>${escape(row.moodleSource.instructions)}</p><h3>Comentarios publicados</h3><p>${escape(row.moodleSource.feedback)}</p></section>` : ''}
  ${row.evidenceIds.length ? `<section><h3>Evidencias vinculadas</h3>${row.evidenceIds.map(id => {
    const evidence = data.evidence.find(item => item.id === id);
    return evidence ? `<section><h3>${escape(evidence.statement)}</h3><p>Respuesta: ${escape(evidence.answer)}</p><p>${escape(evidence.feedback)}</p><p>${outcomes[evidence.outcome]} · ${evidence.source === 'verified' ? 'Ejercicio comprobado' : 'Registro personal'} · ${evidence.hints} pistas · ${evidence.durationSeconds} segundos</p><small>${escape(evidence.createdAt)} · Evidencia ${escape(id)}</small></section>` : `<p>Evidencia no disponible: ${escape(id)}</p>`;
  }).join('')}</section>` : ''}</article>`).join('') : '<p>Todavía no hay entradas en esta asignatura.</p>'}
  </main></body></html>`;
}
