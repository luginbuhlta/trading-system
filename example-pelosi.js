/**
 * Example usage of the Pelosi Module
 * Run with: node example-pelosi.js
 */

const PelosiModule = require('./modules/pelosi');

// Initialize the Pelosi Module
const pelosi = new PelosiModule();

// Simulate recent congressional trades
const today = new Date();
const trades = [
  {
    ticker: 'AAPL',
    type: 'buy',
    amount: 250000,
    date: today,
    reportedDate: today
  },
  {
    ticker: 'AAPL',
    type: 'buy',
    amount: 150000,
    date: new Date(today.getTime() - 15 * 24 * 60 * 60 * 1000),
    reportedDate: new Date(today.getTime() - 15 * 24 * 60 * 60 * 1000)
  },
  {
    ticker: 'MSFT',
    type: 'buy',
    amount: 100000,
    date: today,
    reportedDate: today
  },
  {
    ticker: 'GOOGL',
    type: 'sell',
    amount: 50000,
    date: today,
    reportedDate: today
  },
  {
    ticker: 'JPM',
    type: 'buy',
    amount: 75000,
    date: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000),
    reportedDate: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000)
  },
  {
    ticker: 'CVX',
    type: 'buy',
    amount: 200000,
    date: today,
    reportedDate: today
  },
  {
    ticker: 'RTX',
    type: 'buy',
    amount: 125000,
    date: today,
    reportedDate: today
  },
  {
    ticker: 'UNH',
    type: 'sell',
    amount: 60000,
    date: new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000),
    reportedDate: new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000)
  }
];

// Add all trades
trades.forEach(trade => {
  pelosi.addTrade(trade);
});

console.log('\n=== PELOSI MODULE EXAMPLE ===\n');

// Compute all conviction scores
console.log('1. CONVICTION SCORES (before universe filtering):');
console.log('─'.repeat(50));
const allScores = pelosi.computeAllScores();
Object.entries(allScores).forEach(([ticker, score]) => {
  const alignment = pelosi.getPolicySectorAlignment(ticker);
  const alignmentLabel = alignment.aligned ? `✓ ${alignment.sector}` : '✗ no alignment';
  console.log(`  ${ticker.padEnd(8)} | Score: ${score.toString().padStart(2)} | ${alignmentLabel}`);
});

// Build the universe
console.log('\n2. ACTIVE UNIVERSE (only positive conviction):');
console.log('─'.repeat(50));
const universe = pelosi.buildUniverse();
universe.forEach((item, idx) => {
  console.log(`  #${idx + 1} - ${item.ticker}: Conviction Score ${item.score}`);
});

// Get detailed universe metadata
console.log('\n3. UNIVERSE WITH METADATA:');
console.log('─'.repeat(50));
const universeMetadata = pelosi.getUniverseWithMetadata();
universeMetadata.forEach(item => {
  console.log(`\n  Ticker: ${item.ticker}`);
  console.log(`    Conviction Score: ${item.conviction_score}`);
  console.log(`    Total Buys: ${item.total_buys} | Total Sells: ${item.total_sells}`);
  console.log(`    Recent (30d) - Buys: ${item.recent_buys_30d} | Sells: ${item.recent_sells_30d}`);
  console.log(`    Policy Aligned: ${item.policy_aligned} ${item.policy_sector ? `(${item.policy_sector})` : ''}`);
  console.log(`    Last Trade: ${item.last_trade_date?.toISOString().split('T')[0] || 'N/A'}`);
});

// Summary statistics
console.log('\n4. SUMMARY STATISTICS:');
console.log('─'.repeat(50));
const summary = pelosi.getSummary();
console.log(`  Total Tickers Tracked: ${summary.total_tickers_tracked}`);
console.log(`  Universe Size: ${summary.universe_size}`);
console.log(`  Total Trades: ${summary.total_trades}`);
console.log(`  Average Conviction Score: ${summary.average_conviction_score}`);
if (summary.highest_conviction) {
  console.log(`  Highest Conviction: ${summary.highest_conviction.ticker} (${summary.highest_conviction.score})`);
}
if (summary.lowest_conviction) {
  console.log(`  Lowest Conviction: ${summary.lowest_conviction.ticker} (${summary.lowest_conviction.score})`);
}

// Export machine-readable data
console.log('\n5. MACHINE-READABLE EXPORT:');
console.log('─'.repeat(50));
const exported = pelosi.exportConvictionData();
console.log(JSON.stringify(exported, null, 2));

console.log('\n=== END EXAMPLE ===\n');
