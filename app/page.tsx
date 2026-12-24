'use client';

import { useState, useMemo } from 'react';
import { convertSafes, type Safe, type SafeType } from '@/lib/safe-math';

const fmt = (n: number) => n.toLocaleString('en-AU', { maximumFractionDigits: 0 });
// 0.07 * 100 is 7.000000000000001, so round what goes in the box.
const asPercent = (n: number) => Math.round(n * 1e6) / 1e4;
const pct = (n: number) => (n * 100).toFixed(2) + '%';
const money = (n: number) =>
  '$' + n.toLocaleString('en-AU', { maximumFractionDigits: 0 });

export default function Page() {
  const [founderShares, setFounderShares] = useState(10_000_000);
  const [preMoney, setPreMoney] = useState(15_000_000);
  const [newInvestment, setNewInvestment] = useState(3_000_000);
  const [poolTarget, setPoolTarget] = useState(0.10);

  const [safes, setSafes] = useState<Safe[]>([
    {
      id: '1',
      name: 'SAFE #1 - Pre-seed',
      type: 'post-money',
      amount: 500_000,
      cap: 5_000_000,
      discount: 0.20,
    },
    {
      id: '2',
      name: 'SAFE #2 - Angel round',
      type: 'post-money',
      amount: 250_000,
      cap: 8_000_000,
      discount: 0.15,
    },
  ]);

  const addSafe = () => {
    setSafes([
      ...safes,
      {
        id: Date.now().toString(),
        name: `SAFE #${safes.length + 1}`,
        type: 'post-money',
        amount: 250_000,
        cap: 10_000_000,
        discount: 0.15,
      },
    ]);
  };

  const removeSafe = (id: string) => setSafes(safes.filter((s) => s.id !== id));

  const updateSafe = (id: string, patch: Partial<Safe>) => {
    setSafes(safes.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const result = useMemo(() => {
    try {
      return convertSafes({
        founderShares,
        safes,
        round: {
          preMoneyValuation: preMoney,
          newInvestment,
          optionPoolTarget: poolTarget,
        },
      });
    } catch (e) {
      return null;
    }
  }, [founderShares, safes, preMoney, newInvestment, poolTarget]);

  return (
    <main className="container">
      <header>
        <h1>SAFE Calculator</h1>
        <p>
          Model how SAFE notes convert into equity at a priced round. Handles
          stacked SAFEs, post-money, pre-money, and MFN. Free and open-source.
        </p>
        <p>
          <strong>Corrected 25 December 2026.</strong> Earlier versions showed
          capped SAFE holders owning too much and founders too little. If you used
          this before, please run your numbers again. Now checked against Y
          Combinator&apos;s own worked examples.{' '}
          <a href="https://github.com/batkotron/safe-calculator#corrections" target="_blank" rel="noopener">
            What changed
          </a>
          . General information only: check with your lawyer.
        </p>
      </header>

      <div className="card">
        <h2 style={{ fontSize: '1.1rem', marginBottom: 12 }}>Existing cap table</h2>
        <div className="grid">
          <label className="field">
            <span className="label">Shares before the SAFEs (founders, options, existing pool)</span>
            <input
              type="number"
              value={founderShares}
              onChange={(e) => setFounderShares(Number(e.target.value))}
            />
          </label>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: '1.1rem', marginBottom: 12 }}>SAFEs</h2>
        {safes.map((safe) => (
          <div key={safe.id} className="safe-row" role="group" aria-label={safe.name}>
            <label className="field">
              <span className="label">Name</span>
              <input
                value={safe.name}
                onChange={(e) => updateSafe(safe.id, { name: e.target.value })}
              />
            </label>
            <label className="field">
              <span className="label">Type</span>
              <select
                value={safe.type}
                onChange={(e) =>
                  updateSafe(safe.id, { type: e.target.value as SafeType })
                }
              >
                <option value="post-money">Post-money</option>
                <option value="pre-money">Pre-money</option>
                <option value="mfn">MFN</option>
              </select>
            </label>
            <label className="field">
              <span className="label">Amount ($)</span>
              <input
                type="number"
                value={safe.amount}
                onChange={(e) =>
                  updateSafe(safe.id, { amount: Number(e.target.value) })
                }
              />
            </label>
            <label className="field">
              <span className="label">Cap ($)</span>
              <input
                type="number"
                value={safe.cap ?? ''}
                disabled={safe.type === 'mfn'}
                onChange={(e) =>
                  updateSafe(safe.id, {
                    cap: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
              />
            </label>
            <label className="field">
              <span className="label">Discount (%)</span>
              <input
                type="number"
                value={safe.discount ? asPercent(safe.discount) : ''}
                disabled={safe.type === 'mfn'}
                onChange={(e) =>
                  updateSafe(safe.id, {
                    discount: e.target.value ? Number(e.target.value) / 100 : undefined,
                  })
                }
              />
            </label>
            <button className="secondary" aria-label={`Remove ${safe.name}`} onClick={() => removeSafe(safe.id)}>
              Remove
            </button>
          </div>
        ))}
        <button onClick={addSafe} style={{ marginTop: 8 }}>
          + Add SAFE
        </button>
      </div>

      <div className="card">
        <h2 style={{ fontSize: '1.1rem', marginBottom: 12 }}>Priced round</h2>
        <div className="grid">
          <label className="field">
            <span className="label">Pre-money valuation ($)</span>
            <input
              type="number"
              value={preMoney}
              onChange={(e) => setPreMoney(Number(e.target.value))}
            />
          </label>
          <label className="field">
            <span className="label">New investment ($)</span>
            <input
              type="number"
              value={newInvestment}
              onChange={(e) => setNewInvestment(Number(e.target.value))}
            />
          </label>
          <label className="field">
            <span className="label">New option pool (% after the round)</span>
            <input
              type="number"
              value={asPercent(poolTarget)}
              onChange={(e) => setPoolTarget(Number(e.target.value) / 100)}
            />
          </label>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: '1.1rem', marginBottom: 12 }}>Resulting cap table</h2>
        {result ? (
          <>
            <p className="muted" style={{ marginBottom: 12 }}>
              Post-money valuation: <strong>{money(result.postMoneyValuation)}</strong>
              {' • '}
              Price per share: <strong>${result.pricePerShare.toFixed(4)}</strong>
              {' • '}
              Founder dilution: <strong>{pct(result.founderDilution)}</strong>
            </p>
            <div className="table-wrap" tabIndex={0} role="region" aria-label="Resulting cap table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Holder</th>
                  <th scope="col">Shares</th>
                  <th scope="col">Ownership</th>
                  <th scope="col">Conversion price</th>
                </tr>
              </thead>
              <tbody>
                {result.capTable.map((row, i) => (
                  <tr key={i}>
                    <th scope="row">{row.name}</th>
                    <td>{fmt(row.shares)}</td>
                    <td>{pct(row.ownership)}</td>
                    <td>{row.pricePaid ? '$' + row.pricePaid.toFixed(4) : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        ) : (
          <p className="muted">Adjust inputs to see conversion.</p>
        )}
      </div>

      <footer>
        Free and open-source. Built by{' '}
        <a href="https://batko.ai" target="_blank" rel="noopener">
          Michael Batko
        </a>
        . More on fundraising at{' '}
        <a href="https://batko.ai/blog" target="_blank" rel="noopener">
          batko.ai/blog
        </a>
        .{' '}
        <a
          href="https://github.com/batkotron/safe-calculator"
          target="_blank"
          rel="noopener"
        >
          View source
        </a>
        .
      </footer>
    </main>
  );
}
