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
  serializeMessage,
  deserializeMessage,
  createImageChangeMessage,
  createClearImageMessage,
  createHeartbeatMessage,
  UserRole,
} from '@sales-video/shared-types';

export interface UseDataChannelOptions {
  call: Call | null;
  role: UserRole;
  onMessage?: (message: DataChannelMessage) => void;
}

export function useDataChannel({ call, role, onMessage }: UseDataChannelOptions) {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const imageChannelSenderRef = useRef<DataChannelSender | null>(null);
  const stateChannelSenderRef = useRef<DataChannelSender | null>(null);
  const receiversRef = useRef<DataChannelReceiver[]>([]);
  const heartbeatIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Handle incoming message from receiver
  const processReceiverMessage = useCallback(
    (receiver: DataChannelReceiver) => {
      receiver.on('messageReady', () => {
        const message = receiver.readMessage();
        if (message) {
          const text = new TextDecoder().decode(message.data);
          const parsed = deserializeMessage(text);
          if (parsed && onMessage) {
            onMessage(parsed);
          }
        }
      });
    },
    [onMessage]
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

        // Create senders for both channels
        const imageChannel = await dataChannelFeature.createDataChannelSender({
          channelId: DATA_CHANNEL_IDS.IMAGE_CONTROL,
          bitrateInKbps: 32,
        });
        imageChannelSenderRef.current = imageChannel;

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

  // Send a message on a channel
  const sendMessage = useCallback(
    async (message: DataChannelMessage, channelId: number = DATA_CHANNEL_IDS.IMAGE_CONTROL) => {
      const sender =
        channelId === DATA_CHANNEL_IDS.IMAGE_CONTROL
          ? imageChannelSenderRef.current
          : stateChannelSenderRef.current;

      if (!sender) {
        console.warn('Data channel sender not ready');
        return;
      }

      try {
        const data = new TextEncoder().encode(serializeMessage(message));
        await sender.sendMessage(data);
      } catch (err) {
        console.error('Failed to send message:', err);
      }
    },
    []
  );

  // Send image change
  const sendImageChange = useCallback(
    (url: string, caption?: string) => {
      const message = createImageChangeMessage(url, caption);
      sendMessage(message, DATA_CHANNEL_IDS.IMAGE_CONTROL);
    },
    [sendMessage]
  );

  // Send clear image
  const sendClearImage = useCallback(() => {
    const message = createClearImageMessage();
    sendMessage(message, DATA_CHANNEL_IDS.IMAGE_CONTROL);
  }, [sendMessage]);

  // Send heartbeat
  const sendHeartbeat = useCallback(() => {
    const message = createHeartbeatMessage(role);
    sendMessage(message, DATA_CHANNEL_IDS.STATE_SYNC);
  }, [role, sendMessage]);

  return {
    isReady,
    error,
    sendImageChange,
    sendClearImage,
    sendMessage,
  };
}
