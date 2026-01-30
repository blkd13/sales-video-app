import { useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCall } from '../context/CallContext';
import { useAcs } from '../hooks/useAcs';
import { useDataChannel } from '../hooks/useDataChannel';
import { VideoTile } from '../components/VideoTile';
import { ImageViewer } from '../components/ImageViewer';

export function Call() {
  const navigate = useNavigate();
  const { session, acsToken, displayName, leaveSession } = useCall();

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
    displayName: displayName || 'Guest',
  });

  const handleImageChange = useCallback((url: string, caption?: string) => {
    console.log('Image changed:', url, caption);
  }, []);

  const handleImageClear = useCallback(() => {
    console.log('Image cleared');
  }, []);

  const { currentImage } = useDataChannel({
    call,
    onImageChange: handleImageChange,
    onImageClear: handleImageClear,
  });

  // Local video container ref
  const localVideoContainerRef = useRef<HTMLDivElement | null>(null);

  // Redirect if no session
  useEffect(() => {
    if (!session || !acsToken) {
      navigate('/');
    }
  }, [session, acsToken, navigate]);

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
    leaveSession();
    navigate('/');
  };

  if (!session || !acsToken) {
    return null;
  }

  return (
    <div>
      <header className="header">
        <h1>ビデオ通話</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span>
            {callState.isConnected
              ? '接続中'
              : callState.isConnecting
              ? '接続中...'
              : '準備中'}
          </span>
          <span>担当: {session.salesDisplayName}</span>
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
                <div className="video-tile-label">{displayName} (自分)</div>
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
                    label={participant.displayName || '営業担当'}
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

          {/* Sidebar - Image Viewer */}
          <div className="sidebar">
            <ImageViewer url={currentImage.url} caption={currentImage.caption} />

            {/* Connection Info */}
            <div className="card">
              <h3 style={{ marginBottom: 12 }}>通話情報</h3>
              <div style={{ fontSize: 14 }}>
                <div style={{ marginBottom: 8 }}>
                  <span style={{ color: '#666' }}>営業担当: </span>
                  <span style={{ fontWeight: 500 }}>{session.salesDisplayName}</span>
                </div>
                <div>
                  <span style={{ color: '#666' }}>参加者数: </span>
                  <span style={{ fontWeight: 500 }}>
                    {callState.remoteParticipants.length + 1}人
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
