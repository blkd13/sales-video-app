import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';

export function Dashboard() {
  const navigate = useNavigate();
  const { session, inviteUrl, isLoading, error, createSession, clearError } = useSession();
  const [displayName, setDisplayName] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;

    try {
      await createSession(displayName.trim());
    } catch {
      // Error is handled in context
    }
  };

  const handleCopyLink = async () => {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStartCall = () => {
    if (session) {
      navigate(`/call/${session.id}`);
    }
  };

  return (
    <div>
      <header className="header">
        <h1>Sales Portal</h1>
        <span>ビデオ営業システム</span>
      </header>

      <div className="container">
        {error && (
          <div className="error">
            {error}
            <button onClick={clearError} style={{ marginLeft: 10 }}>
              ×
            </button>
          </div>
        )}

        {!session ? (
          <div className="card">
            <h2 style={{ marginBottom: 20 }}>新規セッションを作成</h2>
            <form onSubmit={handleCreateSession}>
              <div className="form-group">
                <label htmlFor="displayName">表示名</label>
                <input
                  type="text"
                  id="displayName"
                  className="input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="例: 田中 太郎"
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={isLoading}>
                {isLoading ? 'セッション作成中...' : 'セッション作成'}
              </button>
            </form>
          </div>
        ) : (
          <div className="card">
            <h2 style={{ marginBottom: 20 }}>セッション情報</h2>

            <div className="session-info">
              <div>
                <span className="label">ステータス: </span>
                <span className={`badge badge-${session.status}`}>
                  {session.status === 'waiting'
                    ? '待機中'
                    : session.status === 'active'
                    ? '通話中'
                    : '終了'}
                </span>
              </div>

              <div>
                <span className="label">招待コード: </span>
                <span className="value" style={{ fontFamily: 'monospace', fontSize: 18 }}>
                  {session.code}
                </span>
              </div>

              <div style={{ marginTop: 16 }}>
                <label className="label">招待リンク</label>
                <div className="invite-link">
                  <input
                    type="text"
                    className="input"
                    value={inviteUrl || ''}
                    readOnly
                  />
                  <button
                    className="btn btn-secondary"
                    onClick={handleCopyLink}
                  >
                    {copied ? 'コピー完了!' : 'コピー'}
                  </button>
                </div>
              </div>

              <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
                <button className="btn btn-primary" onClick={handleStartCall}>
                  通話を開始
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
