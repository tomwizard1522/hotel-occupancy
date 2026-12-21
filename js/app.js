// ---------- Утилиты ----------
const mean = arr => arr.reduce((s, v) => s + v, 0) / arr.length;
const std = arr => { const m = mean(arr); return Math.sqrt(arr.reduce((s, v) => s + (v - m) ** 2, 0) / (arr.length - 1)); };
const median = arr => { const a = [...arr].sort((x, y) => x - y); const m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const corr = (x, y) => {
  const mx = mean(x), my = mean(y);
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < x.length; i++) { num += (x[i] - mx) * (y[i] - my); dx += (x[i] - mx) ** 2; dy += (y[i] - my) ** 2; }
  return num / Math.sqrt(dx * dy);
};
const fmt = (v, d = 2) => v.toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d });
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ---------- Тёмная тема ----------
const themeBtn = document.getElementById('themeToggle');
const savedTheme = localStorage.getItem('theme');
if (savedTheme) { document.documentElement.setAttribute('data-theme', savedTheme); themeBtn.textContent = savedTheme === 'dark' ? '☀️' : '🌙'; }
themeBtn.addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  themeBtn.textContent = next === 'dark' ? '☀️' : '🌙';
});

// ---------- Вкладки + hash-навигация ----------
function showTab(id) {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === id));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === id));
}
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    showTab(btn.dataset.tab);
    history.replaceState(null, '', '#' + btn.dataset.tab);
  });
});
window.addEventListener('hashchange', () => {
  const id = location.hash.slice(1);
  if (id && document.getElementById(id)) showTab(id);
});
if (location.hash) { const id = location.hash.slice(1); if (document.getElementById(id)) showTab(id); }

// ---------- Данные ----------
const Y = DATA.map(d => d.y), X1 = DATA.map(d => d.x1), X2 = DATA.map(d => d.x2);
const MONTHS = ['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];

function renderDataTable() {
  const el = document.getElementById('dataTable');
  let rows = '<tr><th>№</th><th>Месяц</th><th>Год</th><th>Y, %</th><th>X1, руб.</th><th>X2, °C</th><th>Сезон</th><th>Выручка, ₽</th><th>Расходы, ₽</th><th>Прибыль, ₽</th></tr>';
  DATA.forEach((d, i) => {
    const rev = d.y / 100 * ECON.rooms * ECON.days * d.x1;
    const cost = ECON.fix + ECON.var * d.y / 100 * ECON.rooms * ECON.days;
    const profit = rev - cost;
    rows += `<tr><td>${i + 1}</td><td>${MONTHS[i % 12]}</td><td>${2022 + Math.floor(i / 12)}</td>
      <td>${fmt(d.y, 1)}</td><td>${fmt(d.x1, 0)}</td><td>${fmt(d.x2, 1)}</td><td>${d.season}</td>
      <td>${fmt(rev, 0)}</td><td>${fmt(cost, 0)}</td><td>${fmt(profit, 0)}</td></tr>`;
  });
  el.innerHTML = rows;
}
renderDataTable();

// ---------- Метод A ----------
function statTable(el, arr, name) {
  const m = mean(arr), s = std(arr);
  const rows = [
    ['Среднее', fmt(m)], ['Медиана', fmt(median(arr))], ['Ст. отклонение', fmt(s)],
    ['Коэф. вариации, %', fmt(s / m * 100, 1)], ['Минимум', fmt(Math.min(...arr))],
    ['Максимум', fmt(Math.max(...arr))]
  ];
  el.innerHTML = `<tr><th>Показатель</th><th>${name}</th></tr>` +
    rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
}
statTable(document.getElementById('statY'), Y, 'Y, %');
statTable(document.getElementById('statX1'), X1, 'X1, руб.');

const seasons = { 1: [], 2: [], 3: [], 4: [] };
DATA.forEach(d => seasons[d.season].push(d.y));
const seasonMeans = [1, 2, 3, 4].map(s => mean(seasons[s]));
new Chart(document.getElementById('chartSeason'), {
  type: 'bar',
  data: { labels: ['Зима', 'Весна', 'Лето', 'Осень'], datasets: [{ label: 'Средняя загрузка, %', data: seasonMeans, backgroundColor: '#2e5aa8' }] },
  options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
});

function histData(arr, k) {
  const min = Math.min(...arr), max = Math.max(...arr);
  const h = (max - min) / k;
  const counts = new Array(k).fill(0);
  arr.forEach(v => { let i = Math.floor((v - min) / h); if (i >= k) i = k - 1; counts[i]++; });
  const labels = counts.map((_, i) => `${fmt(min + i * h, 1)}–${fmt(min + (i + 1) * h, 1)}`);
  return { labels, counts };
}
const kY = Math.round(1 + 3.322 * Math.log10(Y.length));
const hY = histData(Y, kY);
new Chart(document.getElementById('chartHistY'), {
  type: 'bar',
  data: { labels: hY.labels, datasets: [{ label: 'Частота', data: hY.counts, backgroundColor: '#c0392b' }] },
  options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, title: { display: true, text: 'Число месяцев' } } } }
});

