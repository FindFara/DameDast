const root = document.documentElement;
const themeButtons = [...document.querySelectorAll('button[data-theme-choice]')];
const themeToggle = document.querySelector('.theme-toggle');
function applyTheme(value, persist = false) {
    const theme = value === 'dark-glass' ? value : 'light-glass';
    const dark = theme === 'dark-glass';
    root.dataset.palette = theme;
    root.dataset.theme = dark ? 'dark' : 'light';
    root.style.colorScheme = dark ? 'dark' : 'light';
    themeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme)));
    themeToggle.setAttribute('aria-label', dark ? 'فعال کردن تم روشن' : 'فعال کردن تم تیره');
    themeToggle.querySelector('use').setAttribute('href', dark ? '#i-sun' : '#i-moon');
    document.querySelector('meta[name="theme-color"]').content = dark ? '#071523' : '#E8F4FF';
    if (persist) { try { localStorage.setItem('damdast-theme', theme); } catch {} }
}
applyTheme(root.dataset.palette);
themeToggle.hidden = false;
themeToggle.addEventListener('click', () => applyTheme(root.dataset.palette === 'dark-glass' ? 'light-glass' : 'dark-glass', true));
themeButtons.forEach(button => button.addEventListener('click', () => applyTheme(button.dataset.themeChoice, true)));
window.addEventListener('storage', event => { if (event.key === 'damdast-theme') applyTheme(event.newValue); });

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#site-navigation');
function closeMenu() { menuButton.setAttribute('aria-expanded', 'false'); menuButton.setAttribute('aria-label', 'باز کردن منو'); navigation.classList.remove('is-open'); }
menuButton.hidden = false;
menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
    navigation.classList.toggle('is-open', open);
});
navigation.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('click', event => { if (!event.target.closest('.site-header')) closeMenu(); });
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') { closeMenu(); menuButton.focus(); }
});

const tabs = [...document.querySelectorAll('[data-demo-tab]')];
function selectTab(tab, focus = false) {
    tabs.forEach(button => {
        const active = button === tab;
        button.setAttribute('aria-selected', String(active));
        button.tabIndex = active ? 0 : -1;
        document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
    });
    if (focus) tab.focus();
}
tabs.forEach(tab => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', event => {
        let index = tabs.indexOf(tab);
        if (event.key === 'Home') index = 0;
        else if (event.key === 'End') index = tabs.length - 1;
        else if (event.key === 'ArrowLeft') index = (index + 1) % tabs.length;
        else if (event.key === 'ArrowRight') index = (index + tabs.length - 1) % tabs.length;
        else return;
        event.preventDefault(); selectTab(tabs[index], true);
    });
});

const tasks = [...document.querySelectorAll('[data-demo-task]')];
const persian = value => new Intl.NumberFormat('fa-IR', { useGrouping: false }).format(value);
function updateTasks() { document.getElementById('task-progress').textContent = `${persian(tasks.filter(input => input.checked).length)} از ${persian(tasks.length)}`; }
tasks.forEach(input => input.addEventListener('change', updateTasks));
updateTasks();
const notes = [
    ['یه ایده برای فردا', 'امروز فقط قدم اول رو بردار.'],
    ['یادم بمونه', 'آخر هفته، مرور هزینه‌ها و برنامهٔ بعدی.'],
    ['یه قرار با خودم', 'یه پیاده‌روی کوتاه و یه فنجون چای.'],
];
let noteIndex = 0;
const nextNote = document.getElementById('next-note');
nextNote.hidden = false;
nextNote.addEventListener('click', () => {
    noteIndex = (noteIndex + 1) % notes.length;
    document.getElementById('demo-note-title').textContent = notes[noteIndex][0];
    document.getElementById('demo-note-text').textContent = notes[noteIndex][1];
    document.getElementById('demo-note-count').textContent = `${persian(noteIndex + 1)} از ${persian(notes.length)}`;
});

function updateClock() {
    const now = new Date();
    document.querySelectorAll('[data-live-clock]').forEach(element => {
        element.textContent = new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
        element.dateTime = now.toISOString();
    });
    document.querySelectorAll('[data-live-date]').forEach(element => {
        element.textContent = new Intl.DateTimeFormat('fa-IR', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
    });
    renderCalendar(now);
}
let calendarKey = '';
function renderCalendar(now) {
    const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now);
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    const key = `${values.year}-${values.month}-${values.day}`;
    if (calendarKey === key) return;
    calendarKey = key;
    document.getElementById('calendar-month').textContent = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long' }).format(now);
    const today = Number(values.day), month = Number(values.month);
    const first = new Date(now); first.setDate(first.getDate() - today + 1);
    const offset = (first.getDay() + 1) % 7;
    let length = month <= 6 ? 31 : 30;
    if (month === 12) {
        const possibleLast = new Date(first); possibleLast.setDate(first.getDate() + 29);
        length = new Intl.DateTimeFormat('en-US-u-ca-persian', { day: 'numeric' }).format(possibleLast) === '30' ? 30 : 29;
    }
    const calendar = document.getElementById('demo-calendar');
    calendar.replaceChildren();
    for (let index = 0; index < offset + length; index++) {
        const cell = document.createElement('span'), day = index - offset + 1;
        if (day > 0) { cell.textContent = persian(day); if (day === today) { cell.className = 'today'; cell.setAttribute('aria-current', 'date'); } }
        else cell.setAttribute('aria-hidden', 'true');
        calendar.append(cell);
    }
}
updateClock();
setInterval(() => { if (!document.hidden) updateClock(); }, 30_000);
