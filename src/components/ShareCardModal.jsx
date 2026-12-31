import React, { useEffect, useRef, useState } from 'react';
import { Download, Share2, Sparkles, Loader2, AlertCircle } from 'lucide-react';
import { Modal, Button, useToast } from './ui';

const FORMATS = {
  story: { label: 'Story (9:16)', width: 1080, height: 1920 },
  post: { label: 'Post (4:5)', width: 1080, height: 1350 },
};

const THEMES = {
  midnight: {
    label: 'Midnight Gold',
    bg: '#080C14',
    accent: '#FFB173',
    text: '#FFFFFF',
    subtext: '#CBD5E1',
    frameBg: '#121A2B',
  },
  cinematic: {
    label: 'Cinematic Bleed',
    bg: '#060911',
    accent: '#FFB173',
    text: '#FFFFFF',
    subtext: '#E2E8F0',
    frameBg: '#060911',
  },
  editorial: {
    label: 'Editorial Ivory',
    bg: '#F8F5F0',
    accent: '#D97706',
    text: '#0F172A',
    subtext: '#475569',
    frameBg: '#FFFFFF',
  },
};

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

const ShareCardModal = ({
  open,
  onClose,
  photoUrl,
  eventTitle = 'NeoEvent',
  eventDate = '',
  venueName = '',
  photographerName = '',
}) => {
  const canvasRef = useRef(null);
  const toast = useToast();

  const [format, setFormat] = useState('story');
  const [themeKey, setThemeKey] = useState('midnight');
  const [showEventInfo, setShowEventInfo] = useState(true);
  const [showCredit, setShowCredit] = useState(true);
  const [showBrand, setShowBrand] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!open || !photoUrl) return undefined;
    let cancelled = false;
    setRendering(true);
    setRenderError('');

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled || !canvasRef.current) return;
      try {
        const canvas = canvasRef.current;
        const { width, height } = FORMATS[format];
        const theme = THEMES[themeKey];
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // 1. Background
        ctx.fillStyle = theme.bg;
        ctx.fillRect(0, 0, width, height);

        if (themeKey === 'midnight') {
          const glow = ctx.createRadialGradient(width * 0.85, height * 0.12, 40, width * 0.85, height * 0.12, width * 0.7);
          glow.addColorStop(0, 'rgba(255, 177, 115, 0.22)');
          glow.addColorStop(1, 'rgba(8, 12, 20, 0)');
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, width, height);
        }

        // 2. Photo placement
        if (themeKey === 'cinematic') {
          drawCoverImage(ctx, img, 0, 0, width, height);
          const grad = ctx.createLinearGradient(0, height * 0.48, 0, height);
          grad.addColorStop(0, 'rgba(6, 9, 17, 0)');
          grad.addColorStop(0.55, 'rgba(6, 9, 17, 0.65)');
          grad.addColorStop(1, 'rgba(6, 9, 17, 0.94)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, width, height);
        } else {
          const pad = 68;
          const topPad = format === 'story' ? 140 : 84;
          const bottomSpace = format === 'story' ? 420 : 300;
          const photoW = width - pad * 2;
          const photoH = height - topPad - bottomSpace;

          ctx.save();
          drawRoundedRect(ctx, pad, topPad, photoW, photoH, 34);
          ctx.clip();
          drawCoverImage(ctx, img, pad, topPad, photoW, photoH);
          ctx.restore();

          // Subtle crisp border around photo
          ctx.save();
          drawRoundedRect(ctx, pad, topPad, photoW, photoH, 34);
          ctx.lineWidth = 3;
          ctx.strokeStyle = themeKey === 'midnight' ? 'rgba(255, 177, 115, 0.45)' : 'rgba(15, 23, 42, 0.12)';
          ctx.stroke();
          ctx.restore();
        }

        // 3. Footer Typography Block
        const leftX = 76;
        let cursorY = height - (format === 'story' ? 290 : 210);

        if (showEventInfo) {
          // Accent pill
          ctx.fillStyle = theme.accent;
          drawRoundedRect(ctx, leftX, cursorY - 46, 56, 6, 3);
          ctx.fill();

          ctx.fillStyle = theme.text;
          ctx.font = '800 54px Inter, system-ui, -apple-system, sans-serif';
          const titleText = eventTitle.length > 28 ? `${eventTitle.slice(0, 27)}…` : eventTitle;
          ctx.fillText(titleText, leftX, cursorY + 12);

          const metaParts = [eventDate, venueName].filter(Boolean);
          if (metaParts.length > 0) {
            ctx.fillStyle = theme.subtext;
            ctx.font = '500 30px Inter, system-ui, -apple-system, sans-serif';
            ctx.fillText(metaParts.join('  •  '), leftX, cursorY + 62);
          }
          cursorY += 120;
        }

        // Bottom metadata bar (photographer credit + NeoEvent brand)
        const bottomY = height - 72;
        if (showCredit && photographerName) {
          ctx.fillStyle = theme.subtext;
          ctx.font = '600 28px Inter, system-ui, -apple-system, sans-serif';
          ctx.fillText(`Photo by ${photographerName}`, leftX, bottomY);
        }

        if (showBrand) {
          ctx.textAlign = 'right';
          ctx.fillStyle = theme.accent;
          ctx.font = '800 28px Inter, system-ui, -apple-system, sans-serif';
          ctx.fillText('NEOEVENT AI', width - leftX, bottomY);
          ctx.textAlign = 'left';
        }
      } catch (err) {
        console.error('Canvas render failed', err);
        setRenderError('Could not render share card for this image.');
      } finally {
        setRendering(false);
      }
    };

    img.onerror = () => {
      if (cancelled) return;
      setRendering(false);
      setRenderError('Could not load photo for card generation (CORS or network error).');
    };

    img.src = photoUrl;
    return () => {
      cancelled = true;
    };
  }, [open, photoUrl, format, themeKey, showEventInfo, showCredit, showBrand, eventTitle, eventDate, venueName, photographerName]);

  const exportCardBlob = () =>
    new Promise((resolve, reject) => {
      if (!canvasRef.current) {
        reject(new Error('Canvas not ready'));
        return;
      }
      canvasRef.current.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to export PNG'));
        },
        'image/png',
        0.95
      );
    });

  const handleDownload = async () => {
    setExporting(true);
    try {
      const blob = await exportCardBlob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = (eventTitle || 'neoevent').toLowerCase().replace(/[^a-z0-9]+/g, '_');
      a.href = url;
      a.download = `${slug}_${format}_card.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Branded share card downloaded!');
    } catch (err) {
      console.error(err);
      toast.error('Could not export share card.');
    } finally {
      setExporting(false);
    }
  };

  const handleNativeShare = async () => {
    setExporting(true);
    try {
      const blob = await exportCardBlob();
      const slug = (eventTitle || 'neoevent').toLowerCase().replace(/[^a-z0-9]+/g, '_');
      const file = new File([blob], `${slug}_${format}_card.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${eventTitle} — Captured on NeoEvent`,
          text: photographerName
            ? `Captured at ${eventTitle} by ${photographerName} via NeoEvent AI!`
            : `Captured at ${eventTitle} via NeoEvent AI!`,
        });
        toast.success('Shared successfully!');
      } else {
        await handleDownload();
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error(err);
        toast.error('Share unavailable on this browser — downloaded PNG instead.');
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Branded Share Card Studio"
      description="Create an instant social story or feed card with event branding and photographer credit."
      size="lg"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', width: '100%', flexWrap: 'wrap' }}>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={exporting}
            disabled={rendering || Boolean(renderError)}
            leftIcon={<Download size={15} />}
            onClick={handleDownload}
          >
            Download PNG
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={exporting}
            disabled={rendering || Boolean(renderError)}
            leftIcon={<Share2 size={15} />}
            onClick={handleNativeShare}
          >
            Share Story
          </Button>
        </div>
      }
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '1.5rem',
          alignItems: 'start',
        }}
      >
        {/* Live Canvas Preview */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            background: 'var(--bg-color)',
            borderRadius: '14px',
            padding: '1rem',
            border: '1px solid var(--border-subtle)',
            minHeight: '340px',
            position: 'relative',
          }}
        >
          {rendering && (
            <div style={{ position: 'absolute', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)' }}>
              <Loader2 className="animate-spin" size={22} />
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Rendering card...</span>
            </div>
          )}
          {renderError ? (
            <div style={{ textAlign: 'center', color: '#f87171', padding: '1rem', fontSize: '0.88rem' }}>
              <AlertCircle size={28} style={{ marginBottom: '0.5rem' }} />
              <div>{renderError}</div>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              style={{
                maxWidth: '100%',
                maxHeight: '54vh',
                height: 'auto',
                borderRadius: '10px',
                boxShadow: '0 12px 32px rgba(0,0,0,0.45)',
                opacity: rendering ? 0.3 : 1,
                transition: 'opacity 0.2s ease',
              }}
            />
          )}
        </div>

        {/* Customization Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--on-surface-muted)', marginBottom: '0.5rem' }}>
              Format
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              {Object.entries(FORMATS).map(([key, cfg]) => (
                <Button
                  key={key}
                  type="button"
                  size="sm"
                  variant={format === key ? 'primary' : 'secondary'}
                  onClick={() => setFormat(key)}
                >
                  {cfg.label}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--on-surface-muted)', marginBottom: '0.5rem' }}>
              Card Style
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {Object.entries(THEMES).map(([key, t]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setThemeKey(key)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.6rem 0.85rem',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    background: themeKey === key ? 'rgba(255, 177, 115, 0.14)' : 'var(--surface-low)',
                    border: `1px solid ${themeKey === key ? 'var(--primary)' : 'var(--border-subtle)'}`,
                    color: 'var(--on-surface)',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                  }}
                >
                  <span>{t.label}</span>
                  <span
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      background: t.bg,
                      border: `2px solid ${t.accent}`,
                    }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--on-surface-muted)', marginBottom: '0.5rem' }}>
              Overlays
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.86rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={showEventInfo} onChange={(e) => setShowEventInfo(e.target.checked)} />
                <span>Event title, date &amp; venue</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={showCredit} onChange={(e) => setShowCredit(e.target.checked)} />
                <span>Photographer credit ({photographerName || 'Event Photographer'})</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={showBrand} onChange={(e) => setShowBrand(e.target.checked)} />
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Sparkles size={13} color="var(--primary)" /> NeoEvent AI badge
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default ShareCardModal;
