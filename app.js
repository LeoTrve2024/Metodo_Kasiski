const EXAMPLE = {
  plaintext: 'ELCIFRADOVIGENEREESUNCOMUNMETODODECIFRADOQUESEREPTITECADAVERQUEELTEXTOSEENCRIPTAÑOTRASAÑOELCIFRADOVIGENEREESUNCOMUNMETODODECIFRADOQUESEREPTITECADAVERQUEELTEXTOSEENCRIPTAÑOTRASAÑO',
  key: 'SECRET',
  ciphertext: ''
};

(function generateExample() {
  EXAMPLE.ciphertext = encrypt(EXAMPLE.plaintext, EXAMPLE.key);
})();

const $ = id => document.getElementById(id);

$('analyze-btn').addEventListener('click', runAnalysis);
$('example-btn').addEventListener('click', () => {
  $('ciphertext').value = EXAMPLE.ciphertext;
  runAnalysis();
});
$('clear-btn').addEventListener('click', () => {
  $('ciphertext').value = '';
  $('results').classList.add('hidden');
});

function runAnalysis() {
  const input = $('ciphertext').value.trim();
  if (!input) return;

  const data = fullAnalysis(input);
  $('results').classList.remove('hidden');
  renderStep0(data);
  renderStep1(data);
  renderStep2(data);
  renderStep3(data);
  renderStep4(data);
  $('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderStep0(data) {
  $('normalized-text').textContent = data.normalized;
  $('text-length').textContent = data.normalized.length;
}

function renderStep1(data) {
  const container = $('repetitions-table');
  const summary = $('repetitions-summary');

  if (data.repetitions.length === 0) {
    container.innerHTML = '<div class="no-reps">No se encontraron secuencias repetidas de 3+ caracteres.<br>Prueba con un texto más largo.</div>';
    summary.innerHTML = '';
    return;
  }

  let html = `<table class="rep-table">
    <thead><tr>
      <th>Secuencia</th><th>Longitud</th><th>Posiciones</th><th>Distancias</th><th>MCD</th>
    </tr></thead><tbody>`;

  for (const rep of data.repetitions.slice(0, 15)) {
    const posTags = rep.positions.map(p => `<span class="positions-tag">${p}</span>`).join('');
    html += `<tr>
      <td class="seq-highlight">${rep.sequence}</td>
      <td>${rep.length}</td>
      <td>${posTags}</td>
      <td>${rep.distances.join(', ')}</td>
      <td><span class="gcd-badge">${rep.gcd}</span></td>
    </tr>`;
  }
  html += '</tbody></table>';
  container.innerHTML = html;

  const allDist = data.repetitions.flatMap(r => r.distances);
  const globalGcd = allDist.length > 0 ? gcdArray(allDist) : '?';
  summary.innerHTML = `
    Se encontraron <strong>${data.repetitions.length}</strong> secuencias repetidas.
    Distancias totales: [${allDist.join(', ')}].
    El MCD global es <strong>${globalGcd}</strong>, lo que sugiere que la clave
    tiene ${globalGcd} letras (o un divisor de las distancias).
  `;
}

function renderStep2(data) {
  const { factorCounts, icScores, candidates, bestLength } = data.keyLengthAnalysis;

  const maxFactor = Math.max(...Object.values(factorCounts), 1);
  let factorHtml = '<div class="bar-chart">';
  for (let i = 2; i <= 10; i++) {
    const count = factorCounts[i] || 0;
    const pct = (count / maxFactor) * 100;
    factorHtml += `<div class="bar-row">
      <span class="bar-label">${i}</span>
      <div class="bar-track"><div class="bar-fill factor" style="width:${pct}%"></div></div>
      <span class="bar-value">${count}×</span>
    </div>`;
  }
  factorHtml += '</div>';
  $('factor-chart').innerHTML = factorHtml;

  const maxIC = Math.max(...icScores.map(s => s.ic));
  let icHtml = '<div class="bar-chart">';
  for (const s of icScores.slice(0, 10)) {
    const pct = (s.ic / maxIC) * 100;
    const cls = s.length === bestLength ? 'ic-best' : 'ic';
    icHtml += `<div class="bar-row">
      <span class="bar-label">${s.length}</span>
      <div class="bar-track"><div class="bar-fill ${cls}" style="width:${pct}%"></div></div>
      <span class="bar-value">${s.ic.toFixed(3)}</span>
    </div>`;
  }
  icHtml += '</div>';
  $('ic-chart').innerHTML = icHtml;

  const best = candidates.find(c => c.length === bestLength) || candidates[0];
  $('key-length-result').innerHTML = `
    <div class="big">${bestLength}</div>
    <p>Longitud más probable de la clave
    (IC: ${best.ic.toFixed(3)}, factores Kasiski: ${best.factorCount || 0},
    palabras reconocidas: ${best.wordScore || 0})</p>
  `;
  $('key-len-display').textContent = bestLength;
}

function renderStep3(data) {
  const container = $('columns-analysis');
  let html = '';

  for (const col of data.columns) {
    const topFreq = col.observed.slice(0, 6)
      .map(f => `<span class="freq-item">${f.letter}:${f.percent}%</span>`)
      .join('');

    html += `<div class="column-card">
      <div class="column-header">
        <h4>Columna ${col.index} (${col.length} letras)</h4>
        <span class="key-letter">${col.keyLetter}</span>
      </div>
      <div class="column-chars">${col.chars.join(' ')}</div>
      <div class="freq-mini">${topFreq}</div>
      <div class="shift-info">
        Mejor desplazamiento: <strong>${col.bestShift}</strong>
        → letra clave <strong>${col.keyLetter}</strong>
        (César: restar ${col.bestShift} posiciones)
      </div>
    </div>`;
  }

  container.innerHTML = html;
}

function renderStep4(data) {
  $('recovered-key').textContent = data.key;
  $('plaintext').textContent = data.plaintext;

  const key = data.key;
  const text = data.normalized;
  let visual = '';
  for (let i = 0; i < Math.min(text.length, 80); i++) {
    visual += key[i % key.length];
  }
  $('decrypt-visual').innerHTML =
    `Clave:  ${visual}<br>` +
    `Cifrado: ${text.substring(0, 80)}<br>` +
    `Plano:   ${data.plaintext.substring(0, 80)}`;
}
