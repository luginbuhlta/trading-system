/**
 * Test suite for Pelosi Module
 * Tests conviction scoring, universe building, and data export
 */

const PelosiModule = require('../modules/pelosi');

describe('Pelosi Module', () => {
  let pelosi;

  beforeEach(() => {
    pelosi = new PelosiModule();
  });

  describe('Trade Management', () => {
    test('should add a buy trade', () => {
      pelosi.addTrade({
        ticker: 'AAPL',
        type: 'buy',
        amount: 50000,
        date: new Date()
      });
      expect(pelosi.trades.length).toBe(1);
      expect(pelosi.trades[0].type).toBe('buy');
    });

    test('should add a sell trade', () => {
      pelosi.addTrade({
        ticker: 'MSFT',
        type: 'sell',
        amount: 30000,
        date: new Date()
      });
      expect(pelosi.trades.length).toBe(1);
      expect(pelosi.trades[0].type).toBe('sell');
    });

    test('should throw error for invalid trade', () => {
      expect(() => {
        pelosi.addTrade({ ticker: 'AAPL' }); // Missing type and date
      }).toThrow('Invalid trade');
    });

    test('should normalize ticker to uppercase', () => {
      pelosi.addTrade({
        ticker: 'aapl',
        type: 'buy',
        date: new Date()
      });
      expect(pelosi.trades[0].ticker).toBe('AAPL');
    });
  });

  describe('Conviction Scoring', () => {
    test('should score a single buy as +3', () => {
      pelosi.addTrade({
        ticker: 'AAPL',
        type: 'buy',
        date: new Date()
      });
      const score = pelosi.computeConvictionScore('AAPL');
      expect(score).toBe(3);
    });

    test('should score a single sell as -2', () => {
      pelosi.addTrade({
        ticker: 'AAPL',
        type: 'sell',
        date: new Date()
      });
      const score = pelosi.computeConvictionScore('AAPL');
      expect(score).toBe(-2);
    });

    test('should apply +2 bonus for multiple buys within 30 days', () => {
      const today = new Date();
      pelosi.addTrade({
        ticker: 'AAPL',
        type: 'buy',
        date: today,
        reportedDate: today
      });
      pelosi.addTrade({
        ticker: 'AAPL',
        type: 'buy',
        date: new Date(today.getTime() - 15 * 24 * 60 * 60 * 1000),
        reportedDate: new Date(today.getTime() - 15 * 24 * 60 * 60 * 1000)
      });
      const score = pelosi.computeConvictionScore('AAPL');
      expect(score).toBe(8); // 3 + 3 + 2 bonus = 8, but capped at 7
    });

    test('should apply -3 penalty for multiple sells within 30 days', () => {
      const today = new Date();
      pelosi.addTrade({
        ticker: 'AAPL',
        type: 'sell',
        date: today,
        reportedDate: today
      });
      pelosi.addTrade({
        ticker: 'AAPL',
        type: 'sell',
        date: new Date(today.getTime() - 10 * 24 * 60 * 60 * 1000),
        reportedDate: new Date(today.getTime() - 10 * 24 * 60 * 60 * 1000)
      });
      const score = pelosi.computeConvictionScore('AAPL');
      expect(score).toBe(-7); // -2 + -2 + -3 penalty = -7, capped at -5
    });

    test('should cap score at +7 maximum', () => {
      // Add multiple buys to exceed +7
      for (let i = 0; i < 5; i++) {
        pelosi.addTrade({
          ticker: 'AAPL',
          type: 'buy',
          date: new Date()
        });
      }
      const score = pelosi.computeConvictionScore('AAPL');
      expect(score).toBeLessThanOrEqual(7);
    });

    test('should cap score at -5 minimum', () => {
      // Add multiple sells to go below -5
      for (let i = 0; i < 5; i++) {
        pelosi.addTrade({
          ticker: 'AAPL',
          type: 'sell',
          date: new Date()
        });
      }
      const score = pelosi.computeConvictionScore('AAPL');
      expect(score).toBeGreaterThanOrEqual(-5);
    });

    test('should apply +1 for policy sector alignment', () => {
      pelosi.addTrade({
        ticker: 'AAPL', // Tech sector
        type: 'buy',
        date: new Date()
      });
      const score = pelosi.computeConvictionScore('AAPL');
      expect(score).toBe(4); // 3 (buy) + 1 (policy alignment)
    });

    test('should return 0 for ticker with no trades', () => {
      const score = pelosi.computeConvictionScore('XYZ');
      expect(score).toBe(0);
    });
  });

  describe('Universe Building', () => {
    test('should build universe with only positive conviction tickers', () => {
      pelosi.addTrade({ ticker: 'AAPL', type: 'buy', date: new Date() });
      pelosi.addTrade({ ticker: 'MSFT', type: 'sell', date: new Date() });
      pelosi.addTrade({ ticker: 'GOOGL', type: 'buy', date: new Date() });
      
      const universe = pelosi.buildUniverse();
      const tickers = universe.map(u => u.ticker);
      
      expect(tickers).toContain('AAPL');
      expect(tickers).toContain('GOOGL');
      expect(tickers).not.toContain('MSFT');
    });

    test('should sort universe by conviction descending', () => {
      pelosi.addTrade({ ticker: 'AAPL', type: 'buy', date: new Date() });
      pelosi.addTrade({ ticker: 'GOOGL', type: 'buy', date: new Date() });
      pelosi.addTrade({ ticker: 'GOOGL', type: 'buy', date: new Date() });
      
      const universe = pelosi.buildUniverse();
      expect(universe[0].ticker).toBe('GOOGL'); // Higher conviction
      expect(universe[1].ticker).toBe('AAPL');
    });
  });

  describe('Policy Sector Alignment', () => {
    test('should identify tech sector alignment', () => {
      const alignment = pelosi.getPolicySectorAlignment('AAPL');
      expect(alignment.aligned).toBe(true);
      expect(alignment.sector).toBe('technology');
    });

    test('should identify energy sector alignment', () => {
      const alignment = pelosi.getPolicySectorAlignment('CVX');
      expect(alignment.aligned).toBe(true);
      expect(alignment.sector).toBe('energy');
    });

    test('should handle unaligned tickers', () => {
      const alignment = pelosi.getPolicySectorAlignment('UNKN');
      expect(alignment.aligned).toBe(false);
      expect(alignment.sector).toBeNull();
    });
  });

  describe('Data Export', () => {
    test('should export conviction data in machine-readable format', () => {
      pelosi.addTrade({ ticker: 'AAPL', type: 'buy', date: new Date() });
      pelosi.buildUniverse();
      
      const exported = pelosi.exportConvictionData();
      expect(exported.module).toBe('PELOSI');
      expect(exported.timestamp).toBeDefined();
      expect(exported.conviction_scores).toBeDefined();
      expect(exported.universe).toBeDefined();
      expect(Array.isArray(exported.universe)).toBe(true);
    });

    test('should include detailed metadata in universe export', () => {
      pelosi.addTrade({ ticker: 'AAPL', type: 'buy', amount: 50000, date: new Date() });
      pelosi.buildUniverse();
      
      const universeData = pelosi.getUniverseWithMetadata();
      const aapl = universeData[0];
      
      expect(aapl.ticker).toBe('AAPL');
      expect(aapl.conviction_score).toBeDefined();
      expect(aapl.total_buys).toBe(1);
      expect(aapl.total_sells).toBe(0);
      expect(aapl.policy_aligned).toBe(true);
    });
  });

  describe('Summary Statistics', () => {
    test('should provide summary statistics', () => {
      pelosi.addTrade({ ticker: 'AAPL', type: 'buy', date: new Date() });
      pelosi.addTrade({ ticker: 'MSFT', type: 'buy', date: new Date() });
      pelosi.buildUniverse();
      
      const summary = pelosi.getSummary();
      expect(summary.total_tickers_tracked).toBe(2);
      expect(summary.universe_size).toBe(2);
      expect(summary.total_trades).toBe(2);
      expect(summary.average_conviction_score).toBeDefined();
    });
  });
});
