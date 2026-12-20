const translations = {
  en: {
    language: 'Language', currency: 'Currency', campaignStart: 'Campaign Start',
    campaignEnd: 'Campaign End', totalRevenue: 'Total Revenue', orderValue: 'Avg. Order Value',
    prospects: 'Prospects', leads: 'Leads', customers: 'Customers',
    leadRate: 'Lead Response Rate', prospectRate: 'Prospect Response Rate',
    month: 'Month', months: 'Months', people: 'people',
    dateFormat: 'Enter the date as DD-MMM-YYYY, for example 08-May-2026.',
    chooseStart: 'Choose campaign start date', chooseEnd: 'Choose campaign end date',
    invalid: 'Please enter valid values and an end date after the start date.',
    zeroRate: 'Response rates must be greater than zero to calculate a forecast.',
    outOfRange: 'The forecast is too large to display. Use a campaign of at most 600 months and smaller values.'
  },
  bg: {
    language: 'Език', currency: 'Валута', campaignStart: 'Начало на кампанията',
    campaignEnd: 'Край на кампанията', totalRevenue: 'Общ приход', orderValue: 'Средна стойност на поръчката',
    prospects: 'Потенциални клиенти', leads: 'Заинтересовани', customers: 'Клиенти',
    leadRate: 'Процент на реализация', prospectRate: 'Процент на отговор',
    month: 'Месец', months: 'Месеци', people: 'души',
    dateFormat: 'Въведете дата във формат DD-MMM-YYYY, например 08-May-2026.',
    chooseStart: 'Изберете начална дата на кампанията', chooseEnd: 'Изберете крайна дата на кампанията',
    invalid: 'Въведете валидни стойности и крайна дата след началната.',
    zeroRate: 'Процентите трябва да са по-големи от нула, за да се изчисли прогнозата.',
    outOfRange: 'Прогнозата е твърде голяма за показване. Използвайте кампания до 600 месеца и по-малки стойности.'
  }
};

const $ = (id) => document.getElementById(id);
const chart = $('chart');
const tooltip = $('tooltip');
const ns = 'http://www.w3.org/2000/svg';
const symbols = { USD: '$', EUR: '€', GBP: '£' };
const languagePicker = $('language-picker');
const languageToggle = $('language-toggle');
const languageOptions = $('language-options');
const languageButtons = [...languageOptions.querySelectorAll('button')];
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDate(value) {
  if (!value) return '';
  const [year, month, day] = value.split('-');
  return `${day}-${monthNames[Number(month) - 1]}-${year}`;
}

['start', 'end'].forEach((id) => {
  const picker = $(id);
  const display = $(`${id}-display`);
  display.addEventListener('input', () => {
    const match = /^(\d{2})-([a-z]{3})-(\d{4})$/i.exec(display.value);
    const month = match ? monthNames.findIndex((name) => name.toLowerCase() === match[2].toLowerCase()) : -1;
    const iso = month >= 0 ? `${match[3]}-${String(month + 1).padStart(2, '0')}-${match[1]}` : '';
    const date = new Date(`${iso}T00:00:00Z`);
    picker.value = iso && match[3] !== '0000' && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : '';
  });
  display.addEventListener('blur', () => {
    if (picker.value) display.value = formatDate(picker.value);
  });
  picker.addEventListener('input', () => { display.value = formatDate(picker.value); });
});

function closeLanguageOptions() {
  languageOptions.hidden = true;
  languageToggle.setAttribute('aria-expanded', 'false');
}

