const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
// Edit doctor days and times here AND in the matching cards in index.html.
const DOCTORS = {
  dibyen:   { days: [1,3,5], start: '20:00', end: '21:30' },
  indranil: { days: [3],     start: '19:00', end: '20:00' },
  abhijeet: { days: [2,4,6], start: '20:00', end: '21:00' },
  rupali:   { days: [2,6],   start: '19:00', end: '20:00' }
};
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
// Current date and time in Kolkata, whatever the visitor's time zone is.
const now = () => {
  const s = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' });
  return { date: s.slice(0,10), time: s.slice(11,16) };
};
const weekday = d => new Date(d + 'T12:00:00Z').getUTCDay();
const mins = t => +t.slice(0,2) * 60 + +t.slice(3);
const clock = m => `${(Math.floor(m/60) % 12) || 12}:${String(m%60).padStart(2,'0')} ${m >= 720 ? 'PM' : 'AM'}`;
const today = weekday(now().date);

function showDay(day) {
  $$('.week button').forEach((b,i) => b.setAttribute('aria-pressed', i === day));
  $('#daylist').replaceChildren(...$$('.card').filter(c => c.dataset.days.split(',').includes(String(day))).map(c => {
    const li = document.createElement('li');
    const name = document.createElement('span'), time = document.createElement('span');
    name.textContent = c.querySelector('h3').textContent;
    time.textContent = c.querySelectorAll('dd')[1].textContent;
    li.append(name, time);
    return li;
  }));
}
DAYS.forEach((d,i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = d; b.onclick = () => showDay(i);
  $('.week').append(b);
});
showDay(today);
$$('.card').forEach(c => c.querySelector('.today').hidden = !c.dataset.days.split(',').includes(String(today)));

const menu = $('.menu'), links = $('#links');
const setMenu = open => { links.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
menu.onclick = () => setMenu(!links.classList.contains('open'));
links.onclick = e => { if (e.target.closest('a')) setMenu(false); };

const form = $('#form'), f = form.elements;
f.date.min = now().date;
function pickDoctor() {
  const d = DOCTORS[f.doctor.value];
  f.time.length = 0;
  f.time.add(new Option(d ? 'Choose a time' : 'Choose a doctor first', ''));
  if (!d) { $('#hint').textContent = 'Choose a doctor to see consulting days.'; return; }
  for (let m = mins(d.start); m < mins(d.end); m += 15) f.time.add(new Option(clock(m), clock(m)));
  $('#hint').textContent = `Available days: ${d.days.map(i => DAYS[i]).join(', ')}. Times are preferences, not confirmed slots.`;
}
f.doctor.onchange = pickDoctor;
$$('[data-pick]').forEach(a => a.onclick = () => { f.doctor.value = a.dataset.pick; pickDoctor(); });
form.oninput = () => { $('#error').textContent = ''; $('#sent').hidden = true; };

form.onsubmit = e => {
  e.preventDefault();
  const d = DOCTORS[f.doctor.value], name = f.patient.value.trim(), t = now();
  const mobile = f.mobile.value.replace(/[\s-]/g,'').replace(/^(\+91|91(?=\d{10}$)|0)/,'');
  const fail = (field, msg) => { $('#error').textContent = msg; field.focus(); };
  if (!d) return fail(f.doctor, 'Choose a doctor.');
  if (!name) return fail(f.patient, 'Enter the patient’s name.');
  if (!/^[6-9]\d{9}$/.test(mobile)) return fail(f.mobile, 'Enter a valid 10-digit Indian mobile number.');
  const date = f.date.value;
  if (!date || date < t.date) return fail(f.date, 'Choose today or a later date.');
  if (!d.days.includes(weekday(date))) return fail(f.date, 'This doctor does not consult on that day. Please see the available days above.');
  if (!f.time.value) return fail(f.time, 'Choose a preferred time.');
  const [clockPart, half] = f.time.value.split(' '), [h, m] = clockPart.split(':').map(Number);
  if (date === t.date && ((h % 12) + (half === 'PM' ? 12 : 0)) * 60 + m <= mins(t.time))
    return fail(f.time, 'That time has passed. Choose a later time or date.');
  const message = [
    "Hello, I would like to request an appointment at Medicine Mart's Doctors Chamber.", '',
    `Doctor: ${f.doctor.selectedOptions[0].text}`,
    `Patient name: ${name}`,
    `Mobile: ${mobile}`,
    `Date: ${date.split('-').reverse().join('/')} (${DAYS[weekday(date)]})`,
    `Preferred time: ${f.time.value}`, '',
    'Please let me know if this is available.'
  ].join('\n');
  const url = 'https://wa.me/919874703194?text=' + encodeURIComponent(message);
  $('#wa').href = url;
  $('#sent').hidden = false;
  window.open(url, '_blank', 'noopener');
};
$('#year').textContent = now().date.slice(0,4);
