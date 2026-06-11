// Calcula la tabla de posiciones de un grupo
export function computeGroupStandings(teamIds, results) {
  const stats = {};
  for (const id of teamIds) {
    stats[id] = { teamId: id, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0 };
  }

  for (const r of results) {
    if (r.scoreA === null || r.scoreB === null) continue;
    const home = stats[r.home];
    const away = stats[r.away];
    if (!home || !away) continue;

    home.played++;
    away.played++;
    home.gf += r.scoreA;
    home.ga += r.scoreB;
    away.gf += r.scoreB;
    away.ga += r.scoreA;

    if (r.scoreA > r.scoreB) {
      home.won++;
      home.points += 3;
      away.lost++;
    } else if (r.scoreA < r.scoreB) {
      away.won++;
      away.points += 3;
      home.lost++;
    } else {
      home.drawn++;
      away.drawn++;
      home.points += 1;
      away.points += 1;
    }
  }

  for (const id of teamIds) {
    stats[id].gd = stats[id].gf - stats[id].ga;
  }

  // Ordenar: puntos > diferencia de gol > goles a favor
  const sorted = teamIds
    .map(id => stats[id])
    .sort((a, b) =>
      b.points - a.points ||
      b.gd - a.gd ||
      b.gf - a.gf ||
      a.teamId.localeCompare(b.teamId)
    );

  return sorted;
}

// Selecciona los 8 mejores terceros de los 12 grupos
export function getBestThirds(thirdPlaceTeams) {
  return [...thirdPlaceTeams]
    .sort((a, b) =>
      b.points - a.points ||
      b.gd - a.gd ||
      b.gf - a.gf
    )
    .slice(0, 8);
}

// Genera los partidos de fase de grupos (round robin) para un grupo
export function generateGroupMatches(groupId, teamIds) {
  const matches = [];
  const dates = ['2026-06-11', '2026-06-12', '2026-06-16', '2026-06-17', '2026-06-21', '2026-06-22'];
  let dateIdx = 0;

  for (let i = 0; i < teamIds.length; i++) {
    for (let j = i + 1; j < teamIds.length; j++) {
      matches.push({
        id: `GS-${groupId}-${teamIds[i]}-${teamIds[j]}`,
        group: groupId,
        phase: 'group',
        home: teamIds[i],
        away: teamIds[j],
        date: dates[dateIdx % dates.length],
        scoreA: null,
        scoreB: null,
      });
      dateIdx++;
    }
  }
  return matches;
}
