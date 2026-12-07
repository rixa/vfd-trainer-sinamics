// Smoke test VFD Trainer SINAMICS V20 (jsdom) — node test-vfd.js
const fs = require('fs');
const { JSDOM } = require('/home/hatch/workspace/.tools/jsdomtest/node_modules/jsdom');

const html = fs.readFileSync('/home/hatch/workspace/vfd-trainer-sinamics/index.html', 'utf8');
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS: ' + name); }
  else { fail++; console.log('  FAIL: ' + name + (extra ? ' — ' + extra : '')); }
}

check('no external <script src> (single file, light)', !/<script[^>]+src\s*=/i.test(html));
check('no Three.js reference', !/three\.js/i.test(html));
check('disclaimer bukan software resmi Siemens', html.includes('Bukan software resmi Siemens'));
check('all 3 tabs present', ['tab-introduction', 'tab-simulasi', 'tab-parameter'].every(id => html.includes('id="' + id + '"')));
['P1080', 'P1082', 'P1120', 'P1121', 'P0304', 'P0305', 'P0307', 'P0310', 'P0311'].forEach(p => check('parameter ' + p + ' present', html.includes(p)));
check('fault codes F0001/F0002 present', html.includes('F0001') && html.includes('F0002'));

const dom = new JSDOM(html, { url: 'https://rixa.github.io/vfd-trainer-sinamics/', runScripts: 'dangerously', pretendToBeVisual: true });
const window = dom.window, document = window.document;
const ev = code => window.eval(code);

console.log('== Tabs: Introduction (rename dari Belajar) ==');
check('no "Belajar" text anywhere in DOM', !/belajar/i.test(document.body.textContent));
check('tabs exactly Introduction / Simulasi / Parameter in order', (() => {
  const labels = [...document.querySelectorAll('nav button')].map(b => b.textContent.trim());
  return labels.length === 3 && labels[0].includes('Introduction') && labels[1].includes('Simulasi') && labels[2].includes('Parameter');
})(), [...document.querySelectorAll('nav button')].map(b => b.textContent.trim()).join(' | '));
check('default tab is Introduction (button + section active)', (() => {
  const btn = document.querySelector('nav button.active');
  const sec = document.querySelector('section.tab.active');
  return btn && btn.dataset.tab === 'introduction' && sec && sec.id === 'tab-introduction';
})());
ev("showTab('simulasi')"); ev("showTab('introduction')");
check('tab switching back to Introduction works', document.querySelector('section.tab.active').id === 'tab-introduction');

console.log('== RPM formula (motor 4 kutub) ==');
check('50 Hz -> 1500 rpm', ev('syncRPM(50)') === 1500, 'got ' + ev('syncRPM(50)'));
check('25 Hz -> 750 rpm', ev('syncRPM(25)') === 750);
check('0 Hz -> 0 rpm', ev('syncRPM(0)') === 0);

console.log('== Clamp frekuensi oleh P1082 ==');
ev('resetSim()');
check('setpoint 50 Hz di-cap ke 40 Hz saat P1082=40', (() => { ev('P.P1082=40'); ev('setFreq(50)'); return ev('sim.fSet') === 40; })(), 'fSet=' + ev('sim.fSet'));
ev('resetSim()');

console.log('== Ramp accel/decel (tidak loncat) ==');
ev('resetSim()'); ev('P.P1120=10'); ev('setFreq(50)'); ev('pressRun()');
ev('vfdTick(0.1)');
check('setelah 0,1 dtk fOut kecil (0,5 Hz), bukan 50', Math.abs(ev('sim.fOut') - 0.5) < 0.01, 'fOut=' + ev('sim.fOut'));
for (let i = 0; i < 100; i++) ev('vfdTick(0.1)');
check('setelah ~10 dtk fOut mencapai 50 Hz', Math.abs(ev('sim.fOut') - 50) < 0.6, 'fOut=' + ev('sim.fOut'));
check('RPM tampil 1500', document.getElementById('mRpm').textContent === '1500', document.getElementById('mRpm').textContent);
ev('pressStop()');
ev('vfdTick(0.1)');
check('STOP mulai decel pelan (fOut masih > 49 Hz)', ev('sim.fOut') > 49, 'fOut=' + ev('sim.fOut'));

console.log('== Trip F0001 overload (beban 100%, 10 Hz) ==');
ev('resetSim()'); ev('setLoad(100)'); ev('setFreq(10)'); ev('pressRun()');
let tripped = false;
for (let i = 0; i < 200; i++) { ev('vfdTick(0.1)'); if (ev('sim.fault') === 'F0001') { tripped = true; break; } }
check('F0001 trip setelah beban berat di frekuensi rendah', tripped, 'fault=' + ev('sim.fault'));
check('status tampil FAULT', document.getElementById('simStatus').textContent.includes('FAULT'));
ev('pressReset()');
check('RESET membersihkan fault', ev('sim.fault') === null);

console.log('== Trip F0002 overvoltage (decel 1 dtk dari 50 Hz) ==');
ev('resetSim()'); ev('P.P1121=1'); ev('setFreq(50)'); ev('pressRun()');
for (let i = 0; i < 120; i++) ev('vfdTick(0.1)');
check('motor sudah di 50 Hz', ev('sim.fOut') > 49, 'fOut=' + ev('sim.fOut'));
ev('pressStop()');
check('STOP cepat -> F0002', ev('sim.fault') === 'F0002', 'fault=' + ev('sim.fault'));
ev('pressReset()');

console.log('== Beban normal tidak trip ==');
ev('resetSim()'); ev('setLoad(50)'); ev('setFreq(25)'); ev('pressRun()');
for (let i = 0; i < 150; i++) ev('vfdTick(0.1)');
check('beban 50% / 25 Hz jalan normal tanpa fault', ev('sim.fault') === null && ev('sim.running') === true, 'fault=' + ev('sim.fault'));

console.log('== Preset ==');
ev('applyPreset("pompa")');
check('preset Pompa: 45 Hz, beban 60%', ev('sim.fSet') === 45 && ev('sim.load') === 60, 'fSet=' + ev('sim.fSet') + ' load=' + ev('sim.load'));
ev('applyPreset("kipas")');
check('preset Kipas: 50 Hz, beban 40%', ev('sim.fSet') === 50 && ev('sim.load') === 40);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
