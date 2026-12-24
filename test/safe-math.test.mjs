import test from 'node:test';
import assert from 'node:assert/strict';
import { convertSafes } from '../lib/safe-math.ts';

// Expected values are worked out by hand, not copied from the code.
const run = (safes, preMoneyValuation, newInvestment, optionPoolTarget = 0) => {
  const r = convertSafes({
    founderShares: 10_000_000,
    safes: safes.map((s, i) => ({ id: String(i), name: `S${i + 1}`, ...s })),
    round: { preMoneyValuation, newInvestment, optionPoolTarget },
  });
  const total = r.capTable.reduce((a, c) => a + c.ownership, 0);
  assert.ok(Math.abs(total - 1) < 1e-6, 'ownership adds up to 100%');
  return Object.fromEntries(r.capTable.map((c) => [c.name, c]));
};
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, `${a} should be ${b}`);
const post = (amount, cap, discount) => ({ type: 'post-money', amount, cap, discount });

test('new money dilutes a post-money SAFE: 10% x (1 - 20%) = 8%', () => {
  const t = run([post(500_000, 5_000_000)], 10_000_000, 2_500_000);
  near(t.S1.ownership, 0.08);
  near(t.Founders.ownership, 0.72);
});

test('the example the page opens with', () => {
  const t = run([post(500_000, 5_000_000, 0.2), post(250_000, 8_000_000, 0.15)], 15_000_000, 3_000_000, 0.1);
  const left = 1 - 3 / 18 - 0.1;
  near(t.S1.ownership, 0.1 * left);
  near(t.S2.ownership, 0.03125 * left);
  near(t.Founders.ownership, (1 - 0.1 - 0.03125) * left);
  near(t['Option pool'].ownership, 0.1);
});

test('pre-money cap uses the shares that existed before any SAFE', () => {
  const t = run([{ type: 'pre-money', amount: 500_000, cap: 5_000_000 }], 10_000_000, 2_500_000);
  near(t.S1.ownership, (1 / 11) * 0.8);
});

test('discount only: $500k at 20% off a $10m pre-money buys $625k worth', () => {
  const t = run([post(500_000, undefined, 0.2)], 10_000_000, 2_500_000);
  near(t.S1.ownership, 625_000 / 12_500_000);
});

test('MFN takes the best cap in the stack', () => {
  const t = run([post(500_000, 5_000_000), { type: 'mfn', amount: 250_000 }], 10_000_000, 2_500_000);
  near(t.S1.ownership, 0.08);
  near(t.S2.ownership, 0.04);
});

test('a cap above the round never costs the SAFE holder more than the new investor pays', () => {
  const t = run([post(500_000, 20_000_000)], 10_000_000, 2_500_000);
  near(t.S1.pricePaid, t['New investor'].pricePaid);
  near(t.S1.ownership, 0.04);
});
