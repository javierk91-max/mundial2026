# Simulador Mundial 2026

Aplicación web local para visualizar, editar resultados y simular el Mundial de Fútbol 2026 (USA - México - Canadá).

## Requisitos

- Node.js 18+

## Instalación y ejecución

```bash
cd mundial2026
npm install
npm run dev
```

Abrir http://localhost:5173 en el navegador.

## Estructura del proyecto

```
src/
├── data/           # JSON de equipos, grupos, stats y config del modelo
├── model/          # Ratings, predictor de partidos, Monte Carlo
├── utils/          # Standings, bracket, localStorage
├── components/     # Header, Dashboard, GroupStage, Bracket, ModelView
└── styles/         # Variables CSS globales
```

## Funcionalidades

- **Dashboard**: Campeón más probable, top 5, mejor ataque/defensa, sorpresas, tabla completa de probabilidades
- **Fase de Grupos**: 12 grupos editables con tabla de posiciones automática y predicciones por partido
- **Eliminatorias**: Ronda de 32 hasta la Final, con propagación automática de ganadores
- **Modelo**: Explicación de los factores, ratings por selección, editor de stats por equipo
- **Simulación Monte Carlo**: 10,000 iteraciones del torneo completo
- **Persistencia**: Todo se guarda en localStorage automáticamente

## Modelo predictivo

Rating = Ranking FIFA (25%) + Ofensivo (20%) + Defensivo (15%) + Forma (15%) + Plantel (10%) + Localía (10%) + Momentum (5%)

Predicción por partido usando distribución Poisson sobre goles esperados.

## Edición de datos

- Los archivos JSON en `src/data/` se pueden editar para ajustar equipos, grupos y estadísticas base
- Desde la UI se pueden editar resultados de partidos y stats de cada selección
- El botón "Resetear" vuelve todo al estado inicial
