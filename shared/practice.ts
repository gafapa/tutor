export const PRACTICE_FOCI = { balanced: 'Equilibrado', foundations: 'Entender lo básico', transfer: 'Aplicarlo a otra situación', exam: 'Preparar una prueba' } as const;
export type PracticeFocus = keyof typeof PRACTICE_FOCI;

const profiles = [
  { id: 'mathematics', match: /math|physics|chemistry|matem|f[ií]sica|qu[ií]mica|c[aá]lculo|fraccion|[aá]lgebra/i, guidance: 'Include numerical reasoning, units and an estimate or independent check. Distinguish a numerical result from a justified procedure. Never invent measurements or silently correct the source.' },
  { id: 'languages', match: /language|literature|lengua|lingua|ingl[eé]s|english|franc[eé]s|literatura|galeg|galleg/i, guidance: 'Use close reading, vocabulary in context and a short written revision. Quote actual text when discussing interpretation; accept defensible alternative readings. Separate language form from the meaning of the answer.' },
  { id: 'humanities', match: /history|geography|philosophy|historia|xeograf|geograf|filosof|econom|social/i, guidance: 'Vary source interpretation, chronology or spatial reasoning, and an evidence-based argument. Distinguish facts, interpretations and opinions; do not fabricate dates, sources or quotations.' },
  { id: 'science', match: /science|biology|geology|biolog|xeolox|geolog|ciencia|natural/i, guidance: 'Vary explanation of a mechanism, interpretation of provided data and a testable prediction. Separate observation, hypothesis and conclusion. State when the source lacks data; never invent experimental results.' },
  { id: 'technology', match: /technology|computer|network|programming|tecnolog|inform[aá]tica|redes|programaci[oó]n|comput/i, guidance: 'Vary tracing a worked example, troubleshooting and designing a small alternative. Ask for an explanation and a test case; distinguish an executable claim from an untested proposal.' },
] as const;

export function practiceGuidance(subject: string, focus: PracticeFocus = 'balanced') {
  const profile = profiles.find(row => row.match.test(subject));
  const goal = {
    balanced: 'Balance comprehension, application and justification.',
    foundations: 'Use small steps and familiar examples, isolate one foundational difficulty and avoid adding unrelated prerequisites.',
    transfer: 'Change the context or representation while preserving the target concept; explain what transfers and what changes.',
    exam: 'Use realistic assessment-style wording appropriate to the school year; encourage an independent attempt and justified answers without claiming to reproduce the school exam.',
  }[focus];
  return { profile: profile?.id ?? 'general', instructions: `${profile?.guidance ?? 'Vary comprehension, application and evidence-based reasoning. Ask for justification and acknowledge missing source information.'} ${goal}` };
}
