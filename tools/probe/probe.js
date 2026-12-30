// probe: throwaway face that checks the databank, memory, speed, colon and Bluetooth on a real watch.
// Never shipped or listed; upload probe.min.js, the built copy of this file.
const subscribe = E_A_SHORT + E_L_SHORT + E_BLE_RX + E_BLE_CONNECT + E_BLE_DISCONNECT + E_CLOCK_SECOND;
var LINE = 'A SQUAT 5x5 225 3:00';
var page = 1, colon = false, rxCount = 0, workouts = [], ms = 0;

// Ten exercises of five [5, 225] sets: one workout held in memory.
function makeWorkout() {
  var ex = [];
  for (var e = 0; e < 10; e++) {
    var sets = [];
    for (var s = 0; s < 5; s++) sets.push([5, 225]);
    ex.push(sets);
  }
  return ex;
}

// Builds ten 20-character lines and parses each token; returns the milliseconds taken.
function timeLines() {
  var t0 = new Date().getTime(), sum = 0;
  for (var i = 0; i < 10; i++) {
    var line = '';
    while (line.length < 20) line += '12.5 ';
    var parts = line.split(' ');
    for (var j = 0; j < parts.length; j++) if (parts[j]) sum += parseFloat(parts[j]);
  }
  return new Date().getTime() - t0;
}

function show() {
  Ollee.drawDay(' ' + page);
  Ollee.drawColon(colon);
  Ollee.drawLap(page === 4 && Ollee.connected());
  if (page === 1) {
    var s = Ollee.databank(0) || '';
    Ollee.drawMain(s === LINE ? ' OK 20' : 'no' + ('    ' + s.length).slice(-4));
  } else if (page === 2) Ollee.drawMain(String(workouts.length));
  else if (page === 3) Ollee.drawMain(String(ms));
  else Ollee.drawMain(String(rxCount));
}

function enter() { show(); }
function exit() {}

function l_short() {
  page = page % 4 + 1;
  if (page === 3) ms = timeLines();
  show();
}

function a_short() {
  if (page === 2) workouts.push(makeWorkout());
  if (page === 3) ms = timeLines();
  show();
}

function ble_rx(data) {
  rxCount++;
  Ollee.send('echo:' + data);
  show();
}

function ble_connect() { show(); }
function ble_disconnect() { show(); }

function clock_second() {
  colon = !colon;
  Ollee.drawColon(colon);
}
