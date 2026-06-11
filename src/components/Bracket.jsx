import { useState } from 'react';
import { getAllKnockoutMatches } from '../utils/bracket';
import MatchCard from './MatchCard';
import './Bracket.css';

const ROUND_ORDER = ['round32', 'round16', 'quarters', 'semis', 'thirdPlace', 'final'];
const ROUND_NAMES = {
  round32: 'Ronda de 32',
  round16: 'Octavos de Final',
  quarters: 'Cuartos de Final',
  semis: 'Semifinales',
  thirdPlace: 'Tercer Lugar',
  final: 'Final'
};

export default function Bracket({ knockoutTeams, knockoutResults, teamsMap, predictions, onSaveKnockoutResult }) {
  const [selectedRound, setSelectedRound] = useState('round32');
  const allMatches = getAllKnockoutMatches();

  const matchesForRound = allMatches.filter(m => m.round === selectedRound);

  return (
    <div className="bracket">
      <div className="round-tabs">
        {ROUND_ORDER.map(round => (
          <button
            key={round}
            className={`round-tab ${round === selectedRound ? 'active' : ''}`}
            onClick={() => setSelectedRound(round)}
          >
            {ROUND_NAMES[round]}
          </button>
        ))}
      </div>

      <div className="bracket-content">
        <h2>{ROUND_NAMES[selectedRound]}</h2>

        <div className="bracket-matches">
          {matchesForRound.map(match => {
            const homeTeamId = knockoutTeams[`home:${match.id}`];
            const awayTeamId = knockoutTeams[`away:${match.id}`];

            const isResolved = homeTeamId && awayTeamId &&
              !homeTeamId.startsWith('W:') && !homeTeamId.startsWith('L:') &&
              !awayTeamId.startsWith('W:') && !awayTeamId.startsWith('L:');

            const teamA = isResolved ? teamsMap[homeTeamId] : null;
            const teamB = isResolved ? teamsMap[awayTeamId] : null;

            const result = knockoutResults[match.id] || { scoreA: null, scoreB: null };
            const matchData = {
              ...match,
              home: homeTeamId,
              away: awayTeamId,
              scoreA: result.scoreA,
              scoreB: result.scoreB,
              phase: 'knockout',
            };

            const predKey = `${homeTeamId}-${awayTeamId}`;

            if (!isResolved) {
              return (
                <div key={match.id} className="match-card pending-match">
                  <div className="match-meta">
                    <span className="match-group">{match.id}</span>
                  </div>
                  <div className="match-teams">
                    <div className="match-team">
                      <span className="team-flag">❓</span>
                      <span className="team-code pending-team">
                        {homeTeamId || 'TBD'}
                      </span>
                    </div>
                    <div className="match-score-area">
                      <span className="score-predicted">vs</span>
                    </div>
                    <div className="match-team" style={{justifyContent:'flex-end'}}>
                      <span className="team-code pending-team">
                        {awayTeamId || 'TBD'}
                      </span>
                      <span className="team-flag">❓</span>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <MatchCard
                key={match.id}
                match={matchData}
                teamA={teamA}
                teamB={teamB}
                prediction={predictions[predKey]}
                onSaveResult={(id, a, b) => onSaveKnockoutResult(id, a, b, homeTeamId, awayTeamId)}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
