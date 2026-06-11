import modelConfig from '../data/modelConfig.json';

// Convierte ranking FIFA a un puntaje 0-100 (rank 1 = 100, rank 48 = ~52)
function rankingToScore(rank) {
  return Math.max(0, 100 - (rank - 1) * 1.0);
}

export function calculateTeamRating(team, stats, tournamentMomentum = {}) {
  const w = modelConfig.weights;
  const rankScore = rankingToScore(team.fifaRanking);
  const momentum = tournamentMomentum[team.id] || 50;

  const rating =
    rankScore * w.fifaRanking +
    stats.offensive * w.offensive +
    stats.defensive * w.defensive +
    stats.form * w.form +
    stats.squadValue * w.squadValue +
    (50 + stats.homeAdvantage * 500) * w.homeAdvantage +
    momentum * w.momentum;

  // Penalización por lesiones de jugadores clave
  const injuryPenalty = stats.injuries.length * 2;

  return Math.max(10, rating - injuryPenalty);
}

export function calculateAllRatings(teams, allStats, tournamentMomentum = {}) {
  const ratings = {};
  for (const team of teams) {
    const stats = allStats[team.id];
    if (stats) {
      ratings[team.id] = calculateTeamRating(team, stats, tournamentMomentum);
    }
  }
  return ratings;
}

// Actualiza momentum basado en resultados del torneo
export function updateMomentum(currentMomentum, teamId, goalsFor, goalsAgainst, won) {
  const prev = currentMomentum[teamId] || 50;
  let delta = 0;
  if (won) delta += 8;
  else if (goalsFor === goalsAgainst) delta += 2;
  else delta -= 5;

  delta += (goalsFor - goalsAgainst) * 2;

  const next = prev * modelConfig.momentumDecay + delta;
  return { ...currentMomentum, [teamId]: Math.max(10, Math.min(100, next)) };
}
