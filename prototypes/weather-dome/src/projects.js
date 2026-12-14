export const weatherMeta = {
  clear: {
    name: 'Clear',
    glyph: '☀',
    note: 'The work, in full sun.',
    temp: '18°C',
    wind: '4 km/h SW',
    precip: '0 mm',
    visibility: '24 km',
    spoken: 'Clear. 18 degrees. Wind 4 kilometres per hour.',
  },
  rain: {
    name: 'Rain',
    glyph: '☂',
    note: 'Experiments, mid-shower.',
    temp: '12°C',
    wind: '14 km/h W',
    precip: '8 mm',
    visibility: '9 km',
    spoken: 'Rain. 12 degrees. Wind 14 kilometres per hour.',
  },
  snow: {
    name: 'Snow',
    glyph: '❄',
    note: 'Notes from the quiet.',
    temp: '−3°C',
    wind: '6 km/h N',
    precip: '4 cm',
    visibility: '6 km',
    spoken: 'Snow. Minus 3 degrees. Wind 6 kilometres per hour.',
  },
  storm: {
    name: 'Storm',
    glyph: 'ϟ',
    note: 'The lab, under pressure.',
    temp: '9°C',
    wind: '42 km/h SW',
    precip: '22 mm',
    visibility: '3 km',
    spoken: 'Storm. 9 degrees. Wind 42 kilometres per hour.',
  },
};

export const weatherOrder = ['clear', 'rain', 'snow', 'storm'];

const rawProjects = [
  {
    id: 'meridian',
    title: 'Meridian',
    weather: 'clear',
    year: '2026',
    blurb: 'A wayfinding system for a coastal observatory, built around the path of the sun.',
    tags: ['Identity', 'Wayfinding', 'Signage'],
    link: '#meridian',
  },
  {
    id: 'sunroom',
    title: 'Sunroom',
    weather: 'clear',
    year: '2025',
    blurb: 'A booking product for quiet workspaces, with a calendar that reads like a window.',
    tags: ['Product', 'Design system', 'Web'],
    link: '#sunroom',
  },
  {
    id: 'low-pressure',
    title: 'Low Pressure',
    weather: 'rain',
    year: '2026',
    blurb: 'A weather-aware journal that notices the sky before you do.',
    tags: ['Product', 'Motion', 'iOS'],
    link: '#low-pressure',
  },
  {
    id: 'field-notes',
    title: 'Field Notes',
    weather: 'rain',
    year: '2025',
    blurb: 'An editorial archive for a landscape studio, indexed by storm, season, and soil.',
    tags: ['Editorial', 'CMS', 'Web'],
    link: '#field-notes',
  },
  {
    id: 'snowline',
    title: 'Snowline',
    weather: 'snow',
    year: '2026',
    blurb: 'A climate data story that follows the snow line up a mountain range.',
    tags: ['Data', 'Storytelling', 'WebGL'],
    link: '#snowline',
  },
  {
    id: 'hush',
    title: 'Hush',
    weather: 'snow',
    year: '2024',
    blurb: 'A sound library for winter films, recorded in the hour before the plows arrive.',
    tags: ['Sound', 'Interface', 'Archive'],
    link: '#hush',
  },
  {
    id: 'storm-cell',
    title: 'Storm Cell',
    weather: 'storm',
    year: '2026',
    blurb: 'A real-time incident map for field teams working through the worst of it.',
    tags: ['Data', 'Engineering', 'Realtime'],
    link: '#storm-cell',
  },
  {
    id: 'the-lab',
    title: 'The Lab',
    weather: 'storm',
    year: '2025',
    blurb: 'A shelf of agentic experiments, each one a small weather system of its own.',
    tags: ['AI', 'Prototypes', 'Research'],
    link: '#the-lab',
  },
];

export const projects = rawProjects.map((project, index) => ({
  ...project,
  number: String(index + 1).padStart(2, '0'),
}));

export function projectsByWeather(weather) {
  return projects.filter((project) => project.weather === weather);
}

export function getProject(id) {
  return projects.find((project) => project.id === id) ?? null;
}
