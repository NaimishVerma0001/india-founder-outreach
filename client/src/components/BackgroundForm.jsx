import { useState } from 'react';
import { Upload, Sparkles, CheckCircle2, FileText } from 'lucide-react';
import { api, saveSession } from '../api/client';

export default function BackgroundForm({ profile, onProfileSaved }) {
  const [name, setName] = useState(profile?.name || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [skills, setSkills] = useState((profile?.skills || []).join(', '));
  const [interests, setInterests] = useState((profile?.interests || []).join(', '));
  const [targetRoles, setTargetRoles] = useState((profile?.target_roles || []).join(', '));
  const [education, setEducation] = useState((profile?.education || []).join(', '));
  const [pastCompanies, setPastCompanies] = useState(
    (profile?.past_companies || []).join(', ')
  );
  const [rawText, setRawText] = useState(profile?.raw_cv_text || '');
  const [cvFile, setCvFile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [parserMode, setParserMode] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('email', email.trim());
      if (profile?.id) formData.append('profileId', String(profile.id));
      if (cvFile) formData.append('cv', cvFile);
      if (rawText.trim()) formData.append('raw_cv_text', rawText.trim());
      if (skills.trim()) formData.append('skills', skills.trim());
      if (interests.trim()) formData.append('interests', interests.trim());
      if (targetRoles.trim()) formData.append('target_roles', targetRoles.trim());
      if (education.trim()) formData.append('education', education.trim());
      if (pastCompanies.trim()) formData.append('past_companies', pastCompanies.trim());

      const { data } = await api.post('/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (data.session_token) {
        saveSession(data.profile.id, data.session_token);
      } else {
        saveSession(data.profile.id, null);
      }

      setParserMode(data.parser_mode || '');
      onProfileSaved(data.profile);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save your background. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Add Your Background</h1>
        <p>
          Upload your PDF resume or enter your skills & interests. We extract structured
          facts to rank Indian startup founders by real overlap.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="card" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="name">Your Full Name *</label>
            <input
              id="name"
              type="text"
              placeholder="e.g. Aryan Shukla"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Your Test Email *</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <span className="form-hint">
              Safety mode: test emails are sent only to this address, never to real founders.
            </span>
          </div>
        </div>

        <div className="form-group">
          <label>Upload Resume (PDF, max 5MB)</label>
          <label className="upload-box" htmlFor="cv-upload">
            <input
              id="cv-upload"
              type="file"
              accept="application/pdf"
              style={{ display: 'none' }}
              onChange={(e) => setCvFile(e.target.files?.[0] || null)}
            />
            {cvFile ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <FileText size={18} color="var(--primary)" />
                <strong>{cvFile.name}</strong>
              </div>
            ) : (
              <div>
                <Upload size={20} color="var(--primary)" style={{ marginBottom: 6 }} />
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                  Click to upload PDF resume
                </div>
                <div className="form-hint">Or skip and fill in the fields below</div>
              </div>
            )}
          </label>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="skills">Skills (comma-separated)</label>
            <input
              id="skills"
              type="text"
              placeholder="React, Node.js, PostgreSQL, Python, LLMs"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="interests">Startup Sectors / Interests</label>
            <input
              id="interests"
              type="text"
              placeholder="Generative AI, DevTools, Fintech, B2B SaaS"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="roles">Target Roles</label>
            <input
              id="roles"
              type="text"
              placeholder="Full-Stack, Backend, Applied AI, SDE"
              value={targetRoles}
              onChange={(e) => setTargetRoles(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="edu">Education</label>
            <input
              id="edu"
              type="text"
              placeholder="e.g. MMMUT Gorakhpur, IIT Delhi"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="companies">Past Companies / Internships (optional)</label>
          <input
            id="companies"
            type="text"
            placeholder="e.g. Neuro Works AI, Flipkart, Amazon"
            value={pastCompanies}
            onChange={(e) => setPastCompanies(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="bio">Short Bio / Pasted Resume Text (optional)</label>
          <textarea
            id="bio"
            rows={3}
            placeholder="Paste key projects or experience if not uploading a PDF..."
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Sparkles size={16} />
            {loading ? 'Extracting Facts & Ranking...' : 'Extract Facts & Find Founders'}
          </button>
          {parserMode && (
            <span className="chip chip-success">
              <CheckCircle2 size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              Parsed via {parserMode}
            </span>
          )}
        </div>
      </form>

      {profile && (
        <div className="card" style={{ marginTop: 20 }}>
          <h3 style={{ fontSize: '1rem', marginBottom: 12 }}>
            Extracted Profile Facts (Used for Matching)
          </h3>
          <div className="form-grid">
            <div>
              <div className="form-hint">Skills</div>
              <div className="chip-row">
                {(profile.skills || []).length > 0
                  ? profile.skills.map((s) => (
                      <span key={s} className="chip chip-primary">
                        {s}
                      </span>
                    ))
                  : <span className="form-hint">None extracted</span>}
              </div>
            </div>
            <div>
              <div className="form-hint">Interests / Sectors</div>
              <div className="chip-row">
                {(profile.interests || []).length > 0
                  ? profile.interests.map((i) => (
                      <span key={i} className="chip">
                        {i}
                      </span>
                    ))
                  : <span className="form-hint">None extracted</span>}
              </div>
            </div>
            <div>
              <div className="form-hint">Target Roles</div>
              <div className="chip-row">
                {(profile.target_roles || []).length > 0
                  ? profile.target_roles.map((r) => (
                      <span key={r} className="chip chip-success">
                        {r}
                      </span>
                    ))
                  : <span className="form-hint">None extracted</span>}
              </div>
            </div>
            <div>
              <div className="form-hint">Education & Past Companies</div>
              <div className="chip-row">
                {[...(profile.education || []), ...(profile.past_companies || [])].length > 0
                  ? [...(profile.education || []), ...(profile.past_companies || [])].map(
                      (item) => (
                        <span key={item} className="chip">
                          {item}
                        </span>
                      )
                    )
                  : <span className="form-hint">None extracted</span>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}