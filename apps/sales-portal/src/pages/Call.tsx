import { useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import { useAcs } from '../hooks/useAcs';
import { useDataChannel } from '../hooks/useDataChannel';
import { VideoTile } from '../components/VideoTile';
import { ImageSelector } from '../components/ImageSelector';
import { DataChannelMessage } from '@sales-video/shared-types';

export function Call() {
  const navigate = useNavigate();
  const { session, acsToken, endSession } = useSession();

  const {
    call,
    callState,
    error: acsError,
    isReady,
    joinCall,
    leaveCall,
    toggleMicrophone,
    toggleCamera,
    renderLocalVideo,
  } = useAcs({
    token: acsToken || '',
    displayName: session?.salesDisplayName || 'Sales',
  });

  const handleDataChannelMessage = useCallback((message: DataChannelMessage) => {
    console.log('Received message:', message);
    // Handle incoming messages from customer (e.g., heartbeats)
  }, []);

  const { sendImageChange, sendClearImage } = useDataChannel({
    call,
    role: 'sales',
    onMessage: handleDataChannelMessage,
  });

  // Local video container ref
  const localVideoContainerRef = useRef<HTMLDivElement | null>(null);

  // Join call when ready
  useEffect(() => {
    if (isReady && session && !callState.isConnected && !callState.isConnecting) {
      joinCall(session.roomId);
    }
  }, [isReady, session, callState.isConnected, callState.isConnecting, joinCall]);

  // Render local video when stream is available
  useEffect(() => {
    if (callState.localVideoStream && localVideoContainerRef.current) {
      renderLocalVideo(localVideoContainerRef.current);
    }
  }, [callState.localVideoStream, renderLocalVideo]);

  const handleEndCall = async () => {
    await leaveCall();
    await endSession();
    navigate('/');
  };

  const handleImageSelect = (url: string, caption?: string) => {
    sendImageChange(url, caption);
  };

  const handleClearImage = () => {
    sendClearImage();
  };

  if (!session || !acsToken) {
    return (
      <div className="container">
        <div className="card">
          <p>セッションが見つかりません。</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            ダッシュボードに戻る
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <header className="header">
        <h1>通話中</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className={`badge badge-${session.status}`}>
            {callState.isConnected ? '接続中' : callState.isConnecting ? '接続中...' : '準備中'}
          </span>
          <span>招待コード: {session.code}</span>
        </div>
      </header>

      {acsError && (
        <div className="container">
          <div className="error">{acsError}</div>
        </div>
      )}

      <div className="container">
        <div className="video-container">
          <div className="video-main">
            {/* Video Grid */}
            <div className="video-grid">
              {/* Local Video */}
              <div className="video-tile">
                <div
                  ref={localVideoContainerRef}
                  style={{ width: '100%', height: '100%' }}
                />
                <div className="video-tile-label">
                  {session.salesDisplayName} (自分)
                </div>
              </div>

              {/* Remote Participants */}
              {callState.remoteParticipants.map((participant) => {
                const videoStream = participant.videoStreams.find(
                  (s) => s.mediaStreamType === 'Video'
                );
                return (
                  <VideoTile
                    key={participant.identifier.toString()}
                    participant={participant}
                    stream={videoStream}
                    label={participant.displayName || '顧客'}
                  />
                );
              })}
            </div>

            {/* Video Controls */}
            <div className="video-controls">
              <button
                className={`control-btn ${callState.isMicrophoneOn ? 'active' : 'inactive'}`}
                onClick={toggleMicrophone}
                title={callState.isMicrophoneOn ? 'ミュート' : 'ミュート解除'}
              >
                {callState.isMicrophoneOn ? '🎤' : '🔇'}
              </button>
              <button
                className={`control-btn ${callState.isCameraOn ? 'active' : 'inactive'}`}
                onClick={toggleCamera}
                title={callState.isCameraOn ? 'カメラオフ' : 'カメラオン'}
              >
                {callState.isCameraOn ? '📹' : '📷'}
              </button>
              <button
                className="control-btn end-call"
                onClick={handleEndCall}
                title="通話終了"
              >
                📞
              </button>
            </div>
          </div>

          {/* Sidebar */}
          <div className="sidebar">
            {/* Image Selector */}
            <ImageSelector
              onImageSelect={handleImageSelect}
              onClearImage={handleClearImage}
            />

            {/* Participants */}
            <div className="card">
              <h3 style={{ marginBottom: 12 }}>参加者</h3>
              <ul className="participants-list">
                <li className="participant-item">
                  <div className="participant-avatar">
                    {session.salesDisplayName.charAt(0)}
                  </div>
                  <div className="participant-info">
                    <div className="participant-name">{session.salesDisplayName}</div>
                    <div className="participant-role">営業担当</div>
                  </div>
                </li>
                {callState.remoteParticipants.map((participant) => (
                  <li
                    key={participant.identifier.toString()}
                    className="participant-item"
                  >
                    <div className="participant-avatar">
                      {(participant.displayName || '顧').charAt(0)}
                    </div>
                    <div className="participant-info">
                      <div className="participant-name">
                        {participant.displayName || '顧客'}
                      </div>
                      <div className="participant-role">顧客</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
