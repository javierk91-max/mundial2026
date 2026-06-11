import { useState, useEffect, useCallback, useMemo } from 'react';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import GroupStage from './components/GroupStage';
import Bracket from './components/Bracket';
import ModelView from './components/ModelView';

import teamsData from './data/teams.json';
import groupsData from './data/groups.json';
import teamStatsData from './data/teamStats.json';

import { calculateAllRatings, updateMomentum } from './model/ratings';
import { matchProbabilities } from './model/matchPredictor';
import { runSimulation } from './model/monteCarlo';
import { generateGroupMatches, computeGroupStandings, getBestThirds } from './utils/standings';
import { resolveKnockoutTeams, propagateKnockoutResult, getAllKnockoutMatches } from './utils/bracket';
import { saveState, loadState, clearState } from './utils/storage';

import './App.css';

function initGroupMatches(groups) {
  const gm = {};
  for (const [gid, teamIds] of Object.entries(groups)) {
    gm[gid] = generateGroupMatches(gid, teamIds);
  }
  return gm;
}

function buildTeamsMap(teams) {
  const map = {};
  for (const t of teams) map[t.id] = t;
  return map;
}

export default function App() {
  const teamsMap = useMemo(() => buildTeamsMap(teamsData), []);

  const [allStats, setAllStats] = useState(() => {
    const saved = loadState();
    return saved?.allStats || { ...teamStatsData };
  });

  const [groupMatches, setGroupMatches] = useState(() => {
    const saved = loadState();
    return saved?.groupMatches || initGroupMatches(groupsData);
  });

  const [knockoutResults, setKnockoutResults] = useState(() => {
    const saved = loadState();
    return saved?.knockoutResults || {};
  });

  const [momentum, setMomentum] = useState(() => {
    const saved = loadState();
    return saved?.momentum || {};
  });

  const [simulationResults, setSimulationResults] = useState(() => {
    const saved = loadState();
    return saved?.simulationResults || [];
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSimulating, setIsSimulating] = useState(false);

  const ratings = useMemo(
    () => calculateAllRatings(teamsData, allStats, momentum),
    [allStats, momentum]
  );

  const { knockoutTeams } = useMemo(() => {
    const q = {};
    const thirdPlaceTeams = [];

    for (const [gid, teamIds] of Object.entries(groupsData)) {
      const matches = groupMatches[gid] || [];
      const results = matches.map(m => ({
        home: m.home, away: m.away, scoreA: m.scoreA, scoreB: m.scoreB
      }));
      const standings = computeGroupStandings(teamIds, results);

      q[`1${gid}`] = standings[0]?.teamId;
      q[`2${gid}`] = standings[1]?.teamId;
      if (standings[2]) {
        thirdPlaceTeams.push({ ...standings[2], group: gid });
      }
    }

    const bestThirds = getBestThirds(thirdPlaceTeams);
    bestThirds.forEach((t, i) => {
      q[`3_${i + 1}`] = t.teamId;
    });

    let kt = resolveKnockoutTeams(q);

    // Propagar resultados reales primero
    for (const [matchId, result] of Object.entries(knockoutResults)) {
      if (result.scoreA !== null && result.scoreB !== null) {
        const homeId = kt[`home:${matchId}`];
        const awayId = kt[`away:${matchId}`];
        if (homeId && awayId) {
          const winnerId = result.scoreA > result.scoreB ? homeId :
                           result.scoreB > result.scoreA ? awayId :
                           (result.penaltyWinner || homeId);
          const loserId = winnerId === homeId ? awayId : homeId;
          kt = propagateKnockoutResult(kt, matchId, winnerId, loserId);
        }
      }
    }

    // Propagar ganadores proyectados para partidos sin resultado real
    const allKOMatches = getAllKnockoutMatches();
    for (const match of allKOMatches) {
      if (knockoutResults[match.id]) continue;
      const homeId = kt[`home:${match.id}`];
      const awayId = kt[`away:${match.id}`];
      if (!homeId || !awayId) continue;
      if (homeId.startsWith('W:') || homeId.startsWith('L:')) continue;
      if (awayId.startsWith('W:') || awayId.startsWith('L:')) continue;

      const rA = ratings[homeId];
      const rB = ratings[awayId];
      const sA = allStats[homeId];
      const sB = allStats[awayId];
      if (!rA || !rB || !sA || !sB) continue;

      const pred = matchProbabilities(rA, rB, sA, sB, false, homeId, awayId);
      const winnerId = pred.projectedWinner === 'home' ? homeId : awayId;
      const loserId = winnerId === homeId ? awayId : homeId;
      kt = propagateKnockoutResult(kt, match.id, winnerId, loserId);
    }

    return { knockoutTeams: kt, qualified: q };
  }, [groupMatches, knockoutResults, ratings, allStats]);

  const predictions = useMemo(() => {
    const preds = {};

    for (const matches of Object.values(groupMatches)) {
      for (const m of matches) {
        const rA = ratings[m.home];
        const rB = ratings[m.away];
        const sA = allStats[m.home];
        const sB = allStats[m.away];
        if (rA && rB && sA && sB) {
          preds[`${m.home}-${m.away}`] = matchProbabilities(rA, rB, sA, sB, true, m.home, m.away);
        }
      }
    }

    for (const key of Object.keys(knockoutTeams)) {
      if (!key.startsWith('home:')) continue;
      const matchId = key.replace('home:', '');
      const homeId = knockoutTeams[`home:${matchId}`];
      const awayId = knockoutTeams[`away:${matchId}`];
      if (homeId && awayId && !homeId.startsWith('W:') && !homeId.startsWith('L:')) {
        const rA = ratings[homeId];
        const rB = ratings[awayId];
        const sA = allStats[homeId];
        const sB = allStats[awayId];
        if (rA && rB && sA && sB) {
          preds[`${homeId}-${awayId}`] = matchProbabilities(rA, rB, sA, sB, false, homeId, awayId);
        }
      }
    }

    return preds;
  }, [ratings, allStats, groupMatches, knockoutTeams]);

  useEffect(() => {
    saveState({ allStats, groupMatches, knockoutResults, momentum, simulationResults });
  }, [allStats, groupMatches, knockoutResults, momentum, simulationResults]);

  const handleSaveGroupResult = useCallback((matchId, scoreA, scoreB) => {
    setGroupMatches(prev => {
      const updated = { ...prev };
      for (const gid of Object.keys(updated)) {
        updated[gid] = updated[gid].map(m => {
          if (m.id === matchId) {
            return { ...m, scoreA, scoreB };
          }
          return m;
        });
      }
      return updated;
    });

    if (scoreA !== null && scoreB !== null) {
      setMomentum(prev => {
        for (const matches of Object.values(groupMatches)) {
          const match = matches.find(m => m.id === matchId);
          if (match) {
            let m = updateMomentum(prev, match.home, scoreA, scoreB, scoreA > scoreB);
            m = updateMomentum(m, match.away, scoreB, scoreA, scoreB > scoreA);
            return m;
          }
        }
        return prev;
      });
    }
  }, [groupMatches]);

  const handleSaveKnockoutResult = useCallback((matchId, scoreA, scoreB, homeTeamId, awayTeamId) => {
    setKnockoutResults(prev => {
      if (scoreA === null) {
        const { [matchId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [matchId]: { scoreA, scoreB } };
    });

    if (scoreA !== null && scoreB !== null) {
      setMomentum(prev => {
        let m = updateMomentum(prev, homeTeamId, scoreA, scoreB, scoreA > scoreB);
        m = updateMomentum(m, awayTeamId, scoreB, scoreA, scoreB > scoreA);
        return m;
      });
    }
  }, []);

  const handleRecalculate = useCallback(() => {
    setIsSimulating(true);
    setTimeout(() => {
      const results = runSimulation(
        teamsData, allStats, ratings, groupsData, groupMatches, knockoutResults, 10000
      );
      setSimulationResults(results);
      setIsSimulating(false);
    }, 50);
  }, [allStats, ratings, groupMatches, knockoutResults]);

  const handleReset = useCallback(() => {
    setGroupMatches(initGroupMatches(groupsData));
    setKnockoutResults({});
    setMomentum({});
    setSimulationResults([]);
    setAllStats({ ...teamStatsData });
    clearState();
  }, []);

  const handleUpdateStats = useCallback((teamId, newStats) => {
    setAllStats(prev => ({ ...prev, [teamId]: newStats }));
  }, []);

  useEffect(() => {
    if (simulationResults.length === 0) {
      handleRecalculate();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const tabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'groups', label: 'Fase de Grupos' },
    { id: 'bracket', label: 'Eliminatorias' },
    { id: 'model', label: 'Modelo' },
  ];

  return (
    <div className="app">
      <Header
        onRecalculate={handleRecalculate}
        onReset={handleReset}
        isSimulating={isSimulating}
      />

      <nav className="nav-tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {isSimulating && (
        <div className="loading-overlay">
          <div className="spinner" />
          <p>Ejecutando 10,000 simulaciones...</p>
        </div>
      )}

      {activeTab === 'dashboard' && (
        <Dashboard
          simulationResults={simulationResults}
          teams={teamsData}
          allStats={allStats}
          ratings={ratings}
        />
      )}

      {activeTab === 'groups' && (
        <GroupStage
          groups={groupsData}
          groupMatches={groupMatches}
          teamsMap={teamsMap}
          ratings={ratings}
          allStats={allStats}
          predictions={predictions}
          onSaveResult={handleSaveGroupResult}
        />
      )}

      {activeTab === 'bracket' && (
        <Bracket
          knockoutTeams={knockoutTeams}
          knockoutResults={knockoutResults}
          teamsMap={teamsMap}
          predictions={predictions}
          onSaveKnockoutResult={handleSaveKnockoutResult}
        />
      )}

      {activeTab === 'model' && (
        <ModelView
          teams={teamsData}
          allStats={allStats}
          ratings={ratings}
          onUpdateStats={handleUpdateStats}
        />
      )}
    </div>
  );
}
