import './Dashboard.css';

export default function Dashboard({ simulationResults, teams, allStats, ratings }) {
  if (!simulationResults || simulationResults.length === 0) {
    return (
      <div className="dashboard">
        <div className="dash-card dash-champion">
          <p className="dash-label">Presiona "Recalcular" para ejecutar la simulación</p>
        </div>
      </div>
    );
  }

  const champion = simulationResults[0];
  const top5 = simulationResults.slice(0, 5);
  const darkHorses = simulationResults
    .filter(t => {
      const team = teams.find(x => x.id === t.teamId);
      return team && team.fifaRanking > 15;
    })
    .filter(t => t.champion > 0.005)
    .slice(0, 3);

  const bestAttack = [...teams]
    .sort((a, b) => (allStats[b.id]?.offensive || 0) - (allStats[a.id]?.offensive || 0))
    .slice(0, 3);
  const bestDefense = [...teams]
    .sort((a, b) => (allStats[b.id]?.defensive || 0) - (allStats[a.id]?.defensive || 0))
    .slice(0, 3);

  return (
    <div className="dashboard">
      <div className="dash-card dash-champion">
        <div className="dash-label">Campeón Más Probable</div>
        <div className="champion-display">
          <span className="champion-flag">{champion.flag}</span>
          <div>
            <div className="champion-name">{champion.name}</div>
            <div className="champion-prob">{(champion.champion * 100).toFixed(1)}%</div>
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-label">Top 5 Favoritos</div>
        <div className="top5-list">
          {top5.map((t, i) => (
            <div key={t.teamId} className="top5-item">
              <span className="top5-rank">
                {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}
              </span>
              <span className="top5-flag">{t.flag}</span>
              <span className="top5-name">{t.name}</span>
              <span className="top5-bar">
                <span
                  className="top5-bar-fill"
                  style={{ width: `${Math.min(100, t.champion * 100 / champion.champion * 100)}%` }}
                />
              </span>
              <span className="top5-pct">{(t.champion * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>

      <div className="dash-row">
        <div className="dash-card dash-small">
          <div className="dash-label">Mejor Ataque Proyectado</div>
          {bestAttack.map(t => (
            <div key={t.id} className="stat-item">
              <span>{t.flag} {t.name}</span>
              <span className="stat-value">{allStats[t.id]?.offensive}</span>
            </div>
          ))}
        </div>

        <div className="dash-card dash-small">
          <div className="dash-label">Mejor Defensa Proyectada</div>
          {bestDefense.map(t => (
            <div key={t.id} className="stat-item">
              <span>{t.flag} {t.name}</span>
              <span className="stat-value">{allStats[t.id]?.defensive}</span>
            </div>
          ))}
        </div>

        <div className="dash-card dash-small">
          <div className="dash-label">Sorpresas Potenciales</div>
          {darkHorses.length > 0 ? darkHorses.map(t => (
            <div key={t.teamId} className="stat-item">
              <span>{t.flag} {t.name}</span>
              <span className="stat-value surprise">{(t.champion * 100).toFixed(1)}%</span>
            </div>
          )) : (
            <p className="no-data">Sin sorpresas aún</p>
          )}
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-label">Probabilidades Completas</div>
        <div className="prob-table-wrap">
          <table className="prob-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Selección</th>
                <th>Campeón</th>
                <th>Final</th>
                <th>Semifinal</th>
                <th>Cuartos</th>
              </tr>
            </thead>
            <tbody>
              {simulationResults.map((t, i) => (
                <tr key={t.teamId}>
                  <td className="rank-cell">{i + 1}</td>
                  <td className="team-cell">{t.flag} {t.name}</td>
                  <td className="pct-cell champion-col">{(t.champion * 100).toFixed(1)}%</td>
                  <td className="pct-cell">{(t.final * 100).toFixed(1)}%</td>
                  <td className="pct-cell">{(t.semi * 100).toFixed(1)}%</td>
                  <td className="pct-cell">{(t.quarter * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
