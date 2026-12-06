import { useEffect, useState } from 'react';
import { X, Send, Sparkles, CheckCircle2 } from 'lucide-react';
import { api } from '../api/client';

function countWords(text) {
  return String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export default function EmailModal({
  userId,
  userEmail,
  founder,
  existingDraft,
  onClose,
  onOutreachUpdated,
}) {
  const [outreachId, setOutreachId] = useState(existingDraft?.id || null);
  const [subject, setSubject] = useState(existingDraft?.subject || '');
  const [body, setBody] = useState(existingDraft?.body || '');
  const [matchedReasons, setMatchedReasons] = useState(existingDraft?.matched_reasons || []);
  const [generatorMode, setGeneratorMode] = useState('');

  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sendResult, setSendResult] = useState(null);

  useEffect(() => {
    if (!founder || existingDraft) return;
    let active = true;

    async function loadDraft() {
      setGenerating(true);
      setError('');
      try {
        const { data } = await api.post('/outreach/draft', {
          userId,
          founderId: founder.id,
        });
        if (!active) return;
        setOutreachId(data.outreach.id);
        setSubject(data.outreach.subject);
        setBody(data.outreach.body);
        setMatchedReasons(data.outreach.matched_reasons || []);
        setGeneratorMode(data.generator_mode || '');
        onOutreachUpdated();
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error || 'Failed to generate email draft.');
        }
      } finally {
        if (active) setGenerating(false);
      }
    }

    loadDraft();
    return () => {
      active = false;
    };
  }, [founder, existingDraft, userId, onOutreachUpdated]);

  if (!founder) return null;

  async function handleTestSend(e) {
    e.preventDefault();
    if (!outreachId) return;
    setSending(true);
    setError('');
    setSendResult(null);

    try {
      const { data } = await api.post('/outreach/send', {
        outreachId,
        subject,
        body,
      });
      setSendResult(data);
      onOutreachUpdated();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send test email.');
    } finally {
      setSending(false);
    }
  }

  const wordCount = countWords(body);

  return (
    <div className="overlay overlay-center" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: '1.15rem' }}>
              Review &amp; Test Send — {founder.name} ({founder.company})
            </h2>
            <p className="form-hint" style={{ marginTop: 2 }}>
              Safety Mode: sends ONLY to your test email (<strong>{userEmail}</strong>), never
              to real founders.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {matchedReasons.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div className="form-hint">Grounded in matched overlaps:</div>
            <div className="chip-row">
              {matchedReasons.map((r, idx) => (
                <span key={idx} className="chip chip-primary">
                  {r.label}
                </span>
              ))}
            </div>
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        {sendResult && (
          <div
            className={`alert ${
              sendResult.delivery_mode === 'smtp_test_send' ? 'alert-success' : 'alert-warning'
            }`}
          >
            <CheckCircle2 size={18} />
            <div>
              {sendResult.delivery_mode === 'smtp_test_send' ? (
                <>
                  Test email delivered via SMTP to <strong>{sendResult.sent_to}</strong>.
                </>
              ) : (
                <>
                  Logged as <strong>Simulated</strong> (SMTP credentials not configured in{' '}
                  <code>.env</code>). No external email was transmitted.
                </>
              )}
            </div>
          </div>
        )}

        {generating ? (
          <div className="card" style={{ textAlign: 'center', padding: 32 }}>
            <Sparkles size={22} color="var(--primary)" style={{ marginBottom: 8 }} />
            <div>Drafting personalised cold email...</div>
          </div>
        ) : (
          <form onSubmit={handleTestSend}>
            <div className="form-group">
              <label htmlFor="email-subject">Subject</label>
              <input
                id="email-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <label htmlFor="email-body">Email Body</label>
                <span className="form-hint">
                  {wordCount} words {generatorMode ? `• via ${generatorMode}` : ''}
                </span>
              </div>
              <textarea
                id="email-body"
                rows={9}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Close
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={sending || !outreachId}
              >
                <Send size={15} />
                {sending ? 'Sending Test...' : 'Send Test Email to Myself'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}