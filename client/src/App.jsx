import { useCallback, useEffect, useState } from 'react';
import { FileUser, Users, Send } from 'lucide-react';
import { api, getSavedSession, clearSession } from './api/client';
import BackgroundForm from './components/BackgroundForm';
import MatchList from './components/MatchList';
import FounderDrawer from './components/FounderDrawer';
import EmailModal from './components/EmailModal';
import OutreachTracker from './components/OutreachTracker';

export default function App() {
  const [activeTab, setActiveTab] = useState('background');
  const [profile, setProfile] = useState(null);
  const [founders, setFounders] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loadingFounders, setLoadingFounders] = useState(false);

  const [selectedFounder, setSelectedFounder] = useState(null);
  const [emailModalState, setEmailModalState] = useState({
    founder: null,
    existingDraft: null,
  });

  const loadFounders = useCallback(async (userId) => {
    setLoadingFounders(true);
    try {
      const { data } = await api.get('/founders', {
        params: userId ? { userId } : {},
      });
      setFounders(data.founders || []);
    } catch (err) {
      console.error('Failed to load founders:', err);
    } finally {
      setLoadingFounders(false);
    }
  }, []);

  const loadLogs = useCallback(async (userId) => {
    if (!userId) return;
    try {
      const { data } = await api.get('/outreach', { params: { userId } });
      setLogs(data.logs || []);
    } catch (err) {
      console.error('Failed to load outreach logs:', err);
    }
  }, []);

  const handleOutreachUpdated = useCallback(() => {
    if (profile?.id) {
      loadLogs(profile.id);
    }
  }, [loadLogs, profile?.id]);

  // Restore saved session on reload
  useEffect(() => {
    const { profileId, sessionToken } = getSavedSession();
    if (!profileId || !sessionToken) return;

    api
      .get(`/profile/${profileId}`)
      .then(({ data }) => {
        setProfile(data.profile);
        loadFounders(data.profile.id);
        loadLogs(data.profile.id);
      })
      .catch(() => {
        clearSession();
      });
  }, [loadFounders, loadLogs]);

  function handleProfileSaved(savedProfile) {
    setProfile(savedProfile);
    loadFounders(savedProfile.id);
    loadLogs(savedProfile.id);
    setActiveTab('matches');
  }

  function handleMxUpdated(founderId, mxVerified) {
    setFounders((prev) =>
      prev.map((f) => (f.id === founderId ? { ...f, mx_verified: mxVerified } : f))
    );
    setSelectedFounder((prev) =>
      prev && prev.id === founderId ? { ...prev, mx_verified: mxVerified } : prev
    );
  }

  function handleOpenDraftFromTracker(log) {
    const matchedFounder = founders.find((f) => f.id === log.founder_id) || {
      id: log.founder_id,
      name: log.founder_name,
      company: log.founder_company,
    };
    setEmailModalState({ founder: matchedFounder, existingDraft: log });
  }

  return (
    <div>
      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand">
            <div className="brand-badge">IN</div>
            <span>FounderReach India</span>
          </div>

          <nav className="nav-tabs">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'background' ? 'active' : ''}`}
              onClick={() => setActiveTab('background')}
            >
              <FileUser size={16} /> 1. Background
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'matches' ? 'active' : ''}`}
              disabled={!profile}
              onClick={() => setActiveTab('matches')}
            >
              <Users size={16} /> 2. Find Founders
              {founders.length > 0 && <span className="nav-count">{founders.length}</span>}
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'tracker' ? 'active' : ''}`}
              disabled={!profile}
              onClick={() => setActiveTab('tracker')}
            >
              <Send size={16} /> 3. Outreach Tracker
              {logs.length > 0 && <span className="nav-count">{logs.length}</span>}
            </button>
          </nav>
        </div>
      </header>

      <main className="container">
        {activeTab === 'background' && (
          <BackgroundForm profile={profile} onProfileSaved={handleProfileSaved} />
        )}

        {activeTab === 'matches' && (
          <MatchList
            founders={founders}
            loading={loadingFounders}
            onViewProfile={(f) => setSelectedFounder(f)}
            onDraftEmail={(f) => setEmailModalState({ founder: f, existingDraft: null })}
          />
        )}

        {activeTab === 'tracker' && (
          <OutreachTracker
            logs={logs}
            onRefresh={handleOutreachUpdated}
            onOpenDraft={handleOpenDraftFromTracker}
          />
        )}
      </main>

      <FounderDrawer
        founder={selectedFounder}
        onClose={() => setSelectedFounder(null)}
        onDraftEmail={(f) => setEmailModalState({ founder: f, existingDraft: null })}
        onMxUpdated={handleMxUpdated}
      />

      {emailModalState.founder && profile && (
        <EmailModal
          userId={profile.id}
          userEmail={profile.email}
          founder={emailModalState.founder}
          existingDraft={emailModalState.existingDraft}
          onClose={() => setEmailModalState({ founder: null, existingDraft: null })}
          onOutreachUpdated={handleOutreachUpdated}
        />
      )}
    </div>
  );
}