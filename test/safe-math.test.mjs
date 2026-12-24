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

test('pre-money cap with no new pool uses the shares that existed before any SAFE', () => {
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

// Y Combinator's own worked examples: SAFE User Guide, Appendix II.
// https://www.ycombinator.com/documents
// YC starts with 10,000,000 fully diluted shares and tops up an existing pool, so
// the new pool here is YC's pool increase as a share of its final total. YC rounds
// the increase and the prices, so shares are checked to within 0.02%.
const yc = [
  { name: 'example 1, $15m pre-money', a: ['post-money', 4_000_000], pre: 15_000_000, raise: 5_000_000,
    increase: 1_695_000, total: 17_946_424, sharesA: 588_235, sharesB: 1_176_470, price: 1.1144 },
  { name: 'example 1, $8.8m pre-money', a: ['post-money', 4_000_000], pre: 8_800_000, raise: 2_200_000,
    increase: 1_573_000, total: 16_724_684, sharesA: 590_334, sharesB: 1_216_360, price: 0.6577 },
  { name: 'example 2 with a pre-money SAFE, $15m pre-money', a: ['pre-money', 3_800_000], pre: 15_000_000, raise: 5_000_000,
    increase: 1_700_000, total: 17_993_718, sharesA: 615_763, sharesB: 1_179_529, price: 1.1115 },
  { name: 'example 2 with a pre-money SAFE, $8.8m pre-money', a: ['pre-money', 3_800_000], pre: 8_800_000, raise: 2_200_000,
    increase: 1_575_000, total: 16_753_189, sharesA: 609_198, sharesB: 1_218_397, price: 0.6566 },
];
for (const e of yc) {
  test(`YC ${e.name}`, () => {
    const t = run(
      [{ type: e.a[0], amount: 200_000, cap: e.a[1] }, post(800_000, 8_000_000)],
      e.pre, e.raise, e.increase / e.total,
    );
    const close = (a, b) => assert.ok(Math.abs(a / b - 1) < 2e-4, `${a} should be ${b}`);
    close(t.S1.shares, e.sharesA);
    close(t.S2.shares, e.sharesB);
    close(t['New investor'].pricePaid, e.price);
  });
}