// ---------- Метод B ----------
const rYX1 = corr(Y, X1), rYX2 = corr(Y, X2), rX1X2 = corr(X1, X2);
document.getElementById('corrMatrix').innerHTML = `
<tr><th></th><th>Y</th><th>X1</th><th>X2</th></tr>
<tr><td>Y</td><td>1</td><td>${fmt(rYX1, 4)}</td><td>${fmt(rYX2, 4)}</td></tr>
<tr><td>X1</td><td>${fmt(rYX1, 4)}</td><td>1</td><td>${fmt(rX1X2, 4)}</td></tr>
<tr><td>X2</td><td>${fmt(rYX2, 4)}</td><td>${fmt(rX1X2, 4)}</td><td>1</td></tr>`;

function tStat(r) { return Math.abs(r) * Math.sqrt(Y.length - 2) / Math.sqrt(1 - r * r); }
const tcrit = 2.0129;
const signRows = [
  ['r', fmt(rYX1, 4), fmt(rYX2, 4), fmt(rX1X2, 4)],
  ['Tнабл', fmt(tStat(rYX1), 2), fmt(tStat(rYX2), 2), fmt(tStat(rX1X2), 2)],
  ['Tкрит', tcrit, tcrit, tcrit],
  ['Значимость', tStat(rYX1) > tcrit ? 'значима' : 'незначима', tStat(rYX2) > tcrit ? 'значима' : 'незначима', tStat(rX1X2) > tcrit ? 'значима' : 'незначима'],
  ['D = r²·100%', fmt(rYX1 ** 2 * 100, 1), fmt(rYX2 ** 2 * 100, 1), fmt(rX1X2 ** 2 * 100, 1)]
];
document.getElementById('corrSign').innerHTML =
  `<tr><th>Показатель</th><th>Y–X1</th><th>Y–X2</th><th>X1–X2</th></tr>` +
  signRows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('');

function scatter(id, x, y, xl) {
  // по X — загрузка (Y), по Y — фактор (как в Excel)
  new Chart(document.getElementById(id), {
    type: 'scatter',
    data: { datasets: [{ label: 'Наблюдения', data: y.map((v, i) => ({ x: v, y: x[i] })), backgroundColor: '#2e5aa8' }] },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { title: { display: true, text: 'Загрузка, %' } },
        y: { title: { display: true, text: xl } }
      }
    }
  });
}
scatter('scatterYX1', X1, Y, 'Цена, руб.');
scatter('scatterYX2', X2, Y, 'Температура, °C');

// ---------- Модель 1 ----------
document.getElementById('regTable').innerHTML = `
<tr><th>Модель</th><th>Уравнение</th><th>R²</th></tr>
<tr><td>Парная Y–X1</td><td>Y = ${fmt(REG.yx1.a, 2)} + ${fmt(REG.yx1.b, 4)}·X1</td><td>${fmt(REG.yx1.r2, 4)}</td></tr>
<tr><td>Парная Y–X2</td><td>Y = ${fmt(REG.yx2.a, 2)} + ${fmt(REG.yx2.b, 3)}·X2</td><td>${fmt(REG.yx2.r2, 4)}</td></tr>
<tr><td>Множественная</td><td>Y = ${fmt(REG.multi.a, 2)} + ${fmt(REG.multi.b1, 3)}·X1 + ${fmt(REG.multi.b2, 4)}·X2</td><td>${fmt(REG.multi.r2, 4)}</td></tr>`;

