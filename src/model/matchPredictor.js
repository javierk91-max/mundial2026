import modelConfig from '../data/modelConfig.json';

// Distribución real de goles por partido en Mundiales 2014-2022:
// 0 goles: ~7.5%, 1: ~22%, 2: ~27%, 3: ~22%, 4: ~12%, 5: ~5%, 6+: ~4%
// Promedio: ~2.6 goles/partido
// ~8% de partidos terminan 0-0
// ~17% terminan 1-0, ~14% terminan 1-1, ~13% terminan 2-1, ~11% terminan 2-0
// En fase de grupos hay más goleadas que en eliminatorias

function poissonRandom(lambda) {
  if (lambda <= 0) return 0;
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= Math.random();
  } while (p > L);
  return k - 1;
}

function poissonPMF(k, lambda) {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  let logP = -lambda + k * Math.log(lambda);
  for (let i = 2; i <= k; i++) logP -= Math.log(i);
  return Math.exp(logP);
}

// Convierte stats (rango ~55-93) a un multiplicador de ataque/defensa
// con más dispersión que la fórmula anterior
function statToMultiplier(stat) {
  // Mapea [50, 100] → [0.55, 1.55] con curva exponencial suave
  const normalized = (stat - 50) / 50;
  return 0.55 + normalized * normalized * 0.45 + normalized * 0.55;
}

export function expectedGoals(ratingA, ratingB, statsA, statsB) {
  const avgPerTeam = modelConfig.avgGoalsPerMatch / 2; // ~1.325

  // Multiplicadores de ataque y defensa con más dispersión
  const attackA = statToMultiplier(statsA.offensive);
  const attackB = statToMultiplier(statsB.offensive);
  const defenseA = statToMultiplier(statsA.defensive);
  const defenseB = statToMultiplier(statsB.defensive);

  // xG = base * (ataque propio / defensa rival) * factor de rating global
  const ratingDiff = (ratingA - ratingB) / 100;

  let xgA = avgPerTeam * (attackA / defenseB) * (1 + ratingDiff * 0.4);
  let xgB = avgPerTeam * (attackB / defenseA) * (1 - ratingDiff * 0.4);

  // Bonus de localía
  xgA *= (1 + (statsA.homeAdvantage || 0));
  xgB *= (1 - (statsA.homeAdvantage || 0) * 0.3);

  // En mundiales reales las goleadas existen: no aplanar tanto los extremos
  xgA = Math.max(0.15, Math.min(5.0, xgA));
  xgB = Math.max(0.15, Math.min(5.0, xgB));

  return { xgA, xgB };
}

// PRNG determinista basado en semilla (para que cada partido tenga un marcador
// diferente pero estable entre renders)
function seededRandom(seed) {
  let h = seed | 0;
  return function() {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0;
  }
  return hash;
}

// Genera un Poisson random con PRNG seeded
function poissonRandomSeeded(lambda, rng) {
  if (lambda <= 0) return 0;
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rng();
  } while (p > L);
  return k - 1;
}

// Simula un marcador probable para este partido específico.
// Usa una semilla basada en los IDs de los equipos para que sea
// determinista (mismo resultado cada vez) pero diferente por partido.
function sampleProbableScore(xgA, xgB, teamAId, teamBId) {
  const seed = hashString(`${teamAId}-${teamBId}-2026`);
  const rng = seededRandom(seed);

  const scoreA = poissonRandomSeeded(xgA, rng);
  const scoreB = poissonRandomSeeded(xgB, rng);

  const p = poissonPMF(scoreA, xgA) * poissonPMF(scoreB, xgB);
  return { scoreA, scoreB, probability: p };
}

export function matchProbabilities(ratingA, ratingB, statsA, statsB, isGroupStage = true, teamAId = 'A', teamBId = 'B') {
  const { xgA, xgB } = expectedGoals(ratingA, ratingB, statsA, statsB);

  let pWinA = 0, pDraw = 0, pWinB = 0;
  const maxGoals = 8;

  for (let a = 0; a <= maxGoals; a++) {
    for (let b = 0; b <= maxGoals; b++) {
      const p = poissonPMF(a, xgA) * poissonPMF(b, xgB);
      if (a > b) pWinA += p;
      else if (a === b) pDraw += p;
      else pWinB += p;
    }
  }

  const total = pWinA + pDraw + pWinB;
  pWinA /= total;
  pDraw /= total;
  pWinB /= total;

  if (!isGroupStage) {
    const drawSplit = pDraw;
    const advantageA = pWinA / (pWinA + pWinB);
    pWinA += drawSplit * advantageA;
    pWinB += drawSplit * (1 - advantageA);
    pDraw = 0;
  }

  const likelyScore = sampleProbableScore(xgA, xgB, teamAId, teamBId);

  return {
    pWinA: Math.round(pWinA * 1000) / 1000,
    pDraw: isGroupStage ? Math.round(pDraw * 1000) / 1000 : 0,
    pWinB: Math.round(pWinB * 1000) / 1000,
    xgA: Math.round(xgA * 100) / 100,
    xgB: Math.round(xgB * 100) / 100,
    probableScore: `${likelyScore.scoreA}-${likelyScore.scoreB}`,
    scoreProbability: Math.round(likelyScore.probability * 100),
    projectedWinner: pWinA >= pWinB ? 'home' : 'away'
  };
}

export function simulateMatch(ratingA, ratingB, statsA, statsB, isGroupStage = true) {
  const { xgA, xgB } = expectedGoals(ratingA, ratingB, statsA, statsB);
  let goalsA = poissonRandom(xgA);
  let goalsB = poissonRandom(xgB);

  if (!isGroupStage && goalsA === goalsB) {
    // Prórroga + penales: ligera ventaja al mejor rankeado
    const advantage = ratingA > ratingB ? 0.55 : 0.45;
    if (Math.random() < advantage) {
      goalsA += 1;
    } else {
      goalsB += 1;
    }
  }

  return { goalsA, goalsB, winner: goalsA > goalsB ? 'home' : goalsA < goalsB ? 'away' : 'draw' };
}
