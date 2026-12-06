import { useMemo, useState } from 'react';
import { Search, User, Mail, Building2, MapPin } from 'lucide-react';

function getScoreClass(score) {
  if (score >= 50) return 'score-pill score-high';
  if (score >= 25) return 'score-pill score-mid';
  return 'score-pill score-low';
}

export default function MatchList({ founders, loading, onViewProfile, onDraftEmail }) {
  const [query, setQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState('ALL');

  const allSectors = useMemo(() => {
    const set = new Set();
    for (const f of founders) {
      if (Array.isArray(f.sector)) {
        f.sector.forEach((s) => set.add(s));
      }
    }
    return ['ALL', ...Array.from(set).sort()];
  }, [founders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return founders.filter((f) => {
      const matchesSector =
        sectorFilter === 'ALL' ||
        (Array.isArray(f.sector) && f.sector.includes(sectorFilter));

      if (!matchesSector) return false;
      if (!q) return true;

      const haystack = [
        f.name,
        f.company,
        f.role,
        f.hq_city,
        ...(f.sector || []),
        ...(f.tech_stack || []),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [founders, query, sectorFilter]);

  return (
    <div>
      <div className="page-header">
        <h1>Ranked Indian Startup Founders</h1>
        <p>
          Ranked deterministically by tech stack, domain, target role, education, and
          past-company overlap.
        </p>
      </div>

      <div className="toolbar">
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <Search
            size={16}
            color="var(--text-muted)"
            style={{ position: 'absolute', left: 12, top: 12 }}
          />
          <input
            type="text"
            placeholder="Search by founder, startup, city, or tech stack..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ paddingLeft: 36 }}
          />
        </div>

        <select value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)}>
          {allSectors.map((sec) => (
            <option key={sec} value={sec}>
              {sec === 'ALL' ? 'All Sectors' : sec}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="card">Loading ranked founders...</div>
      ) : filtered.length === 0 ? (
        <div className="card">No founders match your current filter.</div>
      ) : (
        <div className="founder-grid">
          {filtered.map((founder) => (
            <div key={founder.id} className="founder-card">
              <div>
                <div className="founder-card-top">
                  <div>
                    <div className="founder-name">{founder.name}</div>
                    <div className="founder-meta">
                      <Building2
                        size={13}
                        style={{ marginRight: 4, verticalAlign: 'middle' }}
                      />
                      {founder.role} @ <strong>{founder.company}</strong>
                    </div>
                    <div className="founder-meta">
                      <MapPin
                        size={13}
                        style={{ marginRight: 4, verticalAlign: 'middle' }}
                      />
                      {founder.hq_city || 'India'} • {founder.stage || 'Startup'}
                    </div>
                  </div>
                  <span className={getScoreClass(founder.match_score ?? 0)}>
                    {founder.match_score ?? 0}% match
                  </span>
                </div>

                {Array.isArray(founder.matched_reasons) &&
                  founder.matched_reasons.length > 0 && (
                    <div className="chip-row" style={{ marginTop: 12 }}>
                      {founder.matched_reasons.map((r, idx) => (
                        <span key={idx} className="chip chip-primary">
                          {r.label}
                        </span>
                      ))}
                    </div>
                  )}

                <p className="rationale-text" style={{ marginTop: 10 }}>
                  {founder.rationale}
                </p>
              </div>

              <div className="card-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onViewProfile(founder)}
                >
                  <User size={14} /> Profile
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onDraftEmail(founder)}
                >
                  <Mail size={14} /> Draft Email
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}