$('language').hidden = true;
languagePicker.hidden = false;
$('language-label').htmlFor = 'language-toggle';
languageToggle.addEventListener('click', () => {
  const opening = languageOptions.hidden;
  languageOptions.hidden = !opening;
  languageToggle.setAttribute('aria-expanded', String(opening));
});
languageToggle.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    languageOptions.hidden = false;
    languageToggle.setAttribute('aria-expanded', 'true');
    languageButtons[event.key === 'ArrowDown' ? 0 : languageButtons.length - 1].focus();
  }
});
languageButtons.forEach((button, index) => {
  button.addEventListener('click', () => {
    $('language').value = button.dataset.language;
    $('language').dispatchEvent(new Event('input', { bubbles: true }));
    closeLanguageOptions();
    languageToggle.focus();
  });
  button.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      languageButtons[(index + direction + languageButtons.length) % languageButtons.length].focus();
    }
  });
});
languagePicker.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !languageOptions.hidden) {
    event.preventDefault();
    closeLanguageOptions();
    languageToggle.focus();
  }
});
languagePicker.addEventListener('focusout', (event) => {
  if (!languagePicker.contains(event.relatedTarget)) closeLanguageOptions();
});
document.addEventListener('click', (event) => {
  if (!languagePicker.contains(event.target)) closeLanguageOptions();
});

function svgElement(name, attributes, text) {
  const element = document.createElementNS(ns, name);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  if (text !== undefined) element.textContent = text;
  chart.appendChild(element);
  return element;
}

function drawChart(months, prospects, leads, customers, text) {
  chart.replaceChildren();
  tooltip.hidden = true;
  const left = 28, top = 14, width = 446, height = 308;
  const max = Math.max(1, prospects);
  const magnitude = 10 ** Math.floor(Math.log10(max / 6));
  const normalized = max / 6 / magnitude;
  const tick = Math.max(1, (normalized < 1.5 ? 1 : normalized < 3.5 ? 2 : normalized < 7.5 ? 5 : 10) * magnitude);
  const chartMax = max;
  const rowHeight = height / months;

  for (let value = 0; value <= chartMax; value += tick) {
    const x = left + value / chartMax * width;
    svgElement('line', { x1: x, y1: top, x2: x, y2: top + height, class: 'grid' });
    svgElement('text', { x, y: top + height + 16, 'text-anchor': 'middle' }, `${Math.round(value)} ${text.people}`);
  }

  svgElement('text', { x: 10, y: top + height / 2, transform: `rotate(-90 10 ${top + height / 2})`, 'text-anchor': 'middle' }, text.months);

  for (let i = 1; i <= months; i++) {
    const y = top + (i - 1) * rowHeight;
    const values = [prospects, leads, customers].map((value) => Math.round(value * i / months));
    svgElement('line', { x1: left, y1: y + rowHeight / 2, x2: left + width, y2: y + rowHeight / 2, class: 'grid' });
    svgElement('text', { x: left - 6, y: y + rowHeight / 2 + 3, 'text-anchor': 'end' }, i);
    const barHeight = Math.max(1, rowHeight - 5);
    values.forEach((value, index) => {
      svgElement('rect', {
        x: left, y: y + 2.5 + index * 2, width: value / chartMax * width,
        height: Math.max(1, barHeight - index * 4),
        fill: ['#697586', '#8995a5', '#b9c3cf'][index]
      });
    });
    const target = svgElement('rect', {
      x: left, y, width: Math.max(1, values[0] / chartMax * width), height: rowHeight,
      fill: 'transparent', class: 'bar', tabindex: '0',
      'aria-label': `${text.month} ${i}: ${text.prospects} ${values[0]}, ${text.leads} ${values[1]}, ${text.customers} ${values[2]}`
    });
    const show = (event) => {
      tooltip.replaceChildren();
      [`${text.month} #${i}`, `${text.prospects}: ${values[0]}`, `${text.leads}: ${values[1]}`, `${text.customers}: ${values[2]}`].forEach((line) => {
        const row = document.createElement('div');
        row.textContent = line;
        tooltip.appendChild(row);
      });
      const bounds = chart.parentElement.getBoundingClientRect();
      const targetBounds = target.getBoundingClientRect();
      const x = event.clientX || targetBounds.right;
      const yPosition = event.clientY || targetBounds.top;
      tooltip.style.left = `${chart.parentElement.scrollLeft + Math.max(0, Math.min(bounds.width - 100, x - bounds.left + 8))}px`;
      tooltip.style.top = `${Math.max(0, Math.min(bounds.height - 65, yPosition - bounds.top - 25))}px`;
      tooltip.hidden = false;
    };
    target.addEventListener('pointermove', show);
    target.addEventListener('pointerdown', show);
    target.addEventListener('pointerleave', () => { tooltip.hidden = true; });
    target.addEventListener('focus', show);
    target.addEventListener('blur', () => { tooltip.hidden = true; });
  }
}

