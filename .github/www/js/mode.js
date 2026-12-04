const GAME_MODES = [
  {
    id: 'chase',
    name: 'Daily chase',
    title: 'Chase 24 in 2 overs',
    desc: 'High-pressure finish! Chase 24 runs in 12 balls against tight bowling.',
    overs: 2,
    target: 24,
    cta: 'Start Daily Chase'
  },
  {
    id: 'match',
    name: 'Match',
    title: '4 overs a side',
    desc: 'Bat and bowl against the computer. Mirror your real-life shots on camera.',
    overs: 4,
    target: null,
    cta: 'Start 4-Over Match'
  },
  {
    id: 'nets',
    name: 'Nets',
    title: 'Guided Nets & Coach',
    desc: 'Unlimited practice with live shot coaching, timing tips, and structured drills.',
    overs: 999,
    target: null,
    cta: 'Enter Practice Nets'
  },
  {
    id: 't20',
    name: 'T20 Match',
    title: '20 overs a side',
    desc: 'Fast-paced T20 showdown. Build partnerships and clear the ropes in death overs.',
    overs: 20,
    target: null,
    cta: 'Start T20 Match'
  },
  {
    id: 'odi',
    name: 'ODI Match',
    title: '50 overs a side',
    desc: 'Full One-Day International format. Test your stamina, shot selection, and pacing.',
    overs: 50,
    target: null,
    cta: 'Start ODI Match'
  },
  {
    id: 'custom',
    name: 'Custom',
    title: 'Custom Overs Match',
    desc: 'Choose any number of overs from 1 to 50 and test your batting skills.',
    overs: 5,
    target: null,
    cta: 'Start Custom Match'
  }
];

const DIFFICULTY_SPEED = {
  Easy: 0.24,
  Medium: 0.31,
  Hard: 0.38,
  Legend: 0.45
};