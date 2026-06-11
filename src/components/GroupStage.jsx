import { useState } from 'react';
import GroupTable from './GroupTable';
import MatchCard from './MatchCard';
import { computeGroupStandings } from '../utils/standings';
import './GroupStage.css';

export default function GroupStage({ groups, groupMatches, teamsMap, ratings, allStats, predictions, onSaveResult }) {
  const groupIds = Object.keys(groups).sort();
  const [selectedGroup, setSelectedGroup] = useState('A');

  const teamIds = groups[selectedGroup] || [];
  const matches = groupMatches[selectedGroup] || [];
  const results = matches.map(m => ({
    home: m.home,
    away: m.away,
    scoreA: m.scoreA,
    scoreB: m.scoreB,
  }));
  const standings = computeGroupStandings(teamIds, results);

  return (
    <div className="group-stage">
      <div className="group-tabs">
        {groupIds.map(gid => (
          <button
            key={gid}
            className={`group-tab ${gid === selectedGroup ? 'active' : ''}`}
            onClick={() => setSelectedGroup(gid)}
          >
            {gid}
          </button>
        ))}
      </div>

      <div className="group-content">
        <div className="group-header">
          <h2>Grupo {selectedGroup}</h2>
          <div className="group-legend">
            <span className="legend-item qualified-legend">Clasificado directo</span>
            <span className="legend-item third-legend">Posible mejor tercero</span>
          </div>
        </div>

        <GroupTable standings={standings} teamsMap={teamsMap} />

        <div className="group-matches">
          <h3>Partidos</h3>
          <div className="matches-grid">
            {matches.map(match => {
              const predKey = `${match.home}-${match.away}`;
              return (
                <MatchCard
                  key={match.id}
                  match={match}
                  teamA={teamsMap[match.home]}
                  teamB={teamsMap[match.away]}
                  prediction={predictions[predKey]}
                  onSaveResult={onSaveResult}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
