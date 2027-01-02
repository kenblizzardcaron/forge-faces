// Every screen in wger-unofficial.md: how to reach it, what it shows and what each button does there.
// keys: A or L taps, HA or HL holds, K phone saved it, a number waits seconds. Each action is [label, screen after].
// test/wger-guide.test.js plays them all on the face; tools/guide-pictures.js draws them.
const GYM = ['BENCH 5x5 225 3:00', 'SQUAT 5x5 275 3:00'];
const LIFT = /^225  5$/, REST = /^ [23]\d\d  $/, PAUSED = /^ PAUSE$/, END = /^ End  $/, DONE = /^ donE $/, NAME = /^ bEnCH$/;
// The number being fixed blinks.
const REPS = /^225  [5 ]$/, WEIGHT = /^(225|   )  5$/;
module.exports = [
  { id: 'start', title: 'Ready to go', sub: 'Your first exercise is up.', lines: GYM, keys: [], screen: NAME,
    L: ['Pick a different exercise', /^ SQUAT$/], A: ['START', LIFT] },
  { id: 'lift', title: 'Work', sub: '225 lb. 5 reps. Set 2.', lines: GYM, keys: ['A', 3, 'A', 3, 'A'], screen: LIFT,
    L: ['Pause', PAUSED], HL: ['Finish early', END], A: ['SET DONE', REST], HA: ['Fix last set', LIFT] },
  { id: 'rest', title: 'Rest', sub: 'Counts down. Beeps when it\'s time to work.', lines: GYM, keys: ['A', 3, 'A', 4], screen: REST,
    L: ['Pause', PAUSED], HL: ['Finish early', END], A: ['Skip the rest', LIFT], HA: ['Fix last set', LIFT] },
  { id: 'pause', title: 'Paused', sub: 'The clock is stopped.', lines: GYM, keys: ['A', 3, 'A', 4, 'L'], screen: PAUSED,
    L: ['Keep going', REST], HL: ['Finish early', END], A: ['Keep going', REST], HA: ['Fix last set', LIFT] },
  { id: 'fix', title: 'Missed a rep?', sub: 'Hold ALARM to get here. The reps blink.', lines: GYM, keys: ['A', 3, 'A', 4, 'HA'], screen: REPS,
    L: ['1 rep less', /^225  4$/], HL: ['1 rep more', /^225  6$/], A: ['Save, then weight', WEIGHT] },
  { id: 'weight', title: 'Wrong weight?', sub: 'Comes after the reps. The weight blinks.', lines: GYM, keys: ['A', 3, 'A', 4, 'HA', 'A', 1], screen: WEIGHT,
    L: ['5 lb less', /^220  5$/], HL: ['5 lb more', /^230  5$/], A: ['Save it', REST], HA: ['Back to the reps', REPS] },
  { id: 'end', title: 'Finish early?', sub: 'Hold LIGHT to get here.', lines: GYM, keys: ['A', 3, 'A', 4, 'HL'], screen: END,
    L: ['No, keep going', REST], A: ['Yes, I\'m done', DONE] },
  { id: 'done', title: 'Workout done', sub: 'Now tap Sync watch on your phone.', lines: ['BENCH 1x5 225'], keys: ['A', 3, 'A', 3], screen: DONE,
    A: ['Back to the start', NAME], HA: ['Fix last set', LIFT] },
  { id: 'saved', title: 'Logged', sub: 'Your phone has the workout.', lines: ['BENCH 1x5 225'], keys: ['A', 3, 'A', 3, 'K'], screen: /^ SAVEd$/,
    A: ['Back to the start', NAME] },
  { id: 'amrap', title: 'Max-rep set (AMRAP)', sub: 'After the set it asks how many you got.', lines: ['BENCH 1x10+ 135', 'SQUAT 5x5 275'], keys: ['A', 3, 'A', 3], screen: /^135 (10|  )$/,
    L: ['1 rep more', /^135 11$/], HL: ['1 rep less', /^135  9$/], A: ['Save it', /^ 1\d\d  $/] },
  { id: 'timed', title: 'Timed set', sub: 'Planks and holds. Sets and rests run by themselves.', lines: ['PLANK 3x30s 15s'], keys: ['A', 1, 'A', 7], screen: /^ 02\d  $/,
    L: ['Pause', PAUSED], HL: ['Finish early', END], A: ['Stop the set now', /^ 01\d  $/] },
  { id: 'auto', title: 'Hands-free', sub: 'Work time left, and your reps on the right.', lines: ['=A', 'PUSH 3x10 1:00'], keys: ['A', 8], screen: /^ 02\d10$/,
    L: ['Pause', PAUSED], HL: ['Finish early', END], A: ['Done early, rest now', /^ (100|059)10$/] },
  { id: 'free', title: 'No workout loaded', sub: 'It still counts sets and times your rest.', lines: [], keys: [], screen: /^ FrEE $/,
    L: ['Change rest time', /^ 200  $/], HL: ['Sets back to 0', /^ FrEE $/], A: ['Set done, rest', /^ 130  $/] },
];
