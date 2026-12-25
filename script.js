const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const OPEN_HOUR = 8;
const CLOSE_HOUR = 21;

/* Шапка та мобільне меню */
const header = $('#header');
const nav = $('#nav');
const burger = $('#burger');

const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
}
burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); burger.focus(); }
});
document.addEventListener('click', (e) => { if (!header.contains(e.target)) setMenu(false); });

/* Час у Дніпрі (не залежить від часового поясу відвідувача) */
function kyivNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute)
  };
}

/* Відчинено / зачинено */
function updateStatus() {
  const { minutes } = kyivNow();
  const open = minutes >= OPEN_HOUR * 60 && minutes < CLOSE_HOUR * 60;
  $('#status').classList.toggle('is-open', open);
  $('#statusText').textContent = open
    ? 'Зараз відчинено · до 21:00'
    : `Зараз зачинено · відчинимось ${minutes < OPEN_HOUR * 60 ? 'сьогодні' : 'завтра'} о 08:00`;
}
updateStatus();
setInterval(updateStatus, 60000);

/* Перегляд фото */
const photos = $$('.gallery img');
const lightbox = $('#lightbox');
let current = 0;

function show(i) {
  current = (i + photos.length) % photos.length;
  $('#lbImg').src = photos[current].getAttribute('src');
  $('#lbImg').alt = photos[current].alt;
}
$$('.gallery .g').forEach((button, i) => button.addEventListener('click', () => { show(i); lightbox.showModal(); }));
$('#lbClose').addEventListener('click', () => lightbox.close());
$('#lbPrev').addEventListener('click', () => show(current - 1));
$('#lbNext').addEventListener('click', () => show(current + 1));
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
lightbox.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') show(current - 1);
  if (e.key === 'ArrowRight') show(current + 1);
});

/* Бронювання */
const form = $('#form');
const fields = ['name', 'phone', 'date', 'time'].map((id) => document.getElementById(id));
const [nameInput, phoneInput, dateInput, timeSelect] = fields;

function addDays(date, days) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/* Для сьогоднішньої дати показуємо лише час щонайменше за 30 хвилин */
function freeSlots(date) {
  const now = kyivNow();
  const slots = [];
  for (let m = OPEN_HOUR * 60; m <= (CLOSE_HOUR - 1) * 60; m += 30) {
    if (date === now.date && m < now.minutes + 30) continue;
    slots.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  }
  return slots;
}

function fillTimes() {
  const chosen = timeSelect.value;
  const slots = freeSlots(dateInput.value);
  timeSelect.replaceChildren(new Option(slots.length ? 'Оберіть' : 'Немає вільного часу', ''), ...slots.map((s) => new Option(s, s)));
  if (slots.includes(chosen)) timeSelect.value = chosen;
}

function setupDates() {
  const today = kyivNow().date;
  dateInput.min = today;
  dateInput.max = addDays(today, 60);
  dateInput.value = freeSlots(today).length ? today : addDays(today, 1);
  fillTimes();
}
setupDates();
dateInput.addEventListener('change', fillTimes);

/* Приймаємо 0XXXXXXXXX або +380XXXXXXXXX з пробілами, дужками й дефісами */
const isPhone = (value) => /^[+\d\s()-]+$/.test(value) && /^(38)?0\d{9}$/.test(value.replace(/\D/g, ''));

function errorFor(input) {
  const value = input.value.trim();
  if (input === nameInput) return value.length >= 2 ? '' : 'Вкажіть ім’я (щонайменше 2 літери)';
  if (input === phoneInput) return isPhone(value) ? '' : 'Введіть номер у форматі +38 (0XX) XXX-XX-XX';
  if (input === dateInput) return value && value >= dateInput.min && value <= dateInput.max ? '' : 'Оберіть дату в межах 60 днів';
  return freeSlots(dateInput.value).includes(value) ? '' : 'Оберіть час';
}

function validate(input) {
  const message = errorFor(input);
  input.setAttribute('aria-invalid', Boolean(message));
  document.getElementById(`${input.id}-err`).textContent = message;
  return !message;
}

fields.forEach((input) => {
  const recheck = () => { if (input.getAttribute('aria-invalid') === 'true') validate(input); };
  input.addEventListener('input', recheck);
  input.addEventListener('change', recheck);
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const invalid = fields.filter((input) => !validate(input));
  if (invalid.length) { invalid[0].focus(); return; }

  const date = new Date(`${dateInput.value}T12:00:00`).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
  $('#successText').textContent = `${nameInput.value.trim()}, столик на ${date} о ${timeSelect.value} (гостей: ${$('#guests').value}) прийнято. Це демо, тому дзвінка не буде.`;
  form.hidden = true;
  $('#success').hidden = false;
  $('#success').focus();
});

$('#again').addEventListener('click', () => {
  form.reset();
  fields.forEach((input) => {
    input.removeAttribute('aria-invalid');
    document.getElementById(`${input.id}-err`).textContent = '';
  });
  setupDates();
  $('#success').hidden = true;
  form.hidden = false;
  nameInput.focus();
});

/* Поява блоків */
const reveals = $$('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -60px' });
  reveals.forEach((el) => observer.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('is-visible'));
}
