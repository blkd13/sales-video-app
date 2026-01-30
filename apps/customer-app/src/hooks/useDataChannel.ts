import { useState, useCallback, useRef, useEffect } from 'react';
import {
  Call,
  DataChannelReceiver,
  DataChannelSender,
  Features,
} from '@azure/communication-calling';
import {
  DATA_CHANNEL_IDS,
  DataChannelMessage,
  ImageChangeMessage,
  serializeMessage,
  deserializeMessage,
  createHeartbeatMessage,
} from '@sales-video/shared-types';

export interface ImageState {
  url: string | null;
  caption?: string;
}

export interface UseDataChannelOptions {
  call: Call | null;
  onImageChange?: (url: string, caption?: string) => void;
  onImageClear?: () => void;
}

export function useDataChannel({ call, onImageChange, onImageClear }: UseDataChannelOptions) {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentImage, setCurrentImage] = useState<ImageState>({ url: null });

  const stateChannelSenderRef = useRef<DataChannelSender | null>(null);
  const receiversRef = useRef<DataChannelReceiver[]>([]);
  const heartbeatIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Handle incoming messages
  const handleMessage = useCallback(
    (message: DataChannelMessage) => {
      switch (message.type) {
        case 'IMAGE_CHANGE': {
          const imageMsg = message as ImageChangeMessage;
          setCurrentImage({
            url: imageMsg.payload.url,
            caption: imageMsg.payload.caption,
          });
          onImageChange?.(imageMsg.payload.url, imageMsg.payload.caption);
          break;
        }
        case 'CLEAR_IMAGE':
          setCurrentImage({ url: null });
          onImageClear?.();
          break;
        case 'HEARTBEAT':
          // Just acknowledge heartbeat from sales
          break;
        default:
          console.log('Unknown message type:', message);
      }
    },
    [onImageChange, onImageClear]
  );

  // Process messages from receiver
  const processReceiverMessage = useCallback(
    (receiver: DataChannelReceiver) => {
      receiver.on('messageReady', () => {
        const msg = receiver.readMessage();
        if (msg) {
          const text = new TextDecoder().decode(msg.data);
          const parsed = deserializeMessage(text);
          if (parsed) {
            handleMessage(parsed);
          }
        }
      });
    },
    [handleMessage]
  );

  // Initialize data channels when call is connected
  useEffect(() => {
    if (!call || call.state !== 'Connected') {
      setIsReady(false);
      return;
    }

    const setupChannels = async () => {
      try {
        const dataChannelFeature = call.feature(Features.DataChannel);

        // Create sender for state sync channel
        const stateChannel = await dataChannelFeature.createDataChannelSender({
          channelId: DATA_CHANNEL_IDS.STATE_SYNC,
          bitrateInKbps: 16,
        });
        stateChannelSenderRef.current = stateChannel;

        // Subscribe to incoming data
        dataChannelFeature.on('dataChannelReceiverCreated', (receiver: DataChannelReceiver) => {
          receiversRef.current.push(receiver);
          processReceiverMessage(receiver);
        });

        setIsReady(true);

        // Start heartbeat
        heartbeatIntervalRef.current = setInterval(() => {
          sendHeartbeat();
        }, 5000);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to setup data channels');
      }
    };

    setupChannels();

    return () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }
      receiversRef.current = [];
    };
  }, [call, call?.state, processReceiverMessage]);

  // Send heartbeat
  const sendHeartbeat = useCallback(async () => {
    if (!stateChannelSenderRef.current) return;

    try {
      const message = createHeartbeatMessage('customer');
      const data = new TextEncoder().encode(serializeMessage(message));
      await stateChannelSenderRef.current.sendMessage(data);
    } catch (err) {
      console.error('Failed to send heartbeat:', err);
    }
  }, []);

  return {
    isReady,
    error,
    currentImage,
  };
}
