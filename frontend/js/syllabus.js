/** Exams, their subjects, and chapters to practise. */
const PHYSICS = ['Units and measurements', 'Kinematics', 'Laws of motion', 'Work, energy and power',
  'Rotational motion', 'Gravitation', 'Thermodynamics', 'Oscillations and waves', 'Electrostatics',
  'Current electricity', 'Magnetism', 'Electromagnetic induction', 'Optics', 'Modern physics'];
const CHEMISTRY = ['Mole concept', 'Atomic structure', 'Chemical bonding', 'Thermodynamics', 'Equilibrium',
  'Redox and electrochemistry', 'Chemical kinetics', 'Periodic table', 'Coordination compounds',
  'd and f block elements', 'Organic basics', 'Hydrocarbons', 'Aldehydes, ketones and acids', 'Biomolecules'];
const MATHS = ['Sets and functions', 'Quadratic equations', 'Complex numbers', 'Sequences and series',
  'Permutations and combinations', 'Binomial theorem', 'Matrices and determinants', 'Limits and continuity',
  'Differentiation and its uses', 'Integration', 'Differential equations', 'Coordinate geometry',
  'Vectors and 3D geometry', 'Probability and statistics', 'Trigonometry'];
const BIOLOGY = ['Cell structure and division', 'Biomolecules', 'Plant physiology', 'Human physiology',
  'Reproduction', 'Genetics', 'Molecular basis of inheritance', 'Evolution', 'Human health and disease',
  'Biotechnology', 'Ecology', 'Diversity of living organisms'];

export const EXAMS = {
  jee: { label: 'JEE', subjects: { physics: ['Physics', PHYSICS], chemistry: ['Chemistry', CHEMISTRY], mathematics: ['Maths', MATHS] } },
  neet: { label: 'NEET', subjects: { physics: ['Physics', PHYSICS], chemistry: ['Chemistry', CHEMISTRY], biology: ['Biology', BIOLOGY] } },
};
