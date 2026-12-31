import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Calendar,
  ArrowRight,
  Play,
  Sparkles,
  X,
  RefreshCw,
  AlertCircle,
  Camera,
  Star,
  CheckCircle2,
  Fingerprint,
  Tv,
  Share2,
  ShieldCheck,
  Briefcase,
  Ticket,
} from 'lucide-react';
import api from '../api/axios';
import { formatDateRange } from '../utils/dateUtils';
import { formatCurrency } from '../utils/currency';
import { Button, Badge, Tabs, EventCardSkeleton, EmptyState } from '../components/ui';
import Footer from '../components/Footer';
import pillarEventsImg from '../assets/landing/pillar_events.jpg';
import pillarCreativesImg from '../assets/landing/pillar_creatives.jpg';
import pillarMemoriesImg from '../assets/landing/pillar_memories.jpg';
import './Home.css';

const getRegistrationStatus = (event) => {
  const now = new Date();
  if (event.registration_start && new Date(event.registration_start) > now) return 'Yet to Start';
  if (event.end_date && new Date(event.end_date) < now) return 'Past';
  if (event.registration_deadline && new Date(event.registration_deadline) < now) return 'Past';
  return 'In Progress';
};

const toFilterKey = (status) => status.toUpperCase().replace(/ /g, '_');

const formatSubtype = (subtype) =>
  (subtype || 'Creative')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

