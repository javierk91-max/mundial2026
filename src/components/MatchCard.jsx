import { useState } from 'react';
import './MatchCard.css';

export default function MatchCard({ match, teamA, teamB, prediction, onSaveResult }) {
  const [scoreA, setScoreA] = useState(match.scoreA !== null ? String(match.scoreA) : '');
  const [scoreB, setScoreB] = useState(match.scoreB !== null ? String(match.scoreB) : '');
  const [editing, setEditing] = useState(false);

  if (!teamA || !teamB) return null;

  const hasResult = match.scoreA !== null && match.scoreB !== null;

  const handleSave = () => {
    const a = parseInt(scoreA, 10);
    const b = parseInt(scoreB, 10);
    if (!isNaN(a) && !isNaN(b) && a >= 0 && b >= 0) {
      onSaveResult(match.id, a, b);
      setEditing(false);
    }
  };

  const handleClear = () => {
    onSaveResult(match.id, null, null);
    setScoreA('');
    setScoreB('');
    setEditing(false);
  };

  return (
    <div className={`match-card ${hasResult ? 'has-result' : ''}`}>
      <div className="match-meta">
        <span className="match-date">{match.date}</span>
        {match.group && <span className="match-group">Grupo {match.group}</span>}
      </div>

      <div className="match-teams">
        <div className={`match-team ${hasResult && match.scoreA > match.scoreB ? 'winner' : ''}`}>
          <span className="team-flag">{teamA.flag}</span>
          <span className="team-code">{teamA.code}</span>
        </div>

        <div className="match-score-area">
          {editing ? (
            <div className="score-inputs">
              <input
                type="number"
                min="0"
                max="20"
                value={scoreA}
                onChange={e => setScoreA(e.target.value)}
                className="score-input"
              />
              <span className="score-sep">-</span>
              <input
                type="number"
                min="0"
                max="20"
                value={scoreB}
                onChange={e => setScoreB(e.target.value)}
                className="score-input"
              />
            </div>
          ) : hasResult ? (
            <div className="score-display" onClick={() => setEditing(true)}>
              <span className="score-num">{match.scoreA}</span>
              <span className="score-sep">-</span>
              <span className="score-num">{match.scoreB}</span>
            </div>
          ) : (
            <div className="score-display predicted" onClick={() => setEditing(true)}>
              <span className="score-predicted">{prediction?.probableScore || 'vs'}</span>
              {prediction?.scoreProbability > 0 && (
                <span className="score-prob-pct">{prediction.scoreProbability}%</span>
              )}
            </div>
          )}
        </div>

        <div className={`match-team ${hasResult && match.scoreB > match.scoreA ? 'winner' : ''}`}>
          <span className="team-code">{teamB.code}</span>
          <span className="team-flag">{teamB.flag}</span>
        </div>
      </div>

      {editing && (
        <div className="match-edit-actions">
          <button className="btn-sm btn-save" onClick={handleSave}>Guardar</button>
          {hasResult && <button className="btn-sm btn-clear" onClick={handleClear}>Borrar</button>}
          <button className="btn-sm btn-cancel" onClick={() => {
            setScoreA(match.scoreA !== null ? String(match.scoreA) : '');
            setScoreB(match.scoreB !== null ? String(match.scoreB) : '');
            setEditing(false);
          }}>Cancelar</button>
        </div>
      )}

      {prediction && !editing && (
        <div className="match-prediction">
          <div className="prob-bar">
            <div
              className="prob-seg prob-a"
              style={{ width: `${prediction.pWinA * 100}%` }}
              title={`${teamA.code}: ${(prediction.pWinA * 100).toFixed(0)}%`}
            />
            {prediction.pDraw > 0 && (
              <div
                className="prob-seg prob-draw"
                style={{ width: `${prediction.pDraw * 100}%` }}
                title={`Empate: ${(prediction.pDraw * 100).toFixed(0)}%`}
              />
            )}
            <div
              className="prob-seg prob-b"
              style={{ width: `${prediction.pWinB * 100}%` }}
              title={`${teamB.code}: ${(prediction.pWinB * 100).toFixed(0)}%`}
            />
          </div>
          <div className="prob-labels">
            <span>{(prediction.pWinA * 100).toFixed(0)}%</span>
            {prediction.pDraw > 0 && <span>{(prediction.pDraw * 100).toFixed(0)}%</span>}
            <span>{(prediction.pWinB * 100).toFixed(0)}%</span>
          </div>
        </div>
      )}

      {!editing && !hasResult && (
        <button className="btn-edit-score" onClick={() => setEditing(true)}>
          Ingresar resultado
        </button>
      )}
    </div>
  );
}
