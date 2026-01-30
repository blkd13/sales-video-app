import { useState } from 'react';

interface ImageViewerProps {
  url: string | null;
  caption?: string;
}

export function ImageViewer({ url, caption }: ImageViewerProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleLoad = () => {
    setIsLoading(false);
    setHasError(false);
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  return (
    <div className="card">
      <h3 style={{ marginBottom: 12 }}>共有画像</h3>
      <div className="image-viewer">
        <div className="image-viewer-content">
          {!url ? (
            <span>営業担当が画像を共有すると、ここに表示されます</span>
          ) : hasError ? (
            <span>画像の読み込みに失敗しました</span>
          ) : (
            <>
              {isLoading && (
                <div className="loading">
                  <div className="spinner" />
                  <span>読み込み中...</span>
                </div>
              )}
              <img
                src={url}
                alt={caption || '共有画像'}
                onLoad={handleLoad}
                onError={handleError}
                style={{ display: isLoading ? 'none' : 'block' }}
              />
            </>
          )}
        </div>
        {caption && url && !hasError && (
          <div className="image-viewer-caption">{caption}</div>
        )}
      </div>
    </div>
  );
}
