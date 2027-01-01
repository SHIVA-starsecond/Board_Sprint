import type { ClassLevel, GoalSubject, Subject } from '../types';

export const CLASS_SUBJECTS: Record<ClassLevel, Subject[]> = {
  '10': ['Maths', 'Science', 'SST'],
  '12': ['Maths', 'Physics', 'Chemistry', 'Biology'],
};

export const CLASS_META: Record<
  ClassLevel,
  {
    label: string;
    shortLabel: string;
    badge: string;
    tagline: string;
    totalChapters: number;
    subjectLine: string;
    quickTemplates: { title: string; subject: GoalSubject }[];
  }
> = {
  '10': {
    label: 'Class 10 (CBSE)',
    shortLabel: 'Class 10',
    badge: 'CBSE 10th Boards',
    tagline: 'High-yield Board PYQs for Maths (Std & Basic), Science & SST.',
    totalChapters: 46,
    subjectLine: 'Maths · Science · SST',
    quickTemplates: [
      { title: 'Solve 15 Maths Board PYQs', subject: 'Maths' },
      { title: 'Practice 10 Science A–R MCQs', subject: 'Science' },
      { title: 'Solve 1 Case-based set', subject: 'Science' },
      { title: 'Revise Nationalism in India dates', subject: 'SST' },
      { title: 'Revise Trigonometry identities', subject: 'Maths' },
      { title: 'Clear Mistake Revenge List', subject: 'General' },
    ],
  },
  '12': {
    label: 'Class 12 (CBSE)',
    shortLabel: 'Class 12',
    badge: 'CBSE 12th Boards',
    tagline: '80+ verified Board MCQs per chapter for Maths, Physics, Chemistry & Biology.',
    totalChapters: 50,
    subjectLine: 'Maths · Physics · Chemistry · Biology',
    quickTemplates: [
      { title: 'Solve 20 Calculus PYQs', subject: 'Maths' },
      { title: 'Revise Electrostatics formulas', subject: 'Physics' },
      { title: 'Practice 15 Optics A–R MCQs', subject: 'Physics' },
      { title: 'Revise named organic reactions', subject: 'Chemistry' },
      { title: 'Revise Molecular Basis of Inheritance', subject: 'Biology' },
      { title: 'Clear Mistake Revenge List', subject: 'General' },
    ],
  },
};

export const SUBJECT_DATA_FILE: Record<ClassLevel, Partial<Record<Subject, string>>> = {
  '10': {
    Maths: '/data/class10/maths.json',
    Science: '/data/class10/science.json',
    SST: '/data/class10/sst.json',
  },
  '12': {
    Maths: '/data/class12/maths.json',
    Physics: '/data/class12/physics.json',
    Chemistry: '/data/class12/chemistry.json',
    Biology: '/data/class12/biology.json',
  },
};

export const CBSE_CHAPTERS: Record<ClassLevel, Partial<Record<Subject, string[]>>> = {
  '10': {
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
  },
  '12': {
    Maths: [
      'Relations & Functions',
      'Inverse Trigonometric Functions',
      'Matrices',
      'Determinants',
      'Continuity & Differentiability',
      'Applications of Derivatives',
      'Integrals',
      'Applications of Integrals',
      'Differential Equations',
      'Vector Algebra',
      'Three-Dimensional Geometry',
      'Linear Programming',
      'Probability',
    ],
    Physics: [
      'Electric Charges & Fields',
      'Electrostatic Potential & Capacitance',
      'Current Electricity',
      'Moving Charges & Magnetism',
      'Magnetism & Matter',
      'Electromagnetic Induction',
      'Alternating Current',
      'Electromagnetic Waves',
      'Ray Optics & Optical Instruments',
      'Wave Optics',
      'Dual Nature of Radiation & Matter',
      'Atoms',
      'Nuclei',
      'Semiconductor Electronics',
    ],
    Chemistry: [
      'Solutions',
      'Electrochemistry',
      'Chemical Kinetics',
      'd- & f-Block Elements',
      'Coordination Compounds',
      'Haloalkanes & Haloarenes',
      'Alcohols, Phenols & Ethers',
      'Aldehydes, Ketones & Carboxylic Acids',
      'Amines',
      'Biomolecules',
    ],
    Biology: [
      'Sexual Reproduction in Flowering Plants',
      'Human Reproduction',
      'Reproductive Health',
      'Principles of Inheritance & Variation',
      'Molecular Basis of Inheritance',
      'Evolution',
      'Human Health & Disease',
      'Microbes in Human Welfare',
      'Biotechnology: Principles & Processes',
      'Biotechnology & its Applications',
      'Organisms & Populations',
      'Ecosystem',
      'Biodiversity & Conservation',
    ],
  },
};

