export const projects = [
  {
    id: 'aperture',
    no: '01',
    title: 'Aperture',
    year: '2026',
    discipline: 'Product / AI',
    blurb:
      'A product surface for a camera that reads the room. Interface, motion, and a little machine vision.',
    tags: ['Product', 'AI', 'Interface'],
    accent: '#b3402e',
  },
  {
    id: 'northline',
    no: '02',
    title: 'Northline',
    year: '2026',
    discipline: 'Platform',
    blurb:
      'A platform for field teams who work without a signal. Offline-first, map-first, calm.',
    tags: ['Platform', 'Offline', 'Maps'],
    accent: '#2f5d50',
  },
  {
    id: 'halcyon',
    no: '03',
    title: 'Halcyon',
    year: '2025',
    discipline: 'Brand / Web',
    blurb:
      'A brand and site for a small studio with a long memory. Type, light, and a slow reveal.',
    tags: ['Brand', 'WebGL', 'Identity'],
    accent: '#c58b3a',
  },
  {
    id: 'fieldwork',
    no: '04',
    title: 'Fieldwork',
    year: '2025',
    discipline: 'Editorial',
    blurb:
      'An editorial system for a research practice. Notes, plates, and a search that behaves.',
    tags: ['Editorial', 'CMS', 'Search'],
    accent: '#3a4f7a',
  },
  {
    id: 'relay',
    no: '05',
    title: 'Relay',
    year: '2024',
    discipline: 'Tooling',
    blurb:
      'A developer tool for handing work between agents. Legible state, small surface.',
    tags: ['Tooling', 'DX', 'Agents'],
    accent: '#7a3a5e',
  },
  {
    id: 'monument',
    no: '06',
    title: 'Monument',
    year: '2024',
    discipline: 'Archive',
    blurb:
      'An archive of a building that no longer exists. Photogrammetry, memory, and a browser.',
    tags: ['Archive', '3D', 'Memory'],
    accent: '#5a5a4a',
  },
];

export const studies = {
  runner: {
    id: 'runner',
    no: 'S1',
    title: 'The Runner',
    year: '2026',
    discipline: 'Motion study',
    blurb:
      'Twenty-four frames of a figure in stride. A study in loops, weight, and the persistence of vision.',
    tags: ['Motion', '24 frames', 'Study'],
    accent: '#b08d57',
  },
  word: {
    id: 'word',
    no: 'S2',
    title: 'The Word',
    year: '2026',
    discipline: 'Type in motion',
    blurb:
      'Twenty-four frames that assemble a word. A reminder that reading is a sequence, not a still.',
    tags: ['Type', 'Sequence', 'Study'],
    accent: '#b08d57',
  },
};

export function getProject(id) {
  return projects.find((project) => project.id === id);
}
