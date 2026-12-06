import { useState } from 'react';
import { Mail } from 'lucide-react';
import { api } from '../api/client';

const STATUS_OPTIONS = ['Draft', 'Simulated', 'Test Sent', 'Replied', 'Follow-up'];

export default function OutreachTracker({ logs, onRefresh, onOpenDraft }) {
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');

  async function handleStatusChange(logId, nextStatus) {
    setUpdatingId(logId);
    setError('');
    try {
      await api.patch(`/outreach/${logId}`, { status: nextStatus });
      onRefresh();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update status.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Outreach Tracker</h1>
        <p>Track drafted, simulated, and test-sent emails and update follow-up status.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ padding: 0 }}>
        {logs.length === 0 ? (
          <div style={{ padding: 28, color: 'var(--text-muted)' }}>
            No outreach drafted yet. Go to <strong>Find Founders</strong> and click{' '}
            <strong>Draft Email</strong> on any match.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Founder &amp; Startup</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Test Sent At</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{log.founder_name}</div>
                      <div className="form-hint">
                        {log.founder_role} @ {log.founder_company}
                      </div>
                    </td>
                    <td style={{ maxWidth: 280 }}>{log.subject}</td>
                    <td>
                      <select
                        value={log.status}
                        disabled={updatingId === log.id}
                        onChange={(e) => handleStatusChange(log.id, e.target.value)}
                        style={{ width: 'auto', padding: '6px 10px', fontSize: '0.84rem' }}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="form-hint">
                      {log.sent_at
                        ? new Date(log.sent_at).toLocaleString()
                        : log.status === 'Simulated'
                          ? 'Simulated (no SMTP)'
                          : '—'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onOpenDraft(log)}
                      >
                        <Mail size={13} /> Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}