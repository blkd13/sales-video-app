import { useState } from 'react';

interface ImageSelectorProps {
  onImageSelect: (url: string, caption?: string) => void;
  onClearImage: () => void;
}

// Sample preset images for demonstration
const PRESET_IMAGES = [
  {
    url: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800',
    caption: '物件外観',
  },
  {
    url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
    caption: 'リビング',
  },
  {
    url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800',
    caption: 'キッチン',
  },
  {
    url: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800',
    caption: '寝室',
  },
  {
    url: 'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=800',
    caption: 'バスルーム',
  },
  {
    url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800',
    caption: '間取り図',
  },
];

export function ImageSelector({ onImageSelect, onClearImage }: ImageSelectorProps) {
  const [customUrl, setCustomUrl] = useState('');
  const [customCaption, setCustomCaption] = useState('');
  const [selectedUrl, setSelectedUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);

  const handlePresetSelect = (image: { url: string; caption: string }) => {
    setSelectedUrl(image.url);
    setCustomUrl(image.url);
    setCustomCaption(image.caption);
    setPreviewError(false);
    onImageSelect(image.url, image.caption);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;

    setSelectedUrl(customUrl);
    setPreviewError(false);
    onImageSelect(customUrl, customCaption || undefined);
  };

  const handleClear = () => {
    setSelectedUrl(null);
    setCustomUrl('');
    setCustomCaption('');
    setPreviewError(false);
    onClearImage();
  };

  return (
    <div className="card">
      <h3 style={{ marginBottom: 16 }}>画像共有</h3>

      <div className="image-selector">
        {/* Preview */}
        <div className="preview">
          {selectedUrl && !previewError ? (
            <img
              src={selectedUrl}
              alt="Preview"
              onError={() => setPreviewError(true)}
            />
          ) : (
            <span>画像を選択してください</span>
          )}
        </div>

        {/* Custom URL input */}
        <form onSubmit={handleCustomSubmit}>
          <div className="form-group">
            <label htmlFor="imageUrl">画像URL</label>
            <input
              type="url"
              id="imageUrl"
              className="input"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="form-group">
            <label htmlFor="caption">キャプション（任意）</label>
            <input
              type="text"
              id="caption"
              className="input"
              value={customCaption}
              onChange={(e) => setCustomCaption(e.target.value)}
              placeholder="例: 物件写真1"
            />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary">
              送信
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleClear}>
              クリア
            </button>
          </div>
        </form>

        {/* Preset images */}
        <div>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
            プリセット画像
          </label>
          <div className="image-presets">
            {PRESET_IMAGES.map((image, index) => (
              <button
                key={index}
                className={`preset-btn ${selectedUrl === image.url ? 'selected' : ''}`}
                onClick={() => handlePresetSelect(image)}
                title={image.caption}
              >
                <img src={image.url} alt={image.caption} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
