import { useEffect, useRef } from 'react';
import {
  RemoteParticipant,
  RemoteVideoStream,
  VideoStreamRenderer,
  VideoStreamRendererView,
} from '@azure/communication-calling';

interface VideoTileProps {
  participant?: RemoteParticipant;
  stream?: RemoteVideoStream;
  label: string;
  isLocal?: boolean;
  localVideoRef?: (element: HTMLDivElement | null) => void;
}

export function VideoTile({
  participant: _participant,
  stream,
  label,
  isLocal,
  localVideoRef,
}: VideoTileProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<VideoStreamRenderer | null>(null);
  const viewRef = useRef<VideoStreamRendererView | null>(null);

  useEffect(() => {
    if (isLocal && localVideoRef && containerRef.current) {
      localVideoRef(containerRef.current);
      return;
    }

    if (!stream || !containerRef.current) return;

    const renderStream = async () => {
      try {
        if (stream.isAvailable) {
          const renderer = new VideoStreamRenderer(stream);
          rendererRef.current = renderer;
          const view = await renderer.createView({ scalingMode: 'Crop' });
          viewRef.current = view;
          containerRef.current?.appendChild(view.target);
        }
      } catch (err) {
        console.error('Failed to render remote video:', err);
      }
    };

    renderStream();

    stream.on('isAvailableChanged', () => {
      if (stream.isAvailable) {
        renderStream();
      } else {
        if (viewRef.current) {
          viewRef.current.dispose();
          viewRef.current = null;
        }
        if (rendererRef.current) {
          rendererRef.current.dispose();
          rendererRef.current = null;
        }
      }
    });

    return () => {
      if (viewRef.current) {
        viewRef.current.dispose();
      }
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
    };
  }, [stream, isLocal, localVideoRef]);

  return (
    <div className="video-tile">
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      <div className="video-tile-label">{label}</div>
    </div>
  );
}
