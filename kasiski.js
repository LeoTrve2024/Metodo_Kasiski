/**
 * Método de Kasiski para descifrar cifrado Vigenère
 */

const ALPHABET = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
const ALPHABET_SIZE = ALPHABET.length;
const SPANISH_FREQ = {
  A: 0.1253, B: 0.0142, C: 0.0468, D: 0.0586, E: 0.1368,
  F: 0.0069, G: 0.0101, H: 0.0070, I: 0.0625, J: 0.0044,
  K: 0.0002, L: 0.0497, M: 0.0315, N: 0.0663, Ñ: 0.0047, O: 0.0868,
  P: 0.0251, Q: 0.0088, R: 0.0682, S: 0.0798, T: 0.0463,
  U: 0.0393, V: 0.0105, W: 0.0001, X: 0.0022, Y: 0.0098,
  Z: 0.0047
};

function normalize(text) {
  return text
    .toUpperCase()
    .replace(/Ñ/g, '\uE000')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\uE000/g, 'Ñ')
    .replace(/[^A-ZÑ]/g, '');
}

function shiftLetter(letter, shift) {
  const idx = ALPHABET.indexOf(letter);
  if (idx === -1) return letter;
  return ALPHABET[(idx + shift + ALPHABET_SIZE * 10) % ALPHABET_SIZE];
}

