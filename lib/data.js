// Sample data only. Real logging replaces this file.
export const DOMAINS = [
  {
    id: 'activity', name: 'Activity', color: '#8f74ff', glow: '#4b2fd6',
    value: '3h 12m', note: 'on screens today', progress: 0.64,
  },
  {
    id: 'cardio', name: 'Cardio', color: '#ff6b8a', glow: '#c42152',
    value: '2.4 km', note: 'run and walk', progress: 0.48,
  },
  {
    id: 'gym', name: 'Gym', color: '#b9ee4f', glow: '#4f8a12',
    value: '9 sets', note: 'push day', progress: 0.6,
  },
  {
    id: 'calories', name: 'Calories', color: '#ffb454', glow: '#c2620a',
    value: '1,240', note: 'kcal eaten', progress: 0.56,
  },
];

// Start and end hour of each sample block on the day dial.
export const BLOCKS = [
  { id: 'gym', from: 7, to: 8.2 },
  { id: 'calories', from: 9, to: 9.6 },
  { id: 'activity', from: 10.5, to: 13.2 },
  { id: 'cardio', from: 17, to: 17.8 },
];

