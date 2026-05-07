# Trading System - Three Module Architecture

A JavaScript implementation of a multi-module trading system with a strict chain of command:

1. **Pelosi Module** - Conviction Leader (congressional trades)
2. **Hedge Fund Module** - Confirmation Engine (13F filings) *(Coming soon)*
3. **Technical/Chart Module** - Timing Boss (indicators & scoring) *(Coming soon)*
4. **Master Control Module** - Orchestrator *(Coming soon)*

## Architecture

```
Pelosi + Hedge → Conviction Scores → Universe Builder
                                           ↓
                                    Chart Module → Timing Scores
                                           ↓
                                    Master Control Module
                                           ↓
                                    Final BUY/SELL/WAIT
```

### Key Principle

**Conviction decides WHAT to watch.**  
**Chart decides WHEN to act.**  
**MCM decides WHAT ACTION to output.**

## Current Implementation

### Pelosi Module

Tracks congressional trades and assigns conviction weights.

**Conviction Scoring:**
- `+3` for each buy
- `+2` bonus for multiple buys within 30 days
- `-2` for each sell
- `-3` penalty for multiple sells within 30 days
- `+1` for policy sector alignment
- Score range: -5 to +7 (capped)

**Policy Focus Sectors:**
- Technology (AAPL, MSFT, GOOGL, NVDA, TSLA, META)
- Energy (XLE, CVX, COP, MPC, PSX)
- Healthcare (UNH, JNJ, PFE, MRK, ABBV)
- Finance (JPM, BAC, WFC, GS, MS)
- Defense (RTX, LMT, NOC, BA, GD)

## Installation

```bash
git clone https://github.com/luginbuhlta/trading-system.git
cd trading-system
npm install
```

## Usage

### Quick Example

```javascript
const PelosiModule = require('./modules/pelosi');

const pelosi = new PelosiModule();

// Add congressional trades
pelosi.addTrade({
  ticker: 'AAPL',
  type: 'buy',
  amount: 250000,
  date: new Date()
});

// Build universe (only positive conviction tickers)
const universe = pelosi.buildUniverse();
console.log(universe);

// Export machine-readable data
const data = pelosi.exportConvictionData();
console.log(JSON.stringify(data, null, 2));
```

### Run Example

```bash
node example-pelosi.js
```

### Run Tests

```bash
npm test
```

## API Reference

### PelosiModule

#### Methods

**`addTrade(trade)`**
Add a congressional trade.
```javascript
pelosi.addTrade({
  ticker: 'AAPL',
  type: 'buy',   // 'buy' or 'sell'
  amount: 50000,
  date: new Date()
});
```

**`computeConvictionScore(ticker)`**
Compute conviction score for a single ticker. Returns -5 to +7.
```javascript
const score = pelosi.computeConvictionScore('AAPL');
```

**`computeAllScores()`**
Compute all conviction scores. Returns object: `{ ticker: score, ... }`
```javascript
const scores = pelosi.computeAllScores();
```

**`buildUniverse()`**
Build active universe (positive conviction tickers only). Returns sorted array.
```javascript
const universe = pelosi.buildUniverse();
// [{ticker: 'AAPL', score: 4}, {ticker: 'MSFT', score: 3}]
```

**`getUniverseWithMetadata()`**
Get universe with detailed metadata for each ticker.
```javascript
const universeData = pelosi.getUniverseWithMetadata();
// [{ticker: 'AAPL', conviction_score: 4, total_buys: 2, ...}, ...]
```

**`exportConvictionData()`**
Export all data in machine-readable JSON format.
```javascript
const exported = pelosi.exportConvictionData();
// {
//   module: 'PELOSI',
//   timestamp: '2026-05-07T...',
//   conviction_scores: {...},
//   universe: [...],
//   total_trades_tracked: N
// }
```

**`getSummary()`**
Get summary statistics.
```javascript
const summary = pelosi.getSummary();
// {
//   total_tickers_tracked: N,
//   universe_size: N,
//   total_trades: N,
//   average_conviction_score: X.XX,
//   highest_conviction: {ticker, score},
//   lowest_conviction: {ticker, score}
// }
```

**`getPolicySectorAlignment(ticker)`**
Check if ticker aligns with policy focus areas.
```javascript
const alignment = pelosi.getPolicySectorAlignment('AAPL');
// {aligned: true, sector: 'technology'}
```

## Modules (Planned)

### Hedge Fund Module
Analyzes 13F filings to detect institutional accumulation/distribution.

### Technical/Chart Module
Computes indicators and timing scores.

### Master Control Module
Orchestrates all three modules and produces final signals.

## License

MIT