function gcd(a, b) {
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

function gcdArray(nums) {
  return nums.reduce((acc, n) => gcd(acc, n));
}

function getFactors(n) {
  const factors = [];
  for (let i = 2; i <= Math.min(n, 20); i++) {
    if (n % i === 0) factors.push(i);
  }
  return factors;
}

function getDivisors(n) {
  const divs = [];
  for (let i = 2; i <= Math.min(n, 20); i++) {
    if (n % i === 0) divs.push(i);
  }
  return divs;
}

/**
 * Paso 1: Examen de Kasiski
 */
function kasiskiExamination(ciphertext, minLen = 3, maxLen = 6) {
  const text = normalize(ciphertext);
  const repetitions = [];

  for (let len = maxLen; len >= minLen; len--) {
    const positions = {};
    for (let i = 0; i <= text.length - len; i++) {
      const seq = text.substring(i, i + len);
      if (!positions[seq]) positions[seq] = [];
      positions[seq].push(i);
    }

    for (const [seq, posList] of Object.entries(positions)) {
      if (posList.length >= 2) {
        const distances = [];
        for (let i = 1; i < posList.length; i++) {
          distances.push(posList[i] - posList[i - 1]);
        }
        repetitions.push({
          sequence: seq,
          length: len,
          positions: [...posList],
          distances,
          gcd: gcdArray(distances)
        });
      }
    }
  }

  repetitions.sort((a, b) => {
    if (b.length !== a.length) return b.length - a.length;
    return b.positions.length - a.positions.length;
  });

  return { text, repetitions };
}

function indexOfCoincidence(text, keyLen) {
  let total = 0, pairs = 0;
  for (let col = 0; col < keyLen; col++) {
    const column = [];
    for (let i = col; i < text.length; i += keyLen) column.push(text[i]);
    const freq = {};
    for (const c of column) freq[c] = (freq[c] || 0) + 1;
    for (const count of Object.values(freq)) total += count * (count - 1);
    pairs += column.length * (column.length - 1);
  }
  return pairs > 0 ? total / pairs : 0;
}

const SPANISH_WORDS = new Set([
  'DE', 'LA', 'EL', 'EN', 'ES', 'UN', 'UNA', 'CON', 'POR', 'PARA', 'DEL', 'LOS',
  'LAS', 'SE', 'QUE', 'Y', 'A', 'AL', 'SU', 'SUS', 'COMO', 'MAS', 'O', 'NO',
  'TEXTO', 'CIFRADO', 'CLAVE', 'METODO', 'MENSAJE', 'CADA', 'VER', 'ANO',
  'SER', 'SON', 'FUE', 'ERA', 'ESTA', 'ESTE', 'TODO', 'TODA', 'MUNDO',
  'KASISKI', 'VIGENERE', 'CIFRA', 'REPET', 'COMUN', 'VEZ', 'NIÑO', 'AÑO',
  'ESPAÑA', 'SEÑOR', 'UÑAS', 'CAÑON', 'COMPAÑIA', 'MUÑECA'
]);

function wordScore(text) {
  let score = 0;
  for (let len = 3; len <= 8; len++) {
    for (let i = 0; i <= text.length - len; i++) {
      if (SPANISH_WORDS.has(text.substring(i, i + len))) score += len;
    }
  }
  return score;
}

function avgColumnIC(text, keyLen) {
  let sum = 0;
  for (let col = 0; col < keyLen; col++) {
    const column = [];
    for (let i = col; i < text.length; i += keyLen) column.push(text[i]);
    sum += indexOfCoincidence(column.join(''), 1);
  }
  return sum / keyLen;
}

function chiSquared(text) {
  const n = text.length;
  if (n === 0) return Infinity;
  const observed = {};
  for (const c of text) observed[c] = (observed[c] || 0) + 1;
  let chi = 0;
  for (const letter of ALPHABET) {
    const exp = SPANISH_FREQ[letter] * n;
    const obs = observed[letter] || 0;
    if (exp > 0) chi += ((obs - exp) ** 2) / exp;
  }
  return chi;
}

/**
 * Paso 2: Determinar longitud de clave
 */
function findKeyLength(ciphertext, repetitions) {
  const text = normalize(ciphertext);
  const allDistances = repetitions.flatMap(r => r.distances);
  const factorCounts = {};

  for (const dist of allDistances) {
    for (const f of getFactors(dist)) {
      factorCounts[f] = (factorCounts[f] || 0) + 1;
    }
  }

  const icScores = [];
  for (let len = 2; len <= 15; len++) {
    icScores.push({ length: len, ic: indexOfCoincidence(text, len) });
  }

  const globalGcd = allDistances.length > 0 ? gcdArray(allDistances) : 0;
  const gcdDivisors = globalGcd > 1 ? getDivisors(globalGcd) : [];

  const candidates = [];
  for (let len = 2; len <= 15; len++) {
    const factorScore = factorCounts[len] || 0;
    const ic = icScores.find(s => s.length === len).ic;
    const icScore = ic > 0.055 ? (ic - 0.038) * 20 : ic > 0.045 ? (ic - 0.038) * 10 : 0;
    const gcdBonus = gcdDivisors.includes(len) ? 5 : 0;
    const isGcdDivisor = globalGcd > 0 && globalGcd % len === 0 ? 3 : 0;

    candidates.push({
      length: len,
      factorCount: factorScore,
      ic,
      gcdBonus,
      score: factorScore * 3 + icScore + gcdBonus + isGcdDivisor
    });
  }

  candidates.sort((a, b) => b.score - a.score);

  // Evaluar cada longitud candidata descifrando y puntuando
  const lengthsToTry = new Set();
  if (gcdDivisors.length > 0) gcdDivisors.forEach(d => lengthsToTry.add(d));
  candidates.slice(0, 8).forEach(c => lengthsToTry.add(c.length));
  for (let len = 2; len <= 15; len++) lengthsToTry.add(len);

  let bestLength = 6;
  let bestScore = -Infinity;

  for (const len of lengthsToTry) {
    const cols = frequencyAnalysis(text, len);
    const key = cols.map(c => c.keyLetter).join('');
    const plain = decrypt(text, key);
    const words = wordScore(plain);
    const colIC = avgColumnIC(plain, len);
    const chi = chiSquared(plain);
    const factorBonus = (factorCounts[len] || 0) * 10;
    const gcdBonus = gcdDivisors.includes(len) ? 15 : 0;
    const lengthPenalty = len * 0.5;
    const totalScore = words * 3 + colIC * 200 + factorBonus + gcdBonus - chi * 0.3 - lengthPenalty;

    const cand = candidates.find(c => c.length === len);
    if (cand) {
      cand.chiSquared = chi;
      cand.wordScore = words;
      cand.colIC = colIC;
      cand.totalScore = totalScore;
    }

    if (totalScore > bestScore) {
      bestScore = totalScore;
      bestLength = len;
    }
  }

  candidates.sort((a, b) => (b.totalScore || b.score) - (a.totalScore || a.score));

  return { allDistances, factorCounts, icScores, candidates, bestLength, globalGcd, gcdDivisors };
}

/**
 * Paso 3: Análisis de frecuencias por columna
 */
function frequencyAnalysis(ciphertext, keyLength) {
  const text = normalize(ciphertext);
  const columns = [];

  for (let col = 0; col < keyLength; col++) {
    const chars = [];
    for (let i = col; i < text.length; i += keyLength) chars.push(text[i]);

    const shifts = [];
    for (let shift = 0; shift < ALPHABET_SIZE; shift++) {
      const decrypted = chars.map(c => shiftLetter(c, -shift)).join('');
      shifts.push({ shift, score: chiSquared(decrypted) });
    }

    shifts.sort((a, b) => a.score - b.score);
    const bestShift = shifts[0].shift;
    const keyLetter = ALPHABET[bestShift];

    const observed = {};
    for (const c of chars) observed[c] = (observed[c] || 0) + 1;
    const observedSorted = Object.entries(observed)
      .sort((a, b) => b[1] - a[1])
      .map(([letter, count]) => ({
        letter, count, percent: ((count / chars.length) * 100).toFixed(1)
      }));

    columns.push({
      index: col + 1,
      chars,
      length: chars.length,
      bestShift,
      keyLetter,
      shifts: shifts.slice(0, 5),
      observed: observedSorted
    });
  }

  return columns;
}

function decrypt(ciphertext, key) {
  const text = normalize(ciphertext);
  const keyUpper = normalize(key);
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const cIdx = ALPHABET.indexOf(text[i]);
    const kIdx = ALPHABET.indexOf(keyUpper[i % keyUpper.length]);
    result += ALPHABET[(cIdx - kIdx + ALPHABET_SIZE * 10) % ALPHABET_SIZE];
  }
  return result;
}

function encrypt(plaintext, key) {
  const text = normalize(plaintext);
  const keyUpper = normalize(key);
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const pIdx = ALPHABET.indexOf(text[i]);
    const kIdx = ALPHABET.indexOf(keyUpper[i % keyUpper.length]);
    result += ALPHABET[(pIdx + kIdx) % ALPHABET_SIZE];
  }
  return result;
}

function fullAnalysis(ciphertext) {
  const { text, repetitions } = kasiskiExamination(ciphertext);
  const keyLengthAnalysis = findKeyLength(text, repetitions);
  const columns = frequencyAnalysis(text, keyLengthAnalysis.bestLength);
  const key = columns.map(c => c.keyLetter).join('');
  const plaintext = decrypt(text, key);

  return {
    original: ciphertext,
    normalized: text,
    repetitions,
    keyLengthAnalysis,
    columns,
    key,
    plaintext,
    chiSquared: chiSquared(plaintext)
  };
}
