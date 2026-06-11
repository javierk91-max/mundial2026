import { useState } from 'react';
import './Header.css';

export default function Header({ onRecalculate, onReset, isSimulating }) {
  const [confirmReset, setConfirmReset] = useState(false);

  const handleReset = () => {
    if (confirmReset) {
      onReset();
      setConfirmReset(false);
    } else {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3000);
    }
  };

  return (
    <header className="header">
      <div className="header-title">
        <span className="header-icon">⚽</span>
        <div>
          <h1>Simulador Mundial 2026</h1>
          <p className="header-subtitle">USA - México - Canadá</p>
        </div>
      </div>
      <div className="header-actions">
        <button
          className="btn btn-primary"
          onClick={onRecalculate}
          disabled={isSimulating}
        >
          {isSimulating ? 'Simulando...' : '🔄 Recalcular'}
        </button>
        <button
          className={`btn ${confirmReset ? 'btn-danger' : 'btn-secondary'}`}
          onClick={handleReset}
        >
          {confirmReset ? '¿Confirmar reset?' : '🗑️ Resetear'}
        </button>
      </div>
    </header>
  );
}
