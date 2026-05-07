/**
 * PELOSI MODULE - CONVICTION LEADER
 * 
 * Tracks congressional trades, assigns conviction weight, and feeds the universe builder.
 * Does NOT decide timing — only the Chart Module does that.
 * 
 * Conviction Scoring:
 * +3  if a buy is reported
 * +2  if multiple buys occur within 30 days
 * +1  if sector aligns with current policy focus
 * -2  if a sell is reported
 * -3  if multiple sells occur within 30 days
 * 
 * Score range: -5 to +7 (capped)
 */

class PelosiModule {
  constructor() {
    this.trades = []; // Array of trade objects
    this.convictionScores = {}; // { ticker: score }
    this.universe = []; // Tickers with positive conviction
    this.policyFocusAreas = {
      'technology': ['AAPL', 'MSFT', 'GOOGL', 'NVDA', 'TSLA', 'META'],
      'energy': ['XLE', 'CVX', 'COP', 'MPC', 'PSX'],
      'healthcare': ['UNH', 'JNJ', 'PFE', 'MRK', 'ABBV'],
      'finance': ['JPM', 'BAC', 'WFC', 'GS', 'MS'],
      'defense': ['RTX', 'LMT', 'NOC', 'BA', 'GD']
    };
  }

  /**
   * Add a congressional trade
   * @param {Object} trade - { ticker, type: 'buy'|'sell', amount, date: Date }
   */
  addTrade(trade) {
    // Validate trade
    if (!trade.ticker || !['buy', 'sell'].includes(trade.type) || !trade.date) {
      throw new Error('Invalid trade: ticker, type (buy/sell), and date required');
    }
    
    this.trades.push({
      ticker: trade.ticker.toUpperCase(),
      type: trade.type,
      amount: trade.amount || 0,
      date: new Date(trade.date),
      reportedDate: trade.reportedDate || new Date()
    });
  }

  /**
   * Get all trades for a specific ticker
   */
  getTickerTrades(ticker) {
    return this.trades.filter(t => t.ticker === ticker.toUpperCase());
  }

  /**
   * Count buys and sells within a time window
   */
  countTradesInWindow(ticker, windowDays = 30) {
    const now = new Date();
    const windowStart = new Date(now.getTime() - windowDays * 24 * 60 * 60 * 1000);
    const tickerTrades = this.getTickerTrades(ticker);
    
    const buys = tickerTrades.filter(t => t.type === 'buy' && t.reportedDate >= windowStart).length;
    const sells = tickerTrades.filter(t => t.type === 'sell' && t.reportedDate >= windowStart).length;
    
    return { buys, sells };
  }

  /**
   * Check if a ticker aligns with policy focus areas
   */
  getPolicySectorAlignment(ticker) {
    for (const [sector, tickers] of Object.entries(this.policyFocusAreas)) {
      if (tickers.includes(ticker.toUpperCase())) {
        return { aligned: true, sector };
      }
    }
    return { aligned: false, sector: null };
  }

  /**
   * Compute conviction score for a single ticker
   * Returns score in range [-5, +7]
   */
  computeConvictionScore(ticker) {
    ticker = ticker.toUpperCase();
    const tickerTrades = this.getTickerTrades(ticker);
    
    if (tickerTrades.length === 0) {
      return 0;
    }

    let score = 0;

    // Count all buys and sells
    const buys = tickerTrades.filter(t => t.type === 'buy').length;
    const sells = tickerTrades.filter(t => t.type === 'sell').length;

    // Base score: +3 per buy, -2 per sell
    score += buys * 3;
    score -= sells * 2;

    // Bonus for multiple buys within 30 days
    const { buys: recentBuys, sells: recentSells } = this.countTradesInWindow(ticker, 30);
    if (recentBuys > 1) {
      score += 2;
    }
    if (recentSells > 1) {
      score -= 3;
    }

    // Policy sector alignment bonus
    const alignment = this.getPolicySectorAlignment(ticker);
    if (alignment.aligned) {
      score += 1;
    }

    // Cap score within [-5, +7]
    score = Math.max(-5, Math.min(7, score));

    return score;
  }

  /**
   * Recompute all conviction scores
   */
  computeAllScores() {
    this.convictionScores = {};
    const allTickers = [...new Set(this.trades.map(t => t.ticker))];
    
    allTickers.forEach(ticker => {
      this.convictionScores[ticker] = this.computeConvictionScore(ticker);
    });

    return this.convictionScores;
  }

  /**
   * Build the universe: all tickers with positive conviction
   */
  buildUniverse() {
    this.computeAllScores();
    this.universe = Object.entries(this.convictionScores)
      .filter(([ticker, score]) => score > 0)
      .map(([ticker, score]) => ({ ticker, score }))
      .sort((a, b) => b.score - a.score); // Sort by conviction descending
    
    return this.universe;
  }

  /**
   * Get the universe with detailed metadata
   */
  getUniverseWithMetadata() {
    this.buildUniverse();
    return this.universe.map(item => {
      const trades = this.getTickerTrades(item.ticker);
      const alignment = this.getPolicySectorAlignment(item.ticker);
      const { buys, sells } = this.countTradesInWindow(item.ticker, 30);
      
      return {
        ticker: item.ticker,
        conviction_score: item.score,
        total_buys: trades.filter(t => t.type === 'buy').length,
        total_sells: trades.filter(t => t.type === 'sell').length,
        recent_buys_30d: buys,
        recent_sells_30d: sells,
        policy_sector: alignment.sector,
        policy_aligned: alignment.aligned,
        last_trade_date: trades[trades.length - 1]?.reportedDate || null
      };
    });
  }

  /**
   * Export machine-readable conviction data
   */
  exportConvictionData() {
    this.computeAllScores();
    return {
      module: 'PELOSI',
      timestamp: new Date().toISOString(),
      universe_size: this.universe.length,
      conviction_scores: this.convictionScores,
      universe: this.getUniverseWithMetadata(),
      total_trades_tracked: this.trades.length
    };
  }

  /**
   * Get summary statistics
   */
  getSummary() {
    const allScores = Object.values(this.convictionScores);
    const avgScore = allScores.length > 0 ? allScores.reduce((a, b) => a + b, 0) / allScores.length : 0;
    
    return {
      total_tickers_tracked: Object.keys(this.convictionScores).length,
      universe_size: this.universe.length,
      total_trades: this.trades.length,
      average_conviction_score: parseFloat(avgScore.toFixed(2)),
      highest_conviction: this.universe[0] || null,
      lowest_conviction: this.universe[this.universe.length - 1] || null
    };
  }
}

module.exports = PelosiModule;
