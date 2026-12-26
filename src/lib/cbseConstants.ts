import type { Question, Subject } from '../types';

/**
 * Official CBSE Class 10 Assertion–Reason MCQ options (verbatim board exam format).
 */
export const AR_OPTIONS_EN: [string, string, string, string] = [
  'Both Assertion (A) and Reason (R) are true, and Reason (R) is the correct explanation of Assertion (A).',
  'Both Assertion (A) and Reason (R) are true, but Reason (R) is NOT the correct explanation of Assertion (A).',
  'Assertion (A) is true, but Reason (R) is false.',
  'Assertion (A) is false, but Reason (R) is true.',
];

export const AR_OPTIONS_HI: [string, string, string, string] = [
  'अभिकथन (A) और कारण (R) दोनों सत्य हैं और कारण (R), अभिकथन (A) की सही व्याख्या है।',
  'अभिकथन (A) और कारण (R) दोनों सत्य हैं, परंतु कारण (R), अभिकथन (A) की सही व्याख्या नहीं है।',
  'अभिकथन (A) सत्य है, परंतु कारण (R) असत्य है।',
  'अभिकथन (A) असत्य है, परंतु कारण (R) सत्य है।',
];

/**
 * Current rationalized CBSE Class 10 Board Exam syllabus chapters (2025–26 / 2026–27).
 * Strictly excludes deleted chapters: Constructions, Periodic Classification of Elements,
 * Sources of Energy, Sustainable Management, Evolution, Age of Industrialisation,
 * Lifelines of National Economy (theory), and Consumer Rights.
 */
export const CBSE_CHAPTERS: Record<Subject, string[]> = {
  Maths: [
    'Real Numbers',
    'Polynomials',
    'Pair of Linear Equations',
    'Quadratic Equations',
    'Arithmetic Progressions',
    'Triangles',
    'Coordinate Geometry',
    'Introduction to Trigonometry',
    'Applications of Trigonometry',
    'Circles',
    'Areas Related to Circles',
    'Surface Areas & Volumes',
    'Statistics',
    'Probability',
  ],
  Science: [
    'Chemical Reactions & Equations',
    'Acids, Bases & Salts',
    'Metals & Non-metals',
    'Carbon & its Compounds',
    'Life Processes',
    'Control & Coordination',
    'How do Organisms Reproduce',
    'Heredity',
    'Light: Reflection & Refraction',
    'Human Eye & Colourful World',
    'Electricity',
    'Magnetic Effects of Current',
    'Our Environment',
  ],
  SST: [
    'Rise of Nationalism in Europe',
    'Nationalism in India',
    'Making of a Global World',
    'Print Culture & Modern World',
    'Resources & Development',
    'Forest & Wildlife Resources',
    'Water Resources',
    'Agriculture',
    'Minerals & Energy Resources',
    'Manufacturing Industries',
    'Power Sharing',
    'Federalism',
    'Gender, Religion & Caste',
    'Political Parties',
    'Outcomes of Democracy',
    'Development',
    'Sectors of Indian Economy',
    'Money & Credit',
    'Globalisation & Indian Economy',
  ],
};

export interface ARQuestionInput {
  id: string;
  subject: Subject;
  sub_subject?: string;
  topic: string;
  exam_tag: string;
  level?: 'standard' | 'basic' | 'both';
  assertion_en: string;
  reason_en: string;
  assertion_hi: string;
  reason_hi: string;
  correct_option: 0 | 1 | 2 | 3;
  hint: string;
  explanation: string;
}

export function makeAR(q: ARQuestionInput): Question {
  return {
    id: q.id,
    subject: q.subject,
    sub_subject: q.sub_subject,
    topic: q.topic,
    exam_tag: q.exam_tag,
    level: q.level ?? (q.subject === 'Maths' ? 'both' : undefined),
    question_type: 'ar',
    question_en: `Assertion (A): ${q.assertion_en}\nReason (R): ${q.reason_en}`,
    question_hi: `अभिकथन (A): ${q.assertion_hi}\nकारण (R): ${q.reason_hi}`,
    options: { en: [...AR_OPTIONS_EN], hi: [...AR_OPTIONS_HI] },
    correct_option: q.correct_option,
    hint: q.hint,
    explanation: q.explanation,
    source: 'seed',
  };
}
