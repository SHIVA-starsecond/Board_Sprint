import fs from 'node:fs';
import ts from 'file:///C:/Users/Shiva/.gemini/antigravity/scratch/boardsprint-12/node_modules/typescript/lib/typescript.js';

const B10_ROOT = 'C:/Users/Shiva/.gemini/antigravity/scratch/boardsprint-10';
const B12_ROOT = 'C:/Users/Shiva/.gemini/antigravity/scratch/boardsprint-12';
const OUT_ROOT = 'C:/Users/Shiva/.gemini/antigravity/scratch/boardsprint-cbse/public/data';
const TMP = 'C:/Users/Shiva/.gemini/antigravity/brain/bacf6b30-d2c1-4d27-a53f-988619783d9b/scratch/export_tmp';

fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(`${TMP}/b10`, { recursive: true });
fs.mkdirSync(`${TMP}/b12`, { recursive: true });
fs.mkdirSync(`${OUT_ROOT}/class10`, { recursive: true });
fs.mkdirSync(`${OUT_ROOT}/class12`, { recursive: true });

function transpile(srcPath, outPath) {
  let code = fs.readFileSync(srcPath, 'utf8');
  code = code
    .replace(/from ['"]\.\.\/cbseConstants['"]/g, "from './cbseConstants.mjs'")
    .replace(/from ['"]\.\.\/\.\.\/types['"]/g, "from './types.mjs'")
    .replace(/from ['"]\.\.\/types['"]/g, "from './types.mjs'");
  const out = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  fs.writeFileSync(outPath, out);
}

fs.writeFileSync(`${TMP}/b10/types.mjs`, 'export {};');
fs.writeFileSync(`${TMP}/b12/types.mjs`, 'export {};');
transpile(`${B10_ROOT}/src/lib/cbseConstants.ts`, `${TMP}/b10/cbseConstants.mjs`);
transpile(`${B12_ROOT}/src/lib/cbseConstants.ts`, `${TMP}/b12/cbseConstants.mjs`);

for (const f of fs.readdirSync(`${B10_ROOT}/src/lib/pyqs`).filter((x) => x.endsWith('.ts') && x !== 'index.ts')) {
  transpile(`${B10_ROOT}/src/lib/pyqs/${f}`, `${TMP}/b10/${f.replace(/\.ts$/, '.mjs')}`);
}
for (const f of fs.readdirSync(`${B12_ROOT}/src/lib/pyqs`).filter((x) => x.endsWith('.ts') && x !== 'index.ts')) {
  transpile(`${B12_ROOT}/src/lib/pyqs/${f}`, `${TMP}/b12/${f.replace(/\.ts$/, '.mjs')}`);
}

const normalize = (q, classLevel) => {
  const obj = {
    id: q.id,
    class_level: classLevel,
    subject: q.subject,
    topic: q.topic,
    exam_tag: q.exam_tag,
    question_type: q.question_type || 'mcq',
    question_en: q.question_en,
    options: Array.isArray(q.options?.en) ? q.options.en : q.options,
    correct_option: q.correct_option,
    hint: q.hint,
    explanation: q.explanation,
    source: q.source || 'seed',
  };
  if (q.sub_subject) obj.sub_subject = q.sub_subject;
  if (q.level) obj.level = q.level;
  if (q.passage) obj.passage = q.passage;
  return obj;
};

// Export Class 10
const b10Maths = [
  ...(await import(`file:///${TMP}/b10/mathsPart1.mjs`)).MATHS_PART_1,
  ...(await import(`file:///${TMP}/b10/mathsPart2.mjs`)).MATHS_PART_2,
  ...(await import(`file:///${TMP}/b10/mathsPart3.mjs`)).MATHS_PART_3,
].map((q) => normalize(q, '10'));

const b10Science = [
  ...(await import(`file:///${TMP}/b10/scienceChemistry.mjs`)).SCIENCE_CHEMISTRY,
  ...(await import(`file:///${TMP}/b10/scienceBiology.mjs`)).SCIENCE_BIOLOGY,
  ...(await import(`file:///${TMP}/b10/sciencePhysics.mjs`)).SCIENCE_PHYSICS,
].map((q) => normalize(q, '10'));

const b10SST = [
  ...(await import(`file:///${TMP}/b10/sstHistory.mjs`)).SST_HISTORY,
  ...(await import(`file:///${TMP}/b10/sstGeography.mjs`)).SST_GEOGRAPHY,
  ...(await import(`file:///${TMP}/b10/sstCivics.mjs`)).SST_CIVICS,
  ...(await import(`file:///${TMP}/b10/sstEconomics.mjs`)).SST_ECONOMICS,
].map((q) => normalize(q, '10'));

// Export Class 12
const loadPrefix = async (prefix) => {
  const files = fs.readdirSync(`${TMP}/b12`).filter((f) => f.startsWith(prefix) && f.endsWith('.mjs')).sort();
  const out = [];
  for (const f of files) {
    const m = await import(`file:///${TMP}/b12/${f}`);
    const arr = Object.values(m).find((v) => Array.isArray(v));
    if (arr) out.push(...arr.map((q) => normalize(q, '12')));
  }
  return out;
};

const b12Maths = await loadPrefix('mathsCh');
const b12Physics = await loadPrefix('physicsCh');
const b12Chemistry = await loadPrefix('chemistryCh');
const b12Biology = await loadPrefix('biologyCh');

const writes = [
  ['class10/maths.json', b10Maths],
  ['class10/science.json', b10Science],
  ['class10/sst.json', b10SST],
  ['class12/maths.json', b12Maths],
  ['class12/physics.json', b12Physics],
  ['class12/chemistry.json', b12Chemistry],
  ['class12/biology.json', b12Biology],
];

const globalIds = new Set();
const dupIds = [];
for (const [rel, arr] of writes) {
  for (const q of arr) {
    if (globalIds.has(q.id)) dupIds.push(`${rel}:${q.id}`);
    globalIds.add(q.id);
  }
  fs.writeFileSync(`${OUT_ROOT}/${rel}`, JSON.stringify(arr));
  console.log(`WROTE ${rel}: ${arr.length} Qs (${Math.round(fs.statSync(`${OUT_ROOT}/${rel}`).size / 1024)} KB)`);
}

console.log('GLOBAL_DUP_IDS:', dupIds.length, dupIds.slice(0, 10));
if (dupIds.length) process.exit(1);
