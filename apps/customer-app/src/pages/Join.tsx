import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useCall } from '../context/CallContext';

export function Join() {
  const { code: urlCode } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const {
    displayName,
    setDisplayName,
    isLoading,
    error,
    validateCode,
    joinSession,
    clearError,
  } = useCall();

  const [code, setCode] = useState(urlCode || '');
  const [salesName, setSalesName] = useState<string | null>(null);
  const [step, setStep] = useState<'code' | 'name'>('code');

  // Validate code from URL
  useEffect(() => {
    if (urlCode && urlCode.length === 6) {
      handleValidateCode(urlCode);
    }
  }, [urlCode]);

  const handleValidateCode = async (codeToValidate: string) => {
    const result = await validateCode(codeToValidate);
    if (result) {
      setSalesName(result.salesDisplayName);
      setStep('name');
    }
  };

  const handleCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) return;
    handleValidateCode(code);
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;

    try {
      await joinSession(code);
      navigate('/call');
    } catch {
      // Error handled in context
    }
  };

  return (
    <div className="welcome-page">
      <div className="card card-centered welcome-card">
        <h1>ビデオ通話に参加</h1>
        <p className="subtitle">営業担当とビデオ通話を開始します</p>

        {error && (
          <div className="error">
            {error}
            <button onClick={clearError} style={{ marginLeft: 10 }}>
              ×
            </button>
          </div>
        )}

        {step === 'code' ? (
          <form onSubmit={handleCodeSubmit}>
            <div className="form-group">
              <label htmlFor="code">招待コード（6桁）</label>
              <input
                type="text"
                id="code"
                className="input input-large"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                maxLength={6}
                autoComplete="off"
                autoFocus
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={code.length !== 6 || isLoading}
            >
              {isLoading ? '確認中...' : '次へ'}
            </button>
          </form>
        ) : (
          <>
            <div className="session-info-card">
              <div className="label">営業担当</div>
              <div className="value">{salesName}</div>
            </div>

            <form onSubmit={handleJoin}>
              <div className="form-group">
                <label htmlFor="displayName">お名前</label>
                <input
                  type="text"
                  id="displayName"
                  className="input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="例: 山田 太郎"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={!displayName.trim() || isLoading}
              >
                {isLoading ? '参加中...' : '通話に参加'}
              </button>
            </form>

            <button
              type="button"
              className="btn btn-secondary btn-full"
              style={{ marginTop: 8 }}
              onClick={() => {
                setStep('code');
                setSalesName(null);
                clearError();
              }}
            >
              戻る
            </button>
          </>
        )}
      </div>
    </div>
  );
}
