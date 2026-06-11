import bracketTemplate from '../data/bracketTemplate.json';

// Resuelve qué equipos van en cada slot del bracket
export function resolveKnockoutTeams(qualified) {
  const resolved = {};

  for (const match of bracketTemplate.round32) {
    const homeKey = match.home;
    const awayKey = match.away;
    resolved[`home:${match.id}`] = qualified[homeKey] || null;
    resolved[`away:${match.id}`] = qualified[awayKey] || null;
  }

  const laterRounds = [
    ...bracketTemplate.round16,
    ...bracketTemplate.quarters,
    ...bracketTemplate.semis,
    ...bracketTemplate.thirdPlace,
    ...bracketTemplate.final,
  ];

  for (const match of laterRounds) {
    resolved[`home:${match.id}`] = match.home;
    resolved[`away:${match.id}`] = match.away;
  }

  return resolved;
}

// Propaga un resultado de knockout hacia las siguientes rondas
export function propagateKnockoutResult(knockoutTeams, matchId, winnerId, loserId) {
  const updated = { ...knockoutTeams };
  updated[`W:${matchId}`] = winnerId;
  updated[`L:${matchId}`] = loserId;

  // Reemplazar referencias W:matchId y L:matchId en las claves home/away
  for (const key of Object.keys(updated)) {
    if (updated[key] === `W:${matchId}`) updated[key] = winnerId;
    if (updated[key] === `L:${matchId}`) updated[key] = loserId;
  }

  return updated;
}

export function getAllKnockoutMatches() {
  return [
    ...bracketTemplate.round32.map(m => ({ ...m, round: 'round32', roundName: 'Ronda de 32' })),
    ...bracketTemplate.round16.map(m => ({ ...m, round: 'round16', roundName: 'Octavos de Final' })),
    ...bracketTemplate.quarters.map(m => ({ ...m, round: 'quarters', roundName: 'Cuartos de Final' })),
    ...bracketTemplate.semis.map(m => ({ ...m, round: 'semis', roundName: 'Semifinales' })),
    ...bracketTemplate.thirdPlace.map(m => ({ ...m, round: 'thirdPlace', roundName: 'Tercer Lugar' })),
    ...bracketTemplate.final.map(m => ({ ...m, round: 'final', roundName: 'Final' })),
  ];
}
