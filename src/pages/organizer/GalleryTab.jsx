import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Mail, Plus, Download, Image as ImageIcon, Filter, UploadCloud, Tv } from 'lucide-react';
import api from '../../api/axios';
import {
  Card,
  Button,
  Badge,
  Modal,
  ConfirmDialog,
  Skeleton,
  EmptyState,
  useToast,
} from '../../components/ui';

const AI_STATUS_VARIANT = {
  PENDING: 'warning',
  FACES_DETECTED: 'info',
  MAPPED_TO_USERS: 'success',
  NO_FACES: 'neutral',
  FAILED: 'danger',
};

export const GalleryTab = ({ eventId, event, onEventChange, onRefreshEvent }) => {
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [galleryData, setGalleryData] = useState({ photos: [], photographers: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [photographerFilter, setPhotographerFilter] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [triggeringAI, setTriggeringAI] = useState(false);
  const [notifying, setNotifying] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  const fetchGallery = useCallback(
    async (photographerId = '') => {
      setLoading(true);
      try {
        const params = photographerId ? { photographer: photographerId } : {};
        const res = await api.get(`/photos/events/${eventId}/owner-gallery/`, { params });
        const data = res.data || {};
        setGalleryData({
          photos: Array.isArray(data.photos)
            ? data.photos
            : Array.isArray(data.results)
            ? data.results
            : [],
          photographers: Array.isArray(data.photographers) ? data.photographers : [],
          total: data.total ?? (Array.isArray(data.photos) ? data.photos.length : 0),
        });
      } catch (err) {
        console.error('Failed to load gallery', err);
        toast.error('Failed to load event gallery.');
      } finally {
        setLoading(false);
      }
    },
    [eventId, toast]
  );

  useEffect(() => {
    fetchGallery(photographerFilter);
  }, [fetchGallery, photographerFilter]);

  const executeTriggerAI = async () => {
    setTriggeringAI(true);
    try {
      const res = await api.post(`/events/${eventId}/trigger-classification/`);
      toast.success(res.data.message || 'AI classification triggered.');
    } catch (err) {
      toast.error(err.response?.data?.error || err.response?.data?.detail || 'Failed to trigger AI.');
    } finally {
      setTriggeringAI(false);
      setConfirmAction(null);
    }
  };

  const executeNotifyAttendees = async () => {
    setNotifying(true);
    try {
      const res = await api.post(`/photos/events/${eventId}/notify-attendees/`);
      toast.success(res.data.status || 'Attendee notifications queued.');
      onRefreshEvent?.();
    } catch (err) {
      toast.error(err.response?.data?.error || err.response?.data?.detail || 'Failed to notify attendees.');
    } finally {
      setNotifying(false);
      setConfirmAction(null);
    }
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      let successCount = 0;
      for (const file of files) {
        const formData = new FormData();
        formData.append('media_file', file);
        formData.append('caption', file.name);
        try {
          await api.post(`/photos/events/${eventId}/upload/`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          successCount += 1;
        } catch (err) {
          console.error('Failed to upload file:', file.name, err);
        }
      }
      if (successCount > 0) {
        toast.success(`Uploaded ${successCount} photo(s).`);
        fetchGallery(photographerFilter);
      } else {
        toast.error('Failed to upload photos.');
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const togglePublicGallery = async () => {
    try {
      const nextValue = !event?.is_public_gallery_enabled;
      await api.patch(`/events/${eventId}/update/`, { is_public_gallery_enabled: nextValue });
      onEventChange?.({ is_public_gallery_enabled: nextValue });
      toast.success(`Public gallery ${nextValue ? 'enabled' : 'disabled'}.`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update gallery visibility.');
    }
  };

  const getPhotoSrc = (photo) =>
    photo?.raw_media_file_url || photo?.media_file_url || photo?.thumbnail_url || photo?.media_file || '';

  return (
    <Card variant="elevated" padding="md">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1.25rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <ImageIcon size={18} color="var(--primary)" aria-hidden="true" />
          <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 600 }}>Event Gallery</h2>
          <Badge variant="primary" size="sm">
            {galleryData.total} photos
          </Badge>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <Button
            variant="primary"
            size="sm"
            loading={triggeringAI}
            leftIcon={<Camera size={14} />}
            onClick={() =>
              setConfirmAction({
                title: 'Run AI Classification',
                description: 'Trigger AI face detection and matching for all pending or failed photos?',
                confirmLabel: 'Run AI',
                variant: 'primary',
                onConfirm: executeTriggerAI,
              })
            }
          >
            Retry AI
          </Button>

          <Button
            variant="secondary"
            size="sm"
            loading={notifying}
            leftIcon={<Mail size={14} />}
            onClick={() =>
              setConfirmAction({
                title: 'Notify Attendees',
                description: 'Send gallery-ready emails to all attendees with AI-matched photos?',
                confirmLabel: 'Send Emails',
                variant: 'primary',
                onConfirm: executeNotifyAttendees,
              })
            }
          >
            {event?.attendees_notified_at
              ? `Notified ${new Date(event.attendees_notified_at).toLocaleDateString()}`
              : 'Notify Attendees'}
          </Button>

          <input
            type="file"
            multiple
            accept="image/*"
            style={{ display: 'none' }}
            ref={fileInputRef}
            onChange={handlePhotoUpload}
          />
          <Button
            variant="glass"
            size="sm"
            loading={uploading}
            leftIcon={<Plus size={14} />}
            onClick={() => fileInputRef.current?.click()}
          >
            Upload
          </Button>

          <Link
            to={`/upload/${eventId}`}
            className="ui-btn ui-btn--secondary ui-btn--sm"
            style={{ textDecoration: 'none' }}
          >
            <UploadCloud size={14} aria-hidden="true" /> Bulk Upload
          </Link>

          <a
            href={`/events/${eventId}/live-wall${
              event?.is_public === false && event?.share_token ? `?token=${event.share_token}` : ''
            }`}
            target="_blank"
            rel="noopener noreferrer"
            className="ui-btn ui-btn--secondary ui-btn--sm"
            style={{ textDecoration: 'none' }}
            title="Open full-screen Live Photo Wall & Venue QR Kiosk in a new tab"
          >
            <Tv size={14} aria-hidden="true" /> Live Wall
          </a>

          <button
            type="button"
            role="switch"
            aria-checked={Boolean(event?.is_public_gallery_enabled)}
            onClick={togglePublicGallery}
            className="ui-btn ui-btn--secondary ui-btn--sm"
          >
            <span>Public Gallery:</span>
            <strong style={{ color: event?.is_public_gallery_enabled ? 'var(--success)' : 'var(--on-surface-muted)' }}>
              {event?.is_public_gallery_enabled ? 'ON' : 'OFF'}
            </strong>
          </button>
        </div>
      </div>

      {galleryData.photographers.length > 0 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '1.25rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <Button
              size="sm"
              variant={!photographerFilter ? 'primary' : 'ghost'}
              onClick={() => setPhotographerFilter('')}
            >
              All ({galleryData.total})
            </Button>
            {galleryData.photographers.map((p) => (
              <Button
                key={p.id}
                size="sm"
                variant={photographerFilter === p.id ? 'primary' : 'ghost'}
                onClick={() => setPhotographerFilter(p.id)}
              >
                {p.full_name} ({p.photo_count})
              </Button>
            ))}
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <Filter size={14} color="var(--on-surface-muted)" aria-hidden="true" />
            <select
              aria-label="Filter by photographer"
              value={photographerFilter}
              onChange={(e) => setPhotographerFilter(e.target.value)}
              className="ui-input"
              style={{ minHeight: '34px', padding: '0.35rem 0.7rem', width: 'auto', fontSize: 'var(--text-sm)' }}
            >
              <option value="">All Photographers</option>
              {galleryData.photographers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name} ({p.photo_count})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {loading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: '1rem',
          }}
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} height="190px" borderRadius="12px" />
          ))}
        </div>
      ) : galleryData.photos.length === 0 ? (
        <EmptyState
          icon={<Camera size={24} />}
          title="No photos uploaded yet"
          description="Assigned photographers can upload from their dashboard, or you can upload photos directly."
          action={
            <Button
              variant="primary"
              loading={uploading}
              leftIcon={<Plus size={15} />}
              onClick={() => fileInputRef.current?.click()}
            >
              Upload Photos
            </Button>
          }
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: '1rem',
          }}
        >
          {galleryData.photos.map((photo) => {
            const imgSrc = getPhotoSrc(photo);
            return (
              <article
                key={photo.id}
                style={{
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--surface)',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(photo)}
                  style={{
                    padding: 0,
                    background: 'var(--surface-high)',
                    aspectRatio: '4 / 3',
                    overflow: 'hidden',
                    display: 'block',
                    width: '100%',
                  }}
                  aria-label={photo.caption || 'Preview photo'}
                >
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={photo.caption || 'Event photo'}
                      loading="lazy"
                      decoding="async"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <Camera size={24} style={{ opacity: 0.35 }} />
                  )}
                </button>
                <div
                  style={{
                    padding: '0.65rem 0.75rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 'var(--text-xs)',
                        fontWeight: 600,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {photo.uploader_full_name || 'Uploader'}
                    </div>
                    <Badge
                      variant={AI_STATUS_VARIANT[photo.ai_status] || 'neutral'}
                      size="sm"
                      style={{ marginTop: '0.25rem' }}
                    >
                      {photo.ai_status?.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  {imgSrc && (
                    <a
                      href={imgSrc}
                      download
                      className="ui-btn ui-btn--ghost ui-btn--sm"
                      aria-label="Download photo"
                    >
                      <Download size={14} />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(lightboxPhoto)}
        onClose={() => setLightboxPhoto(null)}
        title={lightboxPhoto?.caption || 'Photo Preview'}
        description={
          lightboxPhoto
            ? `Uploaded by ${lightboxPhoto.uploader_full_name || 'Photographer'} · ${new Date(
                lightboxPhoto.created_at
              ).toLocaleDateString()}`
            : undefined
        }
        size="lg"
        footer={
          lightboxPhoto && (
            <a
              href={getPhotoSrc(lightboxPhoto)}
              download
              className="ui-btn ui-btn--primary ui-btn--sm"
            >
              <Download size={14} /> Download Original
            </a>
          )
        }
      >
        {lightboxPhoto && (
          <img
            src={getPhotoSrc(lightboxPhoto)}
            alt={lightboxPhoto.caption || 'Event photo preview'}
            style={{
              width: '100%',
              maxHeight: '68vh',
              objectFit: 'contain',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-color)',
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={confirmAction?.onConfirm}
        title={confirmAction?.title}
        description={confirmAction?.description}
        confirmLabel={confirmAction?.confirmLabel}
        variant={confirmAction?.variant || 'primary'}
        loading={triggeringAI || notifying}
      />
    </Card>
  );
};

export default GalleryTab;