function update() {
  const language = $('language').value;
  const text = translations[language];
  document.documentElement.lang = language;
  $('start').setAttribute('aria-label', text.chooseStart);
  $('end').setAttribute('aria-label', text.chooseEnd);
  const selectedLanguage = languageButtons.find((button) => button.dataset.language === language);
  $('selected-language').textContent = selectedLanguage.querySelector('span').textContent;
  $('selected-flag').src = selectedLanguage.querySelector('img').src;
  languageButtons.forEach((button) => button.setAttribute('aria-pressed', String(button === selectedLanguage)));
  document.querySelectorAll('[data-text]').forEach((element) => { element.textContent = text[element.dataset.text]; });
  document.querySelectorAll('.currency-symbol').forEach((element) => { element.textContent = symbols[$('currency').value]; });

  const leadRate = Number($('lead-rate').value);
  const prospectRate = Number($('prospect-rate').value);
  [['lead-rate', leadRate], ['prospect-rate', prospectRate]].forEach(([id, value]) => {
    $(id).style.setProperty('--value', `${value}%`);
    $(`${id}-output`).value = `${value.toFixed(2)}%`;
  });

  const start = Date.parse(`${$('start').value}T00:00:00Z`);
  const end = Date.parse(`${$('end').value}T00:00:00Z`);
  const revenue = Number($('revenue').value);
  const orderValue = Number($('order-value').value);
  const invalid = !$('settings').checkValidity() || !Number.isFinite(start) || !Number.isFinite(end) || end <= start;
  const zeroRate = leadRate === 0 || prospectRate === 0;
  const error = $('error');
  error.hidden = !invalid && !zeroRate;
  error.textContent = invalid ? text.invalid : zeroRate ? text.zeroRate : '';
  const customers = Math.ceil(revenue / orderValue);
  const leads = Math.ceil(customers / (leadRate / 100));
  const prospects = Math.ceil(leads / (prospectRate / 100));
  const months = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24 * 30.4375)));
  const outOfRange = !invalid && !zeroRate && (!Number.isSafeInteger(prospects) || months > 600);
  if (outOfRange) {
    error.hidden = false;
    error.textContent = text.outOfRange;
  }
  if (invalid || zeroRate || outOfRange) {
    chart.replaceChildren();
    tooltip.hidden = true;
    ['prospects-value', 'leads-value', 'customers-value', 'leads-percent', 'customers-percent'].forEach((id) => { $(id).textContent = '—'; });
    $('leads-bar').style.width = '0%';
    $('customers-bar').style.width = '0%';
    return;
  }

  const customerPercent = leadRate * prospectRate / 100;
  const format = new Intl.NumberFormat(language === 'bg' ? 'bg-BG' : 'en-US');
  $('prospects-value').textContent = format.format(prospects);
  $('leads-value').textContent = format.format(leads);
  $('customers-value').textContent = format.format(customers);
  $('leads-percent').textContent = `${prospectRate}%`;
  $('customers-percent').textContent = `${Number(customerPercent.toFixed(2))}%`;
  $('leads-bar').style.width = `${prospectRate}%`;
  $('customers-bar').style.width = `${customerPercent}%`;
  drawChart(months, prospects, leads, customers, text);
}

document.querySelectorAll('input, select').forEach((element) => element.addEventListener('input', update));
$('settings').addEventListener('submit', (event) => event.preventDefault());
update();
