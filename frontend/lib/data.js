// Sample data only. Real logging replaces this file.
export const DOMAINS = [
  {
    id: 'activity', name: 'Activity', color: '#8f74ff', glow: '#4b2fd6',
    value: '3h 12m', note: 'on screens today', progress: 0.64,
    week: [4.1, 5.3, 2.8, 6.0, 3.9, 4.4, 3.2], unit: 'h',
    ring: 'of your 5h screen limit',
    stats: [
      ['Phone', '1h 05m', 'Mostly Instagram and YouTube'],
      ['Laptop', '2h 07m', 'Coding and browser'],
      ['Longest sitting', '48m', 'A short walk would break it up'],
      ['Pickups', '37', 'About one every 25 minutes'],
      ['First look', '7:12', 'Phone checked soon after waking'],
      ['Focus time', '1h 40m', 'Longest stretch without switching'],
    ],
  },
  {
    id: 'cardio', name: 'Cardio', color: '#ff6b8a', glow: '#c42152',
    value: '2.4 km', note: 'run and walk', progress: 0.48,
    week: [3.1, 0, 5.2, 2.0, 4.6, 6.1, 2.4], unit: ' km',
    ring: 'of your 5 km goal',
    stats: [
      ['Steps', '4,310', 'Goal is 8,000'],
      ['Distance', '2.4 km', '2.6 km left to your goal'],
      ['Calories', '168 kcal', 'Estimated from distance'],
      ['Walking', '18m', 'Time spent walking'],
      ['Running', '4m', 'Time spent running'],
      ['Pace', '9:10', 'Minutes per kilometre'],
    ],
  },
  {
    id: 'gym', name: 'Gym', color: '#b9ee4f', glow: '#4f8a12',
    value: '9 sets', note: 'push day', progress: 0.6,
    week: [12, 0, 15, 14, 0, 16, 9], unit: ' sets',
    ring: 'of 15 planned sets',
    stats: [
      ['Bench press', '4 × 8', '40 kg'],
      ['Shoulder press', '3 × 10', '14 kg each hand'],
      ['Triceps', '2 × 12', '3 sets still to go'],
      ['Volume', '2,400 kg', 'Weight times reps today'],
      ['Time', '52m', 'Including rest'],
      ['Best lift', '45 kg', 'Bench press, last Saturday'],
    ],
  },
  {
    id: 'calories', name: 'Calories', color: '#ffb454', glow: '#c2620a',
    value: '1,240', note: 'kcal eaten', progress: 0.56,
    week: [2100, 1950, 2400, 1800, 2250, 2600, 1240], unit: ' kcal',
    ring: 'of your 2,200 kcal budget',
    stats: [
      ['Protein', '62 g', 'Goal is 110 g'],
      ['Carbs', '148 g', 'Goal is 260 g'],
      ['Fat', '41 g', 'Goal is 70 g'],
      ['Water', '1.5 L', '1 L left to your goal'],
      ['Breakfast', '430 kcal', 'Oats, milk and a banana'],
      ['Lunch', '810 kcal', 'Rice, dal and vegetables'],
    ],
  },
];

// Start and end hour of each sample block on the day dial.
export const BLOCKS = [
  { id: 'gym', from: 7, to: 8.2 },
  { id: 'calories', from: 9, to: 9.6 },
  { id: 'activity', from: 10.5, to: 13.2 },
  { id: 'cardio', from: 17, to: 17.8 },
];

export const RESCUE = [
  { label: '10 min walk', color: '#ff6b8a', size: 112 },
  { label: '20 push-ups', color: '#b9ee4f', size: 100 },
  { label: 'Drink water', color: '#3ce0d0', size: 92 },
  { label: 'Phone away 30 min', color: '#8f74ff', size: 124 },
  { label: 'Protein snack', color: '#ffb454', size: 104 },
];
