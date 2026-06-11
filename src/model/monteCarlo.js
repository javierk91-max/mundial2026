import { simulateMatch } from './matchPredictor.js';
import { computeGroupStandings, getBestThirds } from '../utils/standings.js';
import { resolveKnockoutTeams } from '../utils/bracket.js';

// Ejecuta N simulaciones del torneo completo
export function runSimulation(
  teams, allStats, ratings, groups, groupMatches, knockoutResults,
  numSimulations = 10000
) {
  const teamsMap = {};
  for (const t of teams) teamsMap[t.id] = t;

  const counts = {};
  for (const t of teams) {
    counts[t.id] = { champion: 0, final: 0, semi: 0, quarter: 0, r16: 0, r32: 0 };
  }

  for (let sim = 0; sim < numSimulations; sim++) {
    simulateOnce(teamsMap, allStats, ratings, groups, groupMatches, knockoutResults, counts);
  }

  const results = teams.map(t => ({
    teamId: t.id,
    name: t.name,
    flag: t.flag,
    champion: counts[t.id].champion / numSimulations,
    final: counts[t.id].final / numSimulations,
    semi: counts[t.id].semi / numSimulations,
    quarter: counts[t.id].quarter / numSimulations,
  }));

  results.sort((a, b) => b.champion - a.champion);
  return results;
}

function simulateOnce(teamsMap, allStats, ratings, groups, groupMatches, knockoutResults, counts) {
  // 1. Simular fase de grupos (respetando resultados reales)
  const simulatedGroupResults = {};
  for (const [groupId, teamIds] of Object.entries(groups)) {
    simulatedGroupResults[groupId] = [];
    const matches = groupMatches[groupId] || [];
    for (const match of matches) {
      if (match.scoreA !== null && match.scoreB !== null) {
        simulatedGroupResults[groupId].push({
          home: match.home,
          away: match.away,
          scoreA: match.scoreA,
          scoreB: match.scoreB
        });
      } else {
        const rA = ratings[match.home] || 50;
        const rB = ratings[match.away] || 50;
        const sA = allStats[match.home] || { offensive: 50, defensive: 50 };
        const sB = allStats[match.away] || { offensive: 50, defensive: 50 };
        const result = simulateMatch(rA, rB, sA, sB, true);
        simulatedGroupResults[groupId].push({
          home: match.home,
          away: match.away,
          scoreA: result.goalsA,
          scoreB: result.goalsB
        });
      }
    }
  }

  // 2. Calcular standings de cada grupo
  const allStandings = {};
  for (const [groupId, teamIds] of Object.entries(groups)) {
    allStandings[groupId] = computeGroupStandings(teamIds, simulatedGroupResults[groupId]);
  }

  // 3. Determinar clasificados
  const qualified = {};
  const thirdPlaceTeams = [];
  for (const [groupId, standings] of Object.entries(allStandings)) {
    qualified[`1${groupId}`] = standings[0]?.teamId;
    qualified[`2${groupId}`] = standings[1]?.teamId;
    if (standings[2]) {
      thirdPlaceTeams.push({ ...standings[2], group: groupId });
    }
  }

  const bestThirds = getBestThirds(thirdPlaceTeams);
  bestThirds.forEach((t, i) => {
    qualified[`3_${i + 1}`] = t.teamId;
  });

  // 4. Simular eliminatorias
  const knockoutTeams = resolveKnockoutTeams(qualified);
  const rounds = ['round32', 'round16', 'quarters', 'semis', 'final'];
  const roundLabels = { round32: 'r32', round16: 'r16', quarters: 'quarter', semis: 'semi', final: 'final' };

  let currentResults = { ...knockoutTeams };

  for (const round of rounds) {
    const matchIds = getMatchIdsForRound(round);
    for (const matchId of matchIds) {
      const homeId = currentResults[`home:${matchId}`];
      const awayId = currentResults[`away:${matchId}`];
      if (!homeId || !awayId) continue;

      // Verificar si hay resultado real
      const realResult = knockoutResults[matchId];
      let winnerId;
      let loserId;

      if (realResult && realResult.scoreA !== null && realResult.scoreB !== null) {
        winnerId = realResult.scoreA > realResult.scoreB ? homeId :
                   realResult.scoreB > realResult.scoreA ? awayId :
                   (realResult.penaltyWinner || homeId);
        loserId = winnerId === homeId ? awayId : homeId;
      } else {
        const rA = ratings[homeId] || 50;
        const rB = ratings[awayId] || 50;
        const sA = allStats[homeId] || { offensive: 50, defensive: 50 };
        const sB = allStats[awayId] || { offensive: 50, defensive: 50 };
        const result = simulateMatch(rA, rB, sA, sB, false);
        winnerId = result.winner === 'home' ? homeId : awayId;
        loserId = winnerId === homeId ? awayId : homeId;
      }

      currentResults[`W:${matchId}`] = winnerId;
      currentResults[`L:${matchId}`] = loserId;

      // Propagar al siguiente round
      propagateWinner(currentResults, matchId, winnerId, loserId);

      const label = roundLabels[round];
      if (label && counts[homeId]) counts[homeId][label]++;
      if (label && counts[awayId]) counts[awayId][label]++;
    }
  }

  // Registrar campeón y finalista
  const champion = currentResults['W:FIN'];
  const finalist = currentResults['L:FIN'];
  if (champion && counts[champion]) {
    counts[champion].champion++;
    counts[champion].final++;
    counts[champion].semi++;
    counts[champion].quarter++;
  }
  if (finalist && counts[finalist]) {
    counts[finalist].final++;
    counts[finalist].semi++;
    counts[finalist].quarter++;
  }

  // Semifinalistas perdedores
  const semiLosers = [currentResults['L:SF-1'], currentResults['L:SF-2']];
  for (const t of semiLosers) {
    if (t && counts[t]) {
      counts[t].semi++;
      counts[t].quarter++;
    }
  }

  // Cuartofinalistas perdedores
  for (let i = 1; i <= 4; i++) {
    const loser = currentResults[`L:QF-${i}`];
    if (loser && counts[loser]) {
      counts[loser].quarter++;
    }
  }
}

function propagateWinner(results, matchId, winnerId, loserId) {
  for (const key of Object.keys(results)) {
    if (results[key] === `W:${matchId}`) results[key] = winnerId;
    if (results[key] === `L:${matchId}`) results[key] = loserId;
  }
}

const BRACKET_ROUNDS = {
  round32: ['R32-1','R32-2','R32-3','R32-4','R32-5','R32-6','R32-7','R32-8',
             'R32-9','R32-10','R32-11','R32-12','R32-13','R32-14','R32-15','R32-16'],
  round16: ['R16-1','R16-2','R16-3','R16-4','R16-5','R16-6','R16-7','R16-8'],
  quarters: ['QF-1','QF-2','QF-3','QF-4'],
  semis: ['SF-1','SF-2'],
  final: ['FIN']
};

function getMatchIdsForRound(round) {
  return BRACKET_ROUNDS[round] || [];
}
