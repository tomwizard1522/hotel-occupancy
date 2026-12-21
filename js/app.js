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

// ---------- Вкладки ----------
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// ---------- Метод A ----------
const Y = DATA.map(d => d.y), X1 = DATA.map(d => d.x1), X2 = DATA.map(d => d.x2);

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
  data: {
    labels: ['Зима', 'Весна', 'Лето', 'Осень'],
    datasets: [{ label: 'Средняя загрузка, %', data: seasonMeans, backgroundColor: '#2e5aa8' }]
  },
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
  new Chart(document.getElementById(id), {
    type: 'scatter',
    data: { datasets: [{ label: 'Наблюдения', data: x.map((v, i) => ({ x: v, y: y[i] })), backgroundColor: '#2e5aa8' }] },
    options: { responsive: true, plugins: { legend: { display: false } }, scales: { x: { title: { display: true, text: xl } }, y: { title: { display: true, text: 'Загрузка, %' } } } }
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
  document.getElementById('priceForecast').textContent = fmt(REG.yx1.a + REG.yx1.b * +priceInput.value, 1);
  document.getElementById('tempForecast').textContent = fmt(REG.yx2.a + REG.yx2.b * +tempInput.value, 1);
}
priceInput.addEventListener('input', updateForecasts);
tempInput.addEventListener('input', updateForecasts);
updateForecasts();

const lineX1 = X1.map(v => ({ x: v, y: REG.yx1.a + REG.yx1.b * v }));
new Chart(document.getElementById('regChartX1'), {
  type: 'scatter',
  data: {
    datasets: [
      { label: 'Наблюдения', data: X1.map((v, i) => ({ x: v, y: Y[i] })), backgroundColor: '#2e5aa8' },
      { label: 'Линия тренда', data: lineX1, type: 'line', borderColor: '#c0392b', borderWidth: 2, pointRadius: 0, fill: false }
    ]
  },
  options: { responsive: true, scales: { x: { title: { display: true, text: 'Цена, руб.' } }, y: { title: { display: true, text: 'Загрузка, %' } } } }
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

  if (profitLoadChart) {
    profitLoadChart.data.labels = loadRange;
    profitLoadChart.data.datasets[0].data = profitByLoad;
    profitLoadChart.update();
  } else {
    profitLoadChart = new Chart(document.getElementById('chartProfitLoad'), {
      type: 'line',
      data: {
        labels: loadRange,
        datasets: [{
          label: 'Прибыль, руб.',
          data: profitByLoad,
          borderColor: '#1f3a68',
          backgroundColor: 'rgba(31,58,104,.1)',
          fill: true,
          tension: .2
        }]
      },
      options: {
        responsive: true,
        scales: {
          x: { title: { display: true, text: 'Загрузка, %' } },
          y: { title: { display: true, text: 'Прибыль, руб.' } }
        }
      }
    });
  }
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