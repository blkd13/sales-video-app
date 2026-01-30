import { useState, useEffect, useCallback, useRef } from 'react';
import {
  CallClient,
  CallAgent,
  Call,
  LocalVideoStream,
  RemoteParticipant,
  VideoStreamRenderer,
  VideoStreamRendererView,
  DeviceManager,
} from '@azure/communication-calling';
import { AzureCommunicationTokenCredential } from '@azure/communication-common';

export interface CallState {
  isConnected: boolean;
  isConnecting: boolean;
  isMicrophoneOn: boolean;
  isCameraOn: boolean;
  localVideoStream: LocalVideoStream | null;
  remoteParticipants: RemoteParticipant[];
}

export interface UseAcsOptions {
  token: string;
  displayName: string;
}

export function useAcs({ token, displayName }: UseAcsOptions) {
  const [, setCallClient] = useState<CallClient | null>(null);
  const [callAgent, setCallAgent] = useState<CallAgent | null>(null);
  const [call, setCall] = useState<Call | null>(null);
  const [deviceManager, setDeviceManager] = useState<DeviceManager | null>(null);
  const [callState, setCallState] = useState<CallState>({
    isConnected: false,
    isConnecting: false,
    isMicrophoneOn: true,
    isCameraOn: true,
    localVideoStream: null,
    remoteParticipants: [],
  });
  const [error, setError] = useState<string | null>(null);

  const localVideoRef = useRef<HTMLDivElement | null>(null);
  const localVideoRendererRef = useRef<VideoStreamRenderer | null>(null);
  const localVideoViewRef = useRef<VideoStreamRendererView | null>(null);

  // Initialize call client and agent
  useEffect(() => {
    if (!token) return;

    const init = async () => {
      try {
        const client = new CallClient();
        const tokenCredential = new AzureCommunicationTokenCredential(token);
        const agent = await client.createCallAgent(tokenCredential, {
          displayName,
        });
        const dm = await client.getDeviceManager();
        await dm.askDevicePermission({ video: true, audio: true });

        setCallClient(client);
        setCallAgent(agent);
        setDeviceManager(dm);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to initialize ACS');
      }
    };

    init();

    return () => {
      callAgent?.dispose();
    };
  }, [token, displayName, callAgent]);

  // Start local video
  const startLocalVideo = useCallback(async () => {
    if (!deviceManager) return null;

    const cameras = await deviceManager.getCameras();
    if (cameras.length === 0) {
      setError('No camera found');
      return null;
    }

    const camera = cameras[0];
    const localVideoStream = new LocalVideoStream(camera);
    setCallState((prev) => ({ ...prev, localVideoStream, isCameraOn: true }));
    return localVideoStream;
  }, [deviceManager]);

  // Stop local video
  const stopLocalVideo = useCallback(async () => {
    if (localVideoViewRef.current) {
      localVideoViewRef.current.dispose();
      localVideoViewRef.current = null;
    }
    if (localVideoRendererRef.current) {
      localVideoRendererRef.current.dispose();
      localVideoRendererRef.current = null;
    }
    setCallState((prev) => ({ ...prev, localVideoStream: null, isCameraOn: false }));
  }, []);

  // Render local video to element
  const renderLocalVideo = useCallback(
    async (element: HTMLDivElement) => {
      localVideoRef.current = element;

      if (!callState.localVideoStream) return;

      try {
        const renderer = new VideoStreamRenderer(callState.localVideoStream);
        localVideoRendererRef.current = renderer;
        const view = await renderer.createView({
          scalingMode: 'Crop',
          isMirrored: true,
        });
        localVideoViewRef.current = view;
        element.appendChild(view.target);
      } catch (err) {
        console.error('Failed to render local video:', err);
      }
    },
    [callState.localVideoStream]
  );

  // Join a group call
  const joinCall = useCallback(
    async (groupId: string) => {
      if (!callAgent) {
        setError('Call agent not initialized');
        return;
      }

      setCallState((prev) => ({ ...prev, isConnecting: true }));
      setError(null);

      try {
        const localVideoStream = await startLocalVideo();
        const videoOptions = localVideoStream
          ? { localVideoStreams: [localVideoStream] }
          : undefined;

        const newCall = callAgent.join(
          { groupId },
          {
            videoOptions,
            audioOptions: { muted: false },
          }
        );

        setCall(newCall);

        // Subscribe to call state changes
        newCall.on('stateChanged', () => {
          const state = newCall.state;
          setCallState((prev) => ({
            ...prev,
            isConnecting: state === 'Connecting' || state === 'Ringing',
            isConnected: state === 'Connected',
          }));
        });

        // Subscribe to remote participants
        newCall.on('remoteParticipantsUpdated', (e) => {
          setCallState((prev) => ({
            ...prev,
            remoteParticipants: [...newCall.remoteParticipants],
          }));

          e.added.forEach((participant) => {
            participant.on('stateChanged', () => {
              setCallState((prev) => ({
                ...prev,
                remoteParticipants: [...newCall.remoteParticipants],
              }));
            });
          });
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to join call');
        setCallState((prev) => ({ ...prev, isConnecting: false }));
      }
    },
    [callAgent, startLocalVideo]
  );

  // Leave call
  const leaveCall = useCallback(async () => {
    if (!call) return;

    try {
      await call.hangUp();
      await stopLocalVideo();
      setCall(null);
      setCallState({
        isConnected: false,
        isConnecting: false,
        isMicrophoneOn: true,
        isCameraOn: true,
        localVideoStream: null,
        remoteParticipants: [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to leave call');
    }
  }, [call, stopLocalVideo]);

  // Toggle microphone
  const toggleMicrophone = useCallback(async () => {
    if (!call) return;

    try {
      if (callState.isMicrophoneOn) {
        await call.mute();
      } else {
        await call.unmute();
      }
      setCallState((prev) => ({ ...prev, isMicrophoneOn: !prev.isMicrophoneOn }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle microphone');
    }
  }, [call, callState.isMicrophoneOn]);

  // Toggle camera
  const toggleCamera = useCallback(async () => {
    if (!call) return;

    try {
      if (callState.isCameraOn && callState.localVideoStream) {
        await call.stopVideo(callState.localVideoStream);
        await stopLocalVideo();
      } else {
        const stream = await startLocalVideo();
        if (stream) {
          await call.startVideo(stream);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle camera');
    }
  }, [call, callState.isCameraOn, callState.localVideoStream, startLocalVideo, stopLocalVideo]);

  return {
    call,
    callState,
    error,
    isReady: !!callAgent,
    joinCall,
    leaveCall,
    toggleMicrophone,
    toggleCamera,
    renderLocalVideo,
    startLocalVideo,
  };
}