export const SAMPLE_INDEXES: Record<ClassLevel, Partial<Record<GoalSubject, string>>> = {
  '10': {
    Maths: `Real Numbers 1-14\nPolynomials 15-28\nPair of Linear Equations 29-48\nQuadratic Equations 49-66\nArithmetic Progressions 67-86\nTriangles 87-112\nCoordinate Geometry 113-130\nIntroduction to Trigonometry 131-150\nSome Applications of Trigonometry 151-162\nCircles 163-176\nAreas Related to Circles 177-190\nSurface Areas and Volumes 191-210\nStatistics 211-232\nProbability 233-248`,
    Science: `Chemical Reactions and Equations 1-16\nAcids, Bases and Salts 17-36\nMetals and Non-metals 37-58\nCarbon and its Compounds 59-80\nLife Processes 81-106\nControl and Coordination 107-124\nHow do Organisms Reproduce 125-142\nHeredity 143-156\nLight - Reflection and Refraction 157-184\nThe Human Eye and the Colourful World 185-202\nElectricity 203-224\nMagnetic Effects of Electric Current 225-242\nOur Environment 243-256`,
    SST: `The Rise of Nationalism in Europe 1-28\nNationalism in India 29-54\nThe Making of a Global World (1.1-1.3) 55-64\nPrint Culture and the Modern World 65-86\nResources and Development 87-100\nForest and Wildlife Resources 101-112\nWater Resources 113-124\nAgriculture 125-142\nMinerals and Energy Resources 143-160\nManufacturing Industries 161-176\nPower Sharing 177-190\nFederalism 191-206\nGender, Religion and Caste 207-220\nPolitical Parties 221-238\nOutcomes of Democracy 239-250\nDevelopment 251-266\nSectors of the Indian Economy 267-286\nMoney and Credit 287-304\nGlobalisation and the Indian Economy 305-318`,
  },
  '12': {
    Maths: `Relations and Functions 1-24\nInverse Trigonometric Functions 25-44\nMatrices 45-78\nDeterminants 79-112\nContinuity and Differentiability 113-156\nApplications of Derivatives 157-196\nIntegrals 197-260\nApplications of Integrals 261-280\nDifferential Equations 281-318\nVector Algebra 319-348\nThree Dimensional Geometry 349-378\nLinear Programming 379-396\nProbability 397-424`,
    Physics: `Electric Charges and Fields 1-38\nElectrostatic Potential and Capacitance 39-78\nCurrent Electricity 79-116\nMoving Charges and Magnetism 117-156\nMagnetism and Matter 157-180\nElectromagnetic Induction 181-212\nAlternating Current 213-248\nElectromagnetic Waves 249-266\nRay Optics and Optical Instruments 267-318\nWave Optics 319-352\nDual Nature of Radiation and Matter 353-376\nAtoms 377-396\nNuclei 397-416\nSemiconductor Electronics 417-448`,
    Chemistry: `Solutions 1-36\nElectrochemistry 37-72\nChemical Kinetics 73-104\nThe d- and f-Block Elements 105-138\nCoordination Compounds 139-170\nHaloalkanes and Haloarenes 171-208\nAlcohols, Phenols and Ethers 209-248\nAldehydes, Ketones and Carboxylic Acids 249-294\nAmines 295-324\nBiomolecules 325-356`,
    Biology: `Sexual Reproduction in Flowering Plants 1-24\nHuman Reproduction 25-44\nReproductive Health 45-58\nPrinciples of Inheritance and Variation 59-84\nMolecular Basis of Inheritance 85-116\nEvolution 117-136\nHuman Health and Disease 137-162\nMicrobes in Human Welfare 163-180\nBiotechnology: Principles and Processes 181-204\nBiotechnology and its Applications 205-222\nOrganisms and Populations 223-242\nEcosystem 243-258\nBiodiversity and Conservation 259-274`,
  },
};

export function getChaptersFor(classLevel: ClassLevel, subject: Subject): string[] {
  return CBSE_CHAPTERS[classLevel]?.[subject] || [];
}
