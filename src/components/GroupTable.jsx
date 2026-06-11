import './GroupTable.css';

export default function GroupTable({ standings, teamsMap, qualifiedPositions = [0, 1] }) {
  return (
    <table className="group-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Selección</th>
          <th>PJ</th>
          <th>G</th>
          <th>E</th>
          <th>P</th>
          <th>GF</th>
          <th>GC</th>
          <th>DG</th>
          <th>Pts</th>
        </tr>
      </thead>
      <tbody>
        {standings.map((row, i) => {
          const team = teamsMap[row.teamId];
          const isQualified = qualifiedPositions.includes(i);
          return (
            <tr key={row.teamId} className={isQualified ? 'qualified' : i === 2 ? 'third' : ''}>
              <td className="pos-cell">{i + 1}</td>
              <td className="team-cell-tbl">
                {team?.flag} {team?.code || row.teamId}
              </td>
              <td>{row.played}</td>
              <td>{row.won}</td>
              <td>{row.drawn}</td>
              <td>{row.lost}</td>
              <td>{row.gf}</td>
              <td>{row.ga}</td>
              <td className={row.gd > 0 ? 'positive' : row.gd < 0 ? 'negative' : ''}>
                {row.gd > 0 ? `+${row.gd}` : row.gd}
              </td>
              <td className="pts-cell">{row.points}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