const priceInput = document.getElementById('priceInput');
const tempInput = document.getElementById('tempInput');
function updateForecasts() {
  const p = +priceInput.value;
  const t = +tempInput.value;
  document.getElementById('priceForecast').textContent =
    fmt(clamp(REG.yx1.a + REG.yx1.b * p, 0, 100), 1);
  document.getElementById('tempForecast').textContent =
    fmt(clamp(REG.yx2.a + REG.yx2.b * t, 0, 100), 1);
}
priceInput.addEventListener('input', updateForecasts);
tempInput.addEventListener('input', updateForecasts);
updateForecasts();

// по X — загрузка (Y), по Y — цена (X1), как в Excel
const lineX1 = X1.map(v => ({ x: REG.yx1.a + REG.yx1.b * v, y: v }));
new Chart(document.getElementById('regChartX1'), {
  type: 'scatter',
  data: {
    datasets: [
      { label: 'Наблюдения', data: Y.map((v, i) => ({ x: v, y: X1[i] })), backgroundColor: '#2e5aa8' },
      { label: 'Линия тренда', data: lineX1, type: 'line', borderColor: '#c0392b', borderWidth: 2, pointRadius: 0, fill: false }
    ]
  },
  options: {
    responsive: true,
    scales: {
      x: { title: { display: true, text: 'Загрузка, %' } },
      y: { title: { display: true, text: 'Цена, руб.' } }
    }
  }
});

const predY = X1.map(v => REG.yx1.a + REG.yx1.b * v);
new Chart(document.getElementById('factVsPred'), {
  type: 'scatter',
  data: {
    datasets: [
      { label: 'Наблюдения', data: Y.map((v, i) => ({ x: v, y: predY[i] })), backgroundColor: '#2e5aa8' },
      { label: 'Идеальная линия', data: [{ x: 40, y: 40 }, { x: 80, y: 80 }], type: 'line', borderColor: '#7a869e', borderDash: [6, 4], pointRadius: 0, fill: false }
    ]
  },
  options: {
    responsive: true,
    scales: {
      x: { title: { display: true, text: 'Фактическая загрузка, %' } },
      y: { title: { display: true, text: 'Прогноз, %' } }
    }
  }
});

// ---------- Модель 2 ----------
let profitLoadChart = null;
function getM2Params() {
  return {
    p: +document.getElementById('m2price').value,
    l: +document.getElementById('m2load').value,
    rooms: +document.getElementById('m2rooms').value,
    days: +document.getElementById('m2days').value,
    fix: +document.getElementById('m2fix').value,
    v: +document.getElementById('m2var').value
  };
}
function updateModel2() {
  const { p, l, rooms, days, fix, v } = getM2Params();
  const rev = p * l / 100 * rooms * days;
  const cost = fix + v * l / 100 * rooms * days;
  const profit = rev - cost;
  const be = fix / ((p - v) * rooms * days) * 100;

  document.getElementById('m2rev').textContent = fmt(rev, 0) + ' ₽';
  document.getElementById('m2cost').textContent = fmt(cost, 0) + ' ₽';
  document.getElementById('m2profit').textContent = fmt(profit, 0) + ' ₽';
  document.getElementById('m2be').textContent = fmt(be, 1) + ' %';

  const loadRange = [];
  for (let load = 30; load <= 80; load += 5) loadRange.push(load);
  const profitByLoad = loadRange.map(load =>
    p * load / 100 * rooms * days - (fix + v * load / 100 * rooms * days)
  );
  document.getElementById('profitLoadTitle').textContent =
    `Прибыль в зависимости от загрузки (цена ${fmt(p, 0)} руб.)`;

  const marker = { x: l, y: profit };
  const yMin = Math.min(...profitByLoad) - 50000;
  const yMax = Math.max(...profitByLoad) + 50000;

  if (profitLoadChart) {
    profitLoadChart.data.labels = loadRange;
    profitLoadChart.data.datasets[0].data = profitByLoad;
    profitLoadChart.data.datasets[1].data = [marker];
    profitLoadChart.data.datasets[2].data = [{ x: be, y: yMin }, { x: be, y: yMax }];
    profitLoadChart.update();
  } else {
    profitLoadChart = new Chart(document.getElementById('chartProfitLoad'), {
      type: 'line',
      data: {
        labels: loadRange,
        datasets: [
          { label: 'Прибыль, руб.', data: profitByLoad, borderColor: '#1f3a68', backgroundColor: 'rgba(31,58,104,.1)', fill: true, tension: .2 },
          { label: 'Текущая точка', data: [marker], type: 'scatter', backgroundColor: '#c0392b', pointRadius: 6, pointHoverRadius: 8 },
          { label: 'Точка безубыточности', data: [{ x: be, y: yMin }, { x: be, y: yMax }], type: 'line', borderColor: '#27ae60', borderDash: [6, 4], borderWidth: 2, pointRadius: 0, fill: false }
        ]
      },
      options: {
        responsive: true,
        scales: {
          x: { title: { display: true, text: 'Загрузка, %' }, type: 'linear', min: 30, max: 80 },
          y: { title: { display: true, text: 'Прибыль, руб.' } }
        }
      }
    });
  }
  renderScenarios();
}

