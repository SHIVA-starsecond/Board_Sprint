import type { Question } from '../../types';
import { MATHS_PART_1 } from './mathsPart1';
import { MATHS_PART_2 } from './mathsPart2';
import { MATHS_PART_3 } from './mathsPart3';
import { SCIENCE_CHEMISTRY } from './scienceChemistry';
import { SCIENCE_BIOLOGY } from './scienceBiology';
import { SCIENCE_PHYSICS } from './sciencePhysics';
import { SST_HISTORY } from './sstHistory';
import { SST_GEOGRAPHY } from './sstGeography';
import { SST_CIVICS } from './sstCivics';
import { SST_ECONOMICS } from './sstEconomics';

export const MATHS_PYQS: Question[] = [...MATHS_PART_1, ...MATHS_PART_2, ...MATHS_PART_3];
export const SCIENCE_PYQS: Question[] = [...SCIENCE_CHEMISTRY, ...SCIENCE_BIOLOGY, ...SCIENCE_PHYSICS];
export const SST_PYQS: Question[] = [...SST_HISTORY, ...SST_GEOGRAPHY, ...SST_CIVICS, ...SST_ECONOMICS];

export const ALL_CBSE_PYQS: Question[] = [...MATHS_PYQS, ...SCIENCE_PYQS, ...SST_PYQS];
