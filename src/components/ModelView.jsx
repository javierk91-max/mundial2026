import { useState } from 'react';
import modelConfig from '../data/modelConfig.json';
import './ModelView.css';

export default function ModelView({ teams, allStats, ratings, onUpdateStats }) {
  const [selectedTeam, setSelectedTeam] = useState(teams[0]?.id || '');
  const [editingStats, setEditingStats] = useState(null);

  const sortedTeams = [...teams].sort((a, b) => (ratings[b.id] || 0) - (ratings[a.id] || 0));

  const handleEdit = (teamId) => {
    setEditingStats({ ...allStats[teamId] });
    setSelectedTeam(teamId);
  };

  const handleSave = () => {
    if (editingStats && selectedTeam) {
      onUpdateStats(selectedTeam, editingStats);
      setEditingStats(null);
    }
  };

  return (
    <div className="model-view">
      <div className="model-explanation">
        <h2>Modelo Predictivo</h2>
        <p className="model-desc">{modelConfig.description}</p>

        <div className="weights-grid">
          {Object.entries(modelConfig.weights).map(([key, val]) => (
            <div key={key} className="weight-item">
              <span className="weight-name">{formatWeightName(key)}</span>
              <div className="weight-bar-bg">
                <div className="weight-bar-fill" style={{ width: `${val * 100 * 3}%` }} />
              </div>
              <span className="weight-value">{(val * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      </div>

      <div className="model-ratings">
        <h3>Ratings por Selección</h3>
        <div className="ratings-table-wrap">
          <table className="ratings-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Selección</th>
                <th>Rating</th>
                <th>OFE</th>
                <th>DEF</th>
                <th>Forma</th>
                <th>Plantel</th>
                <th>Localía</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sortedTeams.map((team, i) => {
                const stats = allStats[team.id];
                const rating = ratings[team.id] || 0;
                return (
                  <tr key={team.id} className={selectedTeam === team.id ? 'selected-row' : ''}>
                    <td className="rank-cell">{i + 1}</td>
                    <td className="team-cell-tbl">{team.flag} {team.name}</td>
                    <td className="rating-cell">{rating.toFixed(1)}</td>
                    <td>{stats?.offensive || '-'}</td>
                    <td>{stats?.defensive || '-'}</td>
                    <td>{stats?.form || '-'}</td>
                    <td>{stats?.squadValue || '-'}</td>
                    <td>{stats?.homeAdvantage > 0 ? `+${(stats.homeAdvantage * 100).toFixed(0)}%` : '-'}</td>
                    <td>
                      <button className="btn-sm btn-edit" onClick={() => handleEdit(team.id)}>
                        Editar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editingStats && (
        <div className="edit-overlay" onClick={() => setEditingStats(null)}>
          <div className="edit-modal" onClick={e => e.stopPropagation()}>
            <h3>Editar: {teams.find(t => t.id === selectedTeam)?.flag} {teams.find(t => t.id === selectedTeam)?.name}</h3>
            <div className="edit-fields">
              {[
                ['offensive', 'Ofensivo', 0, 100],
                ['defensive', 'Defensivo', 0, 100],
                ['form', 'Forma', 0, 100],
                ['squadValue', 'Valor Plantel', 0, 100],
                ['homeAdvantage', 'Ventaja Localía', 0, 0.2],
              ].map(([key, label, min, max]) => (
                <div key={key} className="edit-field">
                  <label>{label}</label>
                  <input
                    type="number"
                    min={min}
                    max={max}
                    step={key === 'homeAdvantage' ? 0.01 : 1}
                    value={editingStats[key]}
                    onChange={e => setEditingStats({
                      ...editingStats,
                      [key]: parseFloat(e.target.value) || 0
                    })}
                  />
                </div>
              ))}

              <div className="edit-field">
                <label>Jugadores Clave</label>
                <input
                  type="text"
                  value={editingStats.keyPlayers?.join(', ') || ''}
                  onChange={e => setEditingStats({
                    ...editingStats,
                    keyPlayers: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                  })}
                />
              </div>

              <div className="edit-field">
                <label>Lesiones / Ausencias</label>
                <input
                  type="text"
                  value={editingStats.injuries?.join(', ') || ''}
                  onChange={e => setEditingStats({
                    ...editingStats,
                    injuries: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                  })}
                  placeholder="Nombre1, Nombre2..."
                />
              </div>
            </div>

            <div className="edit-actions">
              <button className="btn btn-primary" onClick={handleSave}>Guardar</button>
              <button className="btn btn-secondary" onClick={() => setEditingStats(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatWeightName(key) {
  const names = {
    fifaRanking: 'Ranking FIFA',
    offensive: 'Ofensivo',
    defensive: 'Defensivo',
    form: 'Forma',
    squadValue: 'Valor Plantel',
    homeAdvantage: 'Localía',
    momentum: 'Momentum',
  };
  return names[key] || key;
}