function renderScenarios() {
  const { rooms, days, fix, v } = getM2Params();
  const prices = [4500, 5000, 5200, 5500, 6000];
  let rows = '<tr><th>Цена, руб.</th><th>Прогноз загрузки (Модель 1), %</th><th>Выручка, ₽</th><th>Прибыль, ₽</th></tr>';
  prices.forEach(p => {
    const load = REG.yx1.a + REG.yx1.b * p;
    const rev = p * load / 100 * rooms * days;
    const profit = rev - (fix + v * load / 100 * rooms * days);
    rows += `<tr><td>${fmt(p, 0)}</td><td>${fmt(load, 1)}</td><td>${fmt(rev, 0)}</td><td>${fmt(profit, 0)}</td></tr>`;
  });
  document.getElementById('scenarioTable').innerHTML = rows;
}

['m2price','m2load','m2rooms','m2days','m2fix','m2var'].forEach(id =>
  document.getElementById(id).addEventListener('input', updateModel2)
);
updateModel2();

// ---------- Метод D ----------
function randn() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
let simChart = null;
document.getElementById('simRun').addEventListener('click', () => {
  const price = +document.getElementById('simPrice').value;
  const N = +document.getElementById('simN').value;
  const mu = mean(Y), sigma = std(Y);
  const rooms = ECON.rooms, days = ECON.days, fix = ECON.fix, v = ECON.var;
  const profits = [];
  for (let i = 0; i < N; i++) {
    const load = mu + sigma * randn();
    const rev = price * load / 100 * rooms * days;
    const cost = fix + v * load / 100 * rooms * days;
    profits.push(rev - cost);
  }
  const m = mean(profits), s = std(profits);
  const sorted = [...profits].sort((a, b) => a - b);
  const q5 = sorted[Math.floor(N * 0.05)];
  const pLoss = profits.filter(p => p < 0).length / N;
  document.getElementById('simMean').textContent = fmt(m, 0) + ' ₽';
  document.getElementById('simStd').textContent = fmt(s, 0) + ' ₽';
  document.getElementById('simP').textContent = fmt(pLoss * 100, 1) + ' %';
  document.getElementById('simQ5').textContent = fmt(q5, 0) + ' ₽';

  const min = Math.min(...profits), max = Math.max(...profits), bins = 12;
  const h = (max - min) / bins;
  const counts = new Array(bins).fill(0);
  profits.forEach(p => { let i = Math.floor((p - min) / h); if (i >= bins) i = bins - 1; counts[i]++; });
  const labels = counts.map((_, i) => `${Math.round((min + i * h) / 1000)}–${Math.round((min + (i + 1) * h) / 1000)} тыс.`);
  if (simChart) simChart.destroy();
  simChart = new Chart(document.getElementById('simHist'), {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Частота', data: counts, backgroundColor: '#2e5aa8' }] },
    options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, title: { display: true, text: 'Число итераций' } }, x: { title: { display: true, text: 'Прибыль, тыс. руб.' } } } }
  });
});