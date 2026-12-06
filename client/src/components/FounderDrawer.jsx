import { useState } from 'react';
import { X, Mail, ShieldCheck, ShieldAlert, RefreshCw } from 'lucide-react';
import { api } from '../api/client';

export default function FounderDrawer({ founder, onClose, onDraftEmail, onMxUpdated }) {
  const [checkingMx, setCheckingMx] = useState(false);
  const [mxRecords, setMxRecords] = useState([]);
  const [mxError, setMxError] = useState('');

  if (!founder) return null;

  async function handleVerifyMx() {
    setCheckingMx(true);
    setMxError('');
    try {
      const { data } = await api.post(`/founders/${founder.id}/verify-mx`);
      setMxRecords(data.mx_records || []);
      onMxUpdated(founder.id, data.mx_verified);
    } catch (err) {
      setMxError(err.response?.data?.error || 'Could not check MX records.');
    } finally {
      setCheckingMx(false);
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 style={{ fontSize: '1.25rem' }}>{founder.name}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              {founder.role} at <strong>{founder.company}</strong>
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="chip-row" style={{ marginTop: 0 }}>
          <span className="chip chip-primary">{founder.match_score ?? 0}% Match</span>
          <span className="chip">{founder.stage || 'Startup'}</span>
          <span className="chip">{founder.hq_city || 'India'}</span>
          <span className="chip">{founder.company_domain}</span>
        </div>

        <div>
          <h4 style={{ fontSize: '0.85rem', marginBottom: 6 }}>Background</h4>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            {founder.background_summary}
          </p>
        </div>

        {founder.recent_hook && (
          <div className="alert alert-info" style={{ marginBottom: 0, display: 'block' }}>
            <strong style={{ fontSize: '0.8rem', display: 'block', marginBottom: 2 }}>
              Recent Context Note
            </strong>
            <span style={{ fontSize: '0.86rem' }}>{founder.recent_hook}</span>
          </div>
        )}

        <div>
          <h4 style={{ fontSize: '0.85rem', marginBottom: 6 }}>Tech Stack</h4>
          <div className="chip-row" style={{ marginTop: 0 }}>
            {(founder.tech_stack || []).map((t) => (
              <span key={t} className="chip">
                {t}
              </span>
            ))}
          </div>
        </div>

        <div>
          <h4 style={{ fontSize: '0.85rem', marginBottom: 6 }}>Education & Past Companies</h4>
          <div className="chip-row" style={{ marginTop: 0 }}>
            {[...(founder.education || []), ...(founder.past_companies || [])].map((item) => (
              <span key={item} className="chip">
                {item}
              </span>
            ))}
          </div>
        </div>

        <div>
          <h4 style={{ fontSize: '0.85rem', marginBottom: 6 }}>Hiring Focus</h4>
          <div className="chip-row" style={{ marginTop: 0 }}>
            {(founder.hiring_focus || []).map((h) => (
              <span key={h} className="chip chip-success">
                {h}
              </span>
            ))}
          </div>
        </div>

        <div className="card" style={{ padding: 14, background: 'var(--bg)' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <strong style={{ fontSize: '0.84rem' }}>Email Hypothesis & Domain MX</strong>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleVerifyMx}
              disabled={checkingMx}
            >
              <RefreshCw size={13} />
              {checkingMx ? 'Checking...' : 'Check DNS MX'}
            </button>
          </div>

          <div style={{ fontSize: '0.85rem', marginTop: 8 }}>
            <div>
              Inferred (unverified): <code>{founder.inferred_email}</code>{' '}
              <span className="form-hint">({founder.email_pattern})</span>
            </div>
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              {founder.mx_verified === true && (
                <span className="chip chip-success">
                  <ShieldCheck size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  Domain MX active (routing only; mailbox not probed)
                </span>
              )}
              {founder.mx_verified === false && (
                <span className="chip chip-warning">
                  <ShieldAlert size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  No MX records found
                </span>
              )}
              {founder.mx_verified === null && (
                <span className="form-hint">Click &quot;Check DNS MX&quot; to verify mail routing.</span>
              )}
            </div>
            {mxRecords.length > 0 && (
              <div className="form-hint" style={{ marginTop: 6 }}>
                MX: {mxRecords.join(', ')}
              </div>
            )}
            {mxError && <div style={{ color: 'var(--danger)', marginTop: 6 }}>{mxError}</div>}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            onClose();
            onDraftEmail(founder);
          }}
        >
          <Mail size={16} /> Generate Personalised Cold Email
        </button>
      </div>
    </div>
  );
}