const Home = () => {
  const [events, setEvents] = useState([]);
  const [creatives, setCreatives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [freeOnly, setFreeOnly] = useState(false);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/events/');
      const data = response?.data?.results || response?.data;
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch events', err);
      setEvents([]);
      setError('Unable to load events right now. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Fetch featured creatives in background (non-blocking for events)
  useEffect(() => {
    let active = true;
    const loadCreatives = async () => {
      try {
        const res = await api.get('/vendors/marketplace/', { params: { sort: 'top_rated' } });
        const list = res?.data?.results;
        if (active && Array.isArray(list)) {
          setCreatives(list.slice(0, 3));
        }
      } catch {
        // Optional showcase strip — fail silently if offline or mocked
      }
    };
    loadCreatives();
    return () => {
      active = false;
    };
  }, []);

  const statusCounts = useMemo(() => {
    const counts = { ALL: events.length, IN_PROGRESS: 0, YET_TO_START: 0, PAST: 0 };
    for (const ev of events) {
      const key = toFilterKey(getRegistrationStatus(ev));
      if (counts[key] !== undefined) counts[key] += 1;
    }
    return counts;
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const loc = locationQuery.trim().toLowerCase();
    return events.filter((ev) => {
      const matchesStatus =
        statusFilter === 'ALL' || toFilterKey(getRegistrationStatus(ev)) === statusFilter;
      if (!matchesStatus) return false;
      if (freeOnly && ev.is_paid) return false;
      if (loc) {
        const locHaystack = [ev.venue_name, ev.location, ev.state_or_county, ev.country]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!locHaystack.includes(loc)) return false;
      }
      if (!q) return true;
      const haystack = [ev.title, ev.venue_name, ev.location, ev.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [events, statusFilter, searchQuery, locationQuery, freeOnly]);

  const filterTabs = useMemo(
    () => [
      { key: 'ALL', label: 'All Events', count: statusCounts.ALL },
      { key: 'IN_PROGRESS', label: 'In Progress', count: statusCounts.IN_PROGRESS },
      { key: 'YET_TO_START', label: 'Yet to Start', count: statusCounts.YET_TO_START },
      { key: 'PAST', label: 'Past', count: statusCounts.PAST },
    ],
    [statusCounts]
  );

  const scrollToEvents = () => {
    document.getElementById('events-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    scrollToEvents();
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setLocationQuery('');
    setFreeOnly(false);
    setStatusFilter('ALL');
  };

  const hasActiveFilter = Boolean(searchQuery || locationQuery || freeOnly || statusFilter !== 'ALL');

  return (
    <div className="home-page">
      {/* 1. Hero + Unified Dual-Input Search Pill */}
      <section className="home-hero">
        <div className="home-hero__glow" aria-hidden="true" />
        <div className="home-hero__inner">
          <span className="home-hero__eyebrow">
            <Sparkles size={13} aria-hidden="true" /> Events · Creatives · AI Memories
          </span>
          <h1 className="home-hero__title">
            One Place for Every <span className="home-hero__title-accent">Event, Creative</span>{' '}
            &amp; Memory.
          </h1>
          <p className="home-hero__subtitle">
            Book tickets to unforgettable events, hire vetted photographers &amp; vendors, and
            automatically receive every event photo you appear in via AI facial recognition.
          </p>

          <form className="home-search" onSubmit={handleSearchSubmit} role="search">
            <div className="home-search__segment">
              <span className="home-search__icon" aria-hidden="true">
                <Search size={18} strokeWidth={2.4} />
              </span>
              <input
                type="text"
                className="home-search__input"
                aria-label="Search events"
                placeholder="Search events, concerts, summits..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="home-search__clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="home-search__segment home-search__segment--loc">
              <span className="home-search__icon" aria-hidden="true">
                <MapPin size={17} strokeWidth={2.2} />
              </span>
              <input
                type="text"
                className="home-search__input"
                aria-label="Filter by city or venue"
                placeholder="All cities"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
              />
            </div>

            <Button type="submit" variant="primary" size="md" style={{ borderRadius: '999px' }}>
              Search
            </Button>
          </form>

          <div className="home-quick-chips">
            <button
              type="button"
              className="home-quick-chip"
              onClick={() => {
                setStatusFilter('IN_PROGRESS');
                setFreeOnly(false);
                scrollToEvents();
              }}
            >
              <Ticket size={13} aria-hidden="true" /> Open Registrations
            </button>
            <button
              type="button"
              className="home-quick-chip"
              onClick={() => {
                setFreeOnly((f) => !f);
                scrollToEvents();
              }}
            >
              <Sparkles size={13} aria-hidden="true" /> {freeOnly ? 'Showing Free Events ✓' : 'Free Entry'}
            </button>
            <Link to="/vendors" className="home-quick-chip">
              <Camera size={13} aria-hidden="true" /> Hire Photographers
            </Link>
            <Link to="/tickets" className="home-quick-chip">
              <Fingerprint size={13} aria-hidden="true" /> Find My AI Photos
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Three Visual Ecosystem Pillar Cards (Above the Fold) */}
      <section className="home-pillars" aria-label="Platform pillars">
        <div className="home-pillars__grid">
          <button
            type="button"
            className="home-pillar-card"
            onClick={() => {
              handleResetFilters();
              scrollToEvents();
            }}
          >
            <div className="home-pillar-card__media">
              <img
                src={pillarEventsImg}
                alt="People enjoying an evening live event"
                className="home-pillar-card__img"
              />
              <span className="home-pillar-card__tag">Ticketing</span>
            </div>
            <div className="home-pillar-card__body">
              <div>
                <h2 className="home-pillar-card__title">Events</h2>
                <p className="home-pillar-card__desc">Find galas, concerts &amp; summits to attend</p>
              </div>
              <span className="home-pillar-card__arrow" aria-hidden="true">
                <ArrowRight size={16} />
              </span>
            </div>
          </button>

          <Link to="/vendors" className="home-pillar-card">
            <div className="home-pillar-card__media">
              <img
                src={pillarCreativesImg}
                alt="Professional event photographer with camera"
                className="home-pillar-card__img"
              />
              <span className="home-pillar-card__tag">Marketplace</span>
            </div>
            <div className="home-pillar-card__body">
              <div>
                <h2 className="home-pillar-card__title">Creatives</h2>
                <p className="home-pillar-card__desc">Hire rated photographers, DJs &amp; planners</p>
              </div>
              <span className="home-pillar-card__arrow" aria-hidden="true">
                <ArrowRight size={16} />
              </span>
            </div>
          </Link>

          <Link to="/tickets" className="home-pillar-card">
            <div className="home-pillar-card__media">
              <img
                src={pillarMemoriesImg}
                alt="Friends viewing AI-matched event photos on a smartphone"
                className="home-pillar-card__img"
              />
              <span className="home-pillar-card__tag">AI Photo Vault</span>
            </div>
            <div className="home-pillar-card__body">
              <div>
                <h2 className="home-pillar-card__title">AI Memories</h2>
                <p className="home-pillar-card__desc">Snap one selfie, unlock every photo you&apos;re in</p>
              </div>
              <span className="home-pillar-card__arrow" aria-hidden="true">
                <ArrowRight size={16} />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* 3. Live & Upcoming Events Catalog */}
      <section id="events-catalog" className="home-section">
        <div className="home-section__header">
          <div>
            <h2 className="home-section__title">
              Discover <span className="home-hero__title-accent">Live &amp; Upcoming Events</span>
            </h2>
            <p className="home-section__subtitle">
              Book verified digital passes with instant QR entry and automatic photo delivery.
            </p>
          </div>
          {hasActiveFilter && filteredEvents.length > 0 && (
            <Button variant="secondary" size="sm" onClick={handleResetFilters}>
              Clear Filters
            </Button>
          )}
        </div>

        <div className="home-toolbar">
          <Tabs
            tabs={filterTabs}
            activeKey={statusFilter}
            onChange={setStatusFilter}
            ariaLabel="Filter events by registration status"
          />
          {!loading && !error && (
            <span className="home-result-count">
              Showing {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'}
            </span>
          )}
        </div>

        {loading ? (
          <div className="home-event-grid" aria-label="Loading events">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <EventCardSkeleton key={n} />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon={<AlertCircle size={26} />}
            title="Couldn't load events"
            description={error}
            action={
              <Button variant="primary" leftIcon={<RefreshCw size={16} />} onClick={fetchEvents}>
                Try Again
              </Button>
            }
          />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            icon={<Calendar size={26} />}
            title={hasActiveFilter ? 'No matching events' : 'No events published yet'}
            description={
              hasActiveFilter
                ? 'Try clearing your search or switching to another status filter.'
                : 'Check back soon for upcoming experiences on NeoEvent.'
            }
            action={
              hasActiveFilter && (
                <Button variant="secondary" onClick={handleResetFilters}>
                  Reset Filters
                </Button>
              )
            }
          />
        ) : (
          <div className="home-event-grid">
            {filteredEvents.map((event) => {
              const regStatus = getRegistrationStatus(event);
              const isClickable = regStatus === 'In Progress';

              const cardContent = (
                <>
                  <div className="home-event-card__media">
                    {event.banner_image ? (
                      <img
                        src={event.banner_image}
                        alt={event.title}
                        loading="lazy"
                        decoding="async"
                        className="home-event-card__img"
                      />
                    ) : (
                      <div className="home-event-card__fallback" aria-hidden="true">
                        <Sparkles size={28} />
                      </div>
                    )}
                    <div className="home-event-card__badges">
                      {event.is_currently_holding && (
                        <Badge variant="primary" size="sm" dot>
                          LIVE
                        </Badge>
                      )}
                      <Badge variant="neutral" size="sm">
                        {event.is_paid ? 'TICKETED' : 'FREE ENTRY'}
                      </Badge>
                    </div>
                  </div>

                  <div className="home-event-card__body">
                    <div className="home-event-card__status">
                      <Play size={10} fill="currentColor" aria-hidden="true" />
                      <span>{regStatus}</span>
                    </div>
                    <h3 className="home-event-card__title">{event.title}</h3>
                    <div className="home-event-card__meta">
                      <div className="home-event-card__meta-row">
                        <Calendar size={14} color="var(--primary)" aria-hidden="true" />
                        <span className="home-event-card__meta-text">
                          {formatDateRange(event.start_date, event.end_date)}
                        </span>
                      </div>
                      <div className="home-event-card__meta-row">
                        <MapPin size={14} color="var(--primary)" aria-hidden="true" />
                        <span className="home-event-card__meta-text">
                          {event.venue_name || event.location || 'Online / TBA'}
                        </span>
                      </div>
                    </div>

                    <div className="home-event-card__footer">
                      <div>
                        <span className="home-event-card__price-label">Starting At</span>
                        <span className="home-event-card__price">
                          {event.is_paid ? formatCurrency(event.price, event.currency) : 'Free'}
                        </span>
                      </div>
                      <span
                        className={`home-event-card__cta ${
                          isClickable ? '' : 'home-event-card__cta--muted'
                        }`.trim()}
                      >
                        {isClickable ? 'Get Tickets' : regStatus}
                        {isClickable && <ArrowRight size={14} aria-hidden="true" />}
                      </span>
                    </div>
                  </div>
                </>
              );

              return isClickable ? (
                <Link
                  to={`/register/${event.id}`}
                  key={event.id}
                  className="home-event-card home-event-card--interactive"
                >
                  {cardContent}
                </Link>
              ) : (
                <article
                  key={event.id}
                  className="home-event-card home-event-card--disabled"
                  aria-disabled="true"
                >
                  {cardContent}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Featured Creatives Strip (Live Marketplace Data) */}
      {creatives.length > 0 && (
        <section className="home-section">
          <div className="home-section__header">
            <div>
              <h2 className="home-section__title">
                Featured <span className="home-hero__title-accent">Event Creatives</span>
              </h2>
              <p className="home-section__subtitle">
                Top-rated photographers, videographers, and vendors ready for your next event.
              </p>
            </div>
            <Link to="/vendors" style={{ textDecoration: 'none' }}>
              <Button variant="secondary" size="sm" rightIcon={<ArrowRight size={15} />}>
                Browse All Creatives
              </Button>
            </Link>
          </div>

          <div className="home-creatives-grid">
            {creatives.map((v) => {
              const cover = v.portfolio_previews?.[0] || v.profile_image || '';
              const loc = [v.city, v.state_or_county].filter(Boolean).join(', ');
              const profilePath = v.custom_url ? `/p/${v.custom_url}` : `/vendor/profile/${v.id}`;
              return (
                <Link key={v.id} to={profilePath} className="home-creative-card">
                  <div className="home-creative-card__cover">
                    {cover ? (
                      <img src={cover} alt={v.business_name} loading="lazy" decoding="async" />
                    ) : (
                      <Camera size={28} color="var(--primary)" style={{ opacity: 0.55 }} />
                    )}
                    <span className="home-pillar-card__tag">{formatSubtype(v.subtype)}</span>
                  </div>
                  <div className="home-creative-card__body">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <strong style={{ fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        {v.business_name}
                        {v.is_verified && <CheckCircle2 size={14} color="#22c55e" />}
                      </strong>
                      {v.rating_count > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem', fontWeight: 700, color: '#fbbf24' }}>
                          <Star size={12} fill="#fbbf24" color="#fbbf24" />
                          {Number(v.average_rating).toFixed(1)}
                        </span>
                      )}
                    </div>
                    {loc && (
                      <span style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <MapPin size={12} color="var(--primary)" /> {loc}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. How AI Photo Delivery Works — 3-Step Bento */}
      <section className="home-section">
        <div className="home-ai-bento">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <Badge variant="primary" size="sm">
                <Sparkles size={12} aria-hidden="true" /> Powered by NeoEvent AI
              </Badge>
              <h2 className="home-section__title" style={{ marginTop: '0.5rem' }}>
                Never Hunt Through <span className="home-hero__title-accent">1,000 Event Photos</span> Again
              </h2>
              <p className="home-section__subtitle">
                Every candid moment you appear in is automatically matched and delivered straight to your personal vault.
              </p>
            </div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', color: 'var(--on-surface-variant)', fontWeight: 600 }}>
              <ShieldCheck size={16} color="#22c55e" aria-hidden="true" />
              Opt-in only · 1-click biometric deletion anytime
            </span>
          </div>

          <div className="home-ai-steps">
            <div className="home-ai-step">
              <span className="home-ai-step__icon" aria-hidden="true">
                <Fingerprint size={20} />
              </span>
              <h3 className="home-ai-step__title">1. Register &amp; Snap One Selfie</h3>
              <p className="home-ai-step__desc">
                Save a single reference selfie in your Biometric Vault. We reuse it automatically for every future event you attend.
              </p>
            </div>

            <div className="home-ai-step">
              <span className="home-ai-step__icon" aria-hidden="true">
                <Tv size={20} />
              </span>
              <h3 className="home-ai-step__title">2. Enjoy the Live Photo Wall</h3>
              <p className="home-ai-step__desc">
                Photographers upload directly from the venue. Shots stream live onto event screens while AI indexes faces in the background.
              </p>
            </div>

            <div className="home-ai-step">
              <span className="home-ai-step__icon" aria-hidden="true">
                <Share2 size={20} />
              </span>
              <h3 className="home-ai-step__title">3. Download &amp; Share Branded Stories</h3>
              <p className="home-ai-step__desc">
                Download full-resolution originals as a ZIP or export instant Instagram &amp; WhatsApp Story cards crediting the photographer.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Split Growth CTA Banner (Event Owners vs Creatives) */}
      <section className="home-section">
        <div className="home-cta-split">
          <div className="home-cta-card home-cta-card--accent">
            <Badge variant="primary" size="sm">For Event Organizers</Badge>
            <h2 className="home-cta-card__title">Host Unforgettable Public or Private Events</h2>
            <p className="home-cta-card__desc">
              Sell tickets, send private invite links, launch a Live Venue Photo Wall, and track AI match analytics in real time.
            </p>
            <ul className="home-cta-card__list">
              <li><CheckCircle2 size={15} color="var(--primary)" /> Public discovery or private share-link events</li>
              <li><CheckCircle2 size={15} color="var(--primary)" /> Live Photo Wall &amp; QR Kiosk for venue screens</li>
              <li><CheckCircle2 size={15} color="var(--primary)" /> Organizer Analytics, AI Match Pulse &amp; CSV reports</li>
            </ul>
            <div>
              <Link to="/signup/owner" style={{ textDecoration: 'none' }}>
                <Button variant="primary" rightIcon={<ArrowRight size={15} />}>
                  Start Hosting Free
                </Button>
              </Link>
            </div>
          </div>

          <div className="home-cta-card">
            <Badge variant="neutral" size="sm">For Photographers &amp; Vendors</Badge>
            <h2 className="home-cta-card__title">Showcase Your Work &amp; Get Booked Faster</h2>
            <p className="home-cta-card__desc">
              Join the Creatives Marketplace, upload thousands of event shots in seconds via direct S3 bulk upload, and earn verified ratings.
            </p>
            <ul className="home-cta-card__list">
              <li><CheckCircle2 size={15} color="#22c55e" /> Custom public portfolio link (/p/your-brand)</li>
              <li><CheckCircle2 size={15} color="#22c55e" /> Fast direct-to-S3 bulk uploads with auto AI sorting</li>
              <li><CheckCircle2 size={15} color="#22c55e" /> Automatic credit on every attendee Share Card</li>
            </ul>
            <div>
              <Link to="/signup/vendor" style={{ textDecoration: 'none' }}>
                <Button variant="secondary" leftIcon={<Briefcase size={15} />} rightIcon={<ArrowRight size={15} />}>
                  Join as a Creative
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Home;
