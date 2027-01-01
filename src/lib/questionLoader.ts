import type { ClassLevel, Question, RawJsonQuestion, Subject } from '../types';
import { CLASS_SUBJECTS, SUBJECT_DATA_FILE } from './cbseConstants';

const subjectCache = new Map<string, Question[]>();
const inFlight = new Map<string, Promise<Question[]>>();

function hydrate(raw: RawJsonQuestion): Question {
  return {
    id: raw.id,
    class_level: raw.class_level,
    subject: raw.subject,
    sub_subject: raw.sub_subject,
    topic: raw.topic,
    exam_tag: raw.exam_tag,
    level: raw.level,
    question_type: raw.question_type || 'mcq',
    passage: raw.passage,
    question_en: raw.question_en,
    question_hi: raw.question_en,
    options: { en: raw.options, hi: raw.options },
    correct_option: raw.correct_option,
    hint: raw.hint,
    explanation: raw.explanation,
    source: raw.source || 'seed',
  };
}

/**
 * Lazy-loads ONLY the requested class + subject JSON file and caches it in memory.
 * Service Worker also caches fetched JSON banks so subsequent offline sessions work seamlessly!
 */
export async function loadSubjectQuestions(classLevel: ClassLevel, subject: Subject): Promise<Question[]> {
  const key = `${classLevel}:${subject}`;
  const cached = subjectCache.get(key);
  if (cached) return cached;

  const existingPromise = inFlight.get(key);
  if (existingPromise) return existingPromise;

  const url = SUBJECT_DATA_FILE[classLevel]?.[subject];
  if (!url) return [];

  const p = fetch(url)
    .then(async (res) => {
      if (!res.ok) throw new Error(`Could not load Class ${classLevel} ${subject} questions (HTTP ${res.status})`);
      const data = (await res.json()) as RawJsonQuestion[];
      const hydrated = data.map(hydrate);
      subjectCache.set(key, hydrated);
      return hydrated;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, p);
  return p;
}

export async function loadClassQuestions(classLevel: ClassLevel, subjects?: Subject[]): Promise<Question[]> {
  const valid = CLASS_SUBJECTS[classLevel];
  const targets =
    subjects && subjects.length > 0
      ? subjects.filter((s) => valid.includes(s))
      : valid;
  const arrays = await Promise.all(targets.map((s) => loadSubjectQuestions(classLevel, s)));
  return arrays.flat();
}

export function getCachedQuestionById(classLevel: ClassLevel, questionId: string): Question | undefined {
  for (const [k, list] of subjectCache.entries()) {
    if (k.startsWith(`${classLevel}:`)) {
      const hit = list.find((q) => q.id === questionId);
      if (hit) return hit;
    }
  }
  return undefined;
}
