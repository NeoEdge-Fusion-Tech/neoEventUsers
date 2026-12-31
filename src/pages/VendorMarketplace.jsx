import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Star,
  CheckCircle2,
  Camera,
  Briefcase,
  Sparkles,
  CalendarPlus,
  ExternalLink,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';
import { vendorService } from '../api/vendor';
import { eventService } from '../api/event';
import { useAuth } from '../hooks/useAuth';
import { Badge, Button, Modal, Skeleton, EmptyState, useToast } from '../components/ui';
import './VendorMarketplace.css';

const formatSubtype = (subtype) =>
  (subtype || 'Vendor')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

const VendorMarketplace = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [vendors, setVendors] = useState([]);
  const [facets, setFacets] = useState({ subtypes: [], locations: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [searchText, setSearchText] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [selectedSubtype, setSelectedSubtype] = useState('ALL');
  const [minRating, setMinRating] = useState('');
  const [sortBy, setSortBy] = useState('top_rated');

  // Direct Invite Modal (Event Owners)
  const [inviteVendor, setInviteVendor] = useState(null);
  const [ownerEvents, setOwnerEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [inviteRole, setInviteRole] = useState('PHOTOGRAPHER');
  const [inviting, setInviting] = useState(false);

  const isOwner = user?.role === 'OWNER' || user?.role === 'ADMIN';

  const fetchMarketplace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sort: sortBy };
      if (searchText.trim()) params.q = searchText.trim();
      if (locationFilter.trim()) params.location = locationFilter.trim();
      if (selectedSubtype && selectedSubtype !== 'ALL') params.subtype = selectedSubtype;
      if (minRating) params.min_rating = minRating;

      const res = await vendorService.getMarketplace(params);
      const data = res.data || {};
      setVendors(Array.isArray(data.results) ? data.results : []);
      if (data.facets) {
        setFacets({
          subtypes: Array.isArray(data.facets.subtypes) ? data.facets.subtypes : [],
          locations: Array.isArray(data.facets.locations) ? data.facets.locations : [],
        });
      }
    } catch (err) {
      console.error('Failed to load vendor marketplace', err);
      setError('Could not load creatives directory. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [searchText, locationFilter, selectedSubtype, minRating, sortBy]);

  useEffect(() => {
    const timer = setTimeout(fetchMarketplace, 200);
    return () => clearTimeout(timer);
  }, [fetchMarketplace]);

  const openInviteModal = async (vendor) => {
    setInviteVendor(vendor);
    setInviteRole(vendor.subtype || 'PHOTOGRAPHER');
    try {
      const res = await eventService.getMyEvents();
      const list = (res.data?.results || res.data || []).filter((e) => !e.is_archived);
      setOwnerEvents(list);
      setSelectedEventId(list[0]?.id || '');
    } catch (err) {
      console.error('Failed to load owner events', err);
      setOwnerEvents([]);
    }
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!inviteVendor || !selectedEventId) return;
    setInviting(true);
    try {
      await eventService.inviteVendor(selectedEventId, {
        vendor_name: inviteVendor.business_name,
        vendor_email: inviteVendor.email,
        vendor_phone: inviteVendor.phone_number || '',
        role: inviteRole,
      });
      toast.success(`Invitation sent to ${inviteVendor.business_name}!`);
      setInviteVendor(null);
    } catch (err) {
      toast.error(
        err.response?.data?.detail ||
          err.response?.data?.error ||
          'Could not invite vendor (they may already be invited to this event).'
      );
    } finally {
      setInviting(false);
    }
  };

  const subtypePills = ['ALL', ...facets.subtypes];

  return (
    <div className="marketplace-page">
      <section className="marketplace-hero">
        <Badge variant="primary" size="sm">
          <Sparkles size={12} aria-hidden="true" /> Verified Event Creatives
        </Badge>
        <h1 className="marketplace-hero__title">
          Discover <span className="marketplace-hero__accent">Photographers &amp; Vendors</span>
        </h1>
        <p className="marketplace-hero__subtitle">
          Browse vetted photographers, videographers, planners, DJs, and caterers backed by real
          event portfolios and verified attendee ratings.
        </p>

        <div className="marketplace-search-bar">
          <div className="marketplace-input-wrap">
            <Search size={17} color="var(--primary)" aria-hidden="true" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search by business name, specialty, or style..."
              aria-label="Search creatives"
            />
          </div>
          <div className="marketplace-input-wrap">
            <MapPin size={17} color="var(--primary)" aria-hidden="true" />
            <input
              type="text"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="City, state, or country..."
              aria-label="Filter by location"
            />
          </div>
          <div className="marketplace-input-wrap" style={{ minWidth: '170px' }}>
            <SlidersHorizontal size={15} color="var(--on-surface-muted)" aria-hidden="true" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort creatives"
            >
              <option value="top_rated">Top Rated</option>
              <option value="most_experienced">Most Experienced</option>
              <option value="rate_asc">Rate: Low to High</option>
              <option value="rate_desc">Rate: High to Low</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>
      </section>

      <div className="marketplace-filters">
        <div className="marketplace-pills" role="group" aria-label="Filter by category">
          {subtypePills.map((sub) => (
            <button
              key={sub}
              type="button"
              className={`marketplace-pill ${
                selectedSubtype === sub ? 'marketplace-pill--active' : ''
              }`.trim()}
              onClick={() => setSelectedSubtype(sub)}
              aria-pressed={selectedSubtype === sub}
            >
              {sub === 'ALL' ? 'All Creatives' : formatSubtype(sub)}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <select
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            aria-label="Minimum rating"
            className="ui-input"
            style={{ minHeight: '36px', padding: '0.35rem 0.7rem', width: 'auto', fontSize: '0.82rem' }}
          >
            <option value="">Any Rating</option>
            <option value="4">4.0★ &amp; up</option>
            <option value="4.5">4.5★ &amp; up</option>
          </select>
          {!loading && (
            <span className="home-result-count">
              {vendors.length} {vendors.length === 1 ? 'creative' : 'creatives'}
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="marketplace-grid" aria-label="Loading creatives">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} height="330px" borderRadius="16px" />
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={<Briefcase size={26} />}
          title="Could not load creatives"
          description={error}
          action={
            <Button variant="primary" onClick={fetchMarketplace}>
              Retry
            </Button>
          }
        />
      ) : vendors.length === 0 ? (
        <EmptyState
          icon={<Camera size={26} />}
          title="No matching creatives found"
          description="Try broadening your search keywords, location, or category filter."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearchText('');
                setLocationFilter('');
                setSelectedSubtype('ALL');
                setMinRating('');
              }}
            >
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="marketplace-grid">
          {vendors.map((v) => {
            const previews = v.portfolio_previews || [];
            const collageClass =
              previews.length >= 3
                ? 'vendor-card__collage--3'
                : previews.length === 2
                ? 'vendor-card__collage--2'
                : 'vendor-card__collage--1';
            const locationLabel = [v.city, v.state_or_county, v.country].filter(Boolean).join(', ');
            const initials = (v.business_name || 'V').slice(0, 2).toUpperCase();
            const profilePath = v.custom_url ? `/p/${v.custom_url}` : `/vendor/profile/${v.id}`;

            return (
              <article key={v.id} className="vendor-card">
                <div className={`vendor-card__collage ${collageClass}`}>
                  <span className="vendor-card__role-tag">{formatSubtype(v.subtype)}</span>
                  {v.rating_count > 0 && (
                    <span className="vendor-card__rating-pill">
                      <Star size={12} fill="#fbbf24" color="#fbbf24" aria-hidden="true" />
                      {Number(v.average_rating).toFixed(1)} ({v.rating_count})
                    </span>
                  )}

                  {previews.length > 0 ? (
                    previews.slice(0, 3).map((url, idx) => (
                      <div key={idx} className="vendor-card__tile">
                        <img
                          src={url}
                          alt={`${v.business_name} work ${idx + 1}`}
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    ))
                  ) : (
                    <div className="vendor-card__placeholder">
                      <Camera size={28} />
                      <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>Portfolio Showcase</span>
                    </div>
                  )}
                </div>

                <div className="vendor-card__body">
                  <div className="vendor-card__head">
                    <div className="vendor-card__avatar">
                      {v.profile_image ? (
                        <img src={v.profile_image} alt={v.business_name} />
                      ) : (
                        initials
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <h2 className="vendor-card__name">
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {v.business_name}
                        </span>
                        {v.is_verified && (
                          <CheckCircle2
                            size={15}
                            color="#22c55e"
                            aria-label="Verified Business"
                            style={{ flexShrink: 0 }}
                          />
                        )}
                      </h2>
                      {v.service_title && <div className="vendor-card__service">{v.service_title}</div>}
                    </div>
                  </div>

                  {v.bio && <p className="vendor-card__bio">{v.bio}</p>}

                  <div className="vendor-card__meta">
                    {locationLabel && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <MapPin size={13} color="var(--primary)" aria-hidden="true" />
                        {locationLabel}
                      </span>
                    )}
                    {v.years_of_experience > 0 && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Clock size={13} color="var(--primary)" aria-hidden="true" />
                        {v.years_of_experience} yr{v.years_of_experience === 1 ? '' : 's'} exp
                      </span>
                    )}
                    {v.events_completed > 0 && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Briefcase size={13} color="var(--primary)" aria-hidden="true" />
                        {v.events_completed} event{v.events_completed === 1 ? '' : 's'}
                      </span>
                    )}
                    {v.base_rate !== null && v.base_rate > 0 && (
                      <span style={{ color: 'var(--primary)', fontWeight: 700 }}>
                        From ₦{Number(v.base_rate).toLocaleString()}
                      </span>
                    )}
                  </div>

                  <div className="vendor-card__actions">
                    <Link
                      to={profilePath}
                      className="ui-btn ui-btn--secondary ui-btn--sm"
                      style={{ flex: 1, textDecoration: 'none', justifyContent: 'center' }}
                    >
                      <ExternalLink size={14} aria-hidden="true" /> View Portfolio
                    </Link>
                    {isOwner && v.email && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        leftIcon={<CalendarPlus size={14} />}
                        onClick={() => openInviteModal(v)}
                      >
                        Invite
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Quick Invite Vendor to Event Modal */}
      <Modal
        open={Boolean(inviteVendor)}
        onClose={() => setInviteVendor(null)}
        title={`Invite ${inviteVendor?.business_name || 'Vendor'}`}
        description="Select one of your active events to send an official vendor assignment invitation."
        size="sm"
      >
        {ownerEvents.length === 0 ? (
          <div style={{ padding: '0.5rem 0', fontSize: '0.9rem', color: 'var(--on-surface-variant)' }}>
            You don&apos;t have any active events yet. Create an event from your Organizer Console first.
          </div>
        ) : (
          <form onSubmit={handleSendInvite} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--on-surface-muted)', marginBottom: '0.4rem' }}>
                Select Event
              </label>
              <select
                required
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="ui-input"
              >
                {ownerEvents.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--on-surface-muted)', marginBottom: '0.4rem' }}>
                Role on Event
              </label>
              <input
                type="text"
                required
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value.toUpperCase())}
                className="ui-input"
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
              <Button type="button" variant="secondary" size="sm" onClick={() => setInviteVendor(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={inviting} leftIcon={<CalendarPlus size={14} />}>
                Send Invitation
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default VendorMarketplace;
