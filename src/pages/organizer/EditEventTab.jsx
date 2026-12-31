import React, { useState, useEffect } from 'react';
import { Edit, Plus, Trash2, Save, Globe, Lock } from 'lucide-react';
import api from '../../api/axios';
import { uploadEventBannerAssets } from '../../utils/eventAssetUpload';
import { Card, Button, Input, Textarea, Select, useToast } from '../../components/ui';

export const EditEventTab = ({ eventId, event, onRefreshEvent }) => {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!event) return;
    setForm({
      title: event.title || '',
      description: event.description || '',
      venue_name: event.venue_name || '',
      venue_address: event.venue_address || '',
      country: event.country || '',
      state_or_county: event.state_or_county || '',
      start_date: event.start_date ? event.start_date.slice(0, 16) : '',
      end_date: event.end_date ? event.end_date.slice(0, 16) : '',
      registration_start: event.registration_start ? event.registration_start.slice(0, 16) : '',
      registration_deadline: event.registration_deadline ? event.registration_deadline.slice(0, 16) : '',
      max_participants: event.max_participants || 100,
      currency: event.currency || 'USD',
      is_public: event.is_public !== false,
    });
    setTickets((event.ticket_types || []).map((t) => ({ ...t, _dirty: false })));
    setQuestions((event.custom_questions || []).map((q) => ({ ...q, _dirty: false })));
  }, [event]);

  if (!form) return null;

  const addTicket = () =>
    setTickets([...tickets, { name: '', price: '0', quantity: 50, description: '', _dirty: true }]);
  const removeTicket = (idx) => setTickets(tickets.filter((_, i) => i !== idx));
  const updateTicket = (idx, field, value) => {
    const next = [...tickets];
    next[idx] = { ...next[idx], [field]: value, _dirty: true };
    setTickets(next);
  };

  const addQuestion = () =>
    setQuestions([
      ...questions,
      {
        question_text: '',
        question_type: 'TEXT',
        is_required: false,
        options: [],
        order: questions.length,
        _dirty: true,
      },
    ]);
  const removeQuestion = (idx) => setQuestions(questions.filter((_, i) => i !== idx));
  const updateQuestion = (idx, field, value) => {
    const next = [...questions];
    next[idx] = { ...next[idx], [field]: value, _dirty: true };
    setQuestions(next);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const bannerUrls = await uploadEventBannerAssets({
        banner_image: form.banner_image_file,
        banner_portrait: form.banner_portrait_file,
        banner_video: form.banner_video_file,
      });

      const payload = {};
      Object.entries(form).forEach(([k, v]) => {
        if (!['banner_image_file', 'banner_portrait_file', 'banner_video_file'].includes(k)) {
          payload[k] = v;
        }
      });
      Object.assign(payload, bannerUrls);
      payload.currency = form.currency;
      payload.ticket_types = JSON.stringify(tickets);
      payload.custom_questions = JSON.stringify(questions);

      await api.patch(`/events/${eventId}/update/`, payload);
      toast.success('Event updated successfully.');
      onRefreshEvent?.();
    } catch (err) {
      const d = err.response?.data;
      toast.error(d?.detail || (typeof d === 'string' ? d : 'Failed to update event.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card variant="elevated" padding="md">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.5rem' }}>
        <Edit size={18} color="var(--primary)" aria-hidden="true" />
        <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 600 }}>Edit Event</h2>
      </div>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <Card variant="flat" padding="sm">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>Event Visibility</div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-variant)', marginTop: '0.15rem' }}>
                {form.is_public
                  ? 'Public — visible globally in NeoEvent discovery and search.'
                  : 'Private — hidden from listings; accessible only via your direct invite link.'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <Button
                type="button"
                size="sm"
                variant={form.is_public ? 'primary' : 'secondary'}
                leftIcon={<Globe size={14} />}
                onClick={() => setForm({ ...form, is_public: true })}
              >
                Public
              </Button>
              <Button
                type="button"
                size="sm"
                variant={!form.is_public ? 'primary' : 'secondary'}
                leftIcon={<Lock size={14} />}
                onClick={() => setForm({ ...form, is_public: false })}
              >
                Private
              </Button>
            </div>
          </div>
        </Card>

        <div className="responsive-2col" style={{ gap: '1rem' }}>
          {[
            ['title', 'Title', 'text'],
            ['venue_name', 'Venue Name', 'text'],
            ['venue_address', 'Venue Address', 'text'],
            ['country', 'Country', 'text'],
            ['state_or_county', 'State / County', 'text'],
            ['max_participants', 'Max Participants', 'number'],
            ['currency', 'Currency', 'text'],
          ].map(([field, label, type]) => (
            <Input
              key={field}
              label={label}
              type={type}
              value={form[field] || ''}
              onChange={(e) => setForm({ ...form, [field]: e.target.value })}
            />
          ))}
          {[
            ['start_date', 'Start Date'],
            ['end_date', 'End Date'],
            ['registration_start', 'Registration Start'],
            ['registration_deadline', 'Registration Deadline'],
          ].map(([field, label]) => (
            <Input
              key={field}
              label={label}
              type="datetime-local"
              value={form[field] || ''}
              onChange={(e) => setForm({ ...form, [field]: e.target.value })}
            />
          ))}
        </div>

        <Textarea
          label="Description"
          rows={4}
          value={form.description || ''}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />

        <div>
          <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, marginBottom: '0.75rem' }}>
            Event Graphics (leave empty to keep existing)
          </h3>
          <div className="responsive-3col" style={{ gap: '1rem' }}>
            <Input
              label="Landscape Banner (16:9)"
              type="file"
              accept="image/*"
              onChange={(e) => setForm({ ...form, banner_image_file: e.target.files[0] })}
            />
            <Input
              label="Portrait Flyer"
              type="file"
              accept="image/*"
              onChange={(e) => setForm({ ...form, banner_portrait_file: e.target.files[0] })}
            />
            <Input
              label="Promo Video"
              type="file"
              accept="video/*"
              onChange={(e) => setForm({ ...form, banner_video_file: e.target.files[0] })}
            />
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600 }}>Ticket Categories</h3>
            <Button type="button" variant="secondary" size="sm" leftIcon={<Plus size={14} />} onClick={addTicket}>
              Add Ticket
            </Button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {tickets.map((t, idx) => (
              <Card
                key={idx}
                variant="flat"
                padding="sm"
                className="responsive-builder-row"
                style={{ gap: '0.65rem', alignItems: 'center' }}
              >
                <Input
                  placeholder="Name"
                  value={t.name}
                  onChange={(e) => updateTicket(idx, 'name', e.target.value)}
                />
                <Input
                  placeholder="Description"
                  value={t.description}
                  onChange={(e) => updateTicket(idx, 'description', e.target.value)}
                />
                <Input
                  type="number"
                  placeholder="Price"
                  value={t.price}
                  onChange={(e) => updateTicket(idx, 'price', e.target.value)}
                />
                <Input
                  type="number"
                  placeholder="Qty"
                  value={t.quantity}
                  onChange={(e) => updateTicket(idx, 'quantity', e.target.value)}
                />
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => removeTicket(idx)}
                  aria-label="Remove ticket category"
                >
                  <Trash2 size={14} />
                </Button>
              </Card>
            ))}
            {tickets.length === 0 && (
              <p style={{ color: 'var(--on-surface-muted)', fontSize: 'var(--text-sm)' }}>
                No ticket categories yet. Add one above.
              </p>
            )}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600 }}>Custom Registration Questions</h3>
            <Button type="button" variant="secondary" size="sm" leftIcon={<Plus size={14} />} onClick={addQuestion}>
              Add Question
            </Button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {questions.map((q, idx) => (
              <Card key={idx} variant="flat" padding="sm" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div className="responsive-builder-row" style={{ gap: '0.65rem', alignItems: 'center' }}>
                  <Input
                    placeholder="Question text"
                    value={q.question_text}
                    onChange={(e) => updateQuestion(idx, 'question_text', e.target.value)}
                  />
                  <Select
                    value={q.question_type}
                    onChange={(e) => updateQuestion(idx, 'question_type', e.target.value)}
                  >
                    <option value="TEXT">Text</option>
                    <option value="DROPDOWN">Dropdown</option>
                    <option value="CHECKBOX">Checkbox</option>
                  </Select>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontSize: 'var(--text-sm)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(q.is_required)}
                      onChange={(e) => updateQuestion(idx, 'is_required', e.target.checked)}
                    />
                    Required
                  </label>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => removeQuestion(idx)}
                    aria-label="Remove question"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
                {(q.question_type === 'DROPDOWN' || q.question_type === 'CHECKBOX') && (
                  <Input
                    placeholder="Comma-separated options (e.g. Option A, Option B)"
                    value={(q.options || []).join(', ')}
                    onChange={(e) =>
                      updateQuestion(
                        idx,
                        'options',
                        e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                      )
                    }
                  />
                )}
              </Card>
            ))}
            {questions.length === 0 && (
              <p style={{ color: 'var(--on-surface-muted)', fontSize: 'var(--text-sm)' }}>
                No custom questions added.
              </p>
            )}
          </div>
        </div>

        <div>
          <Button type="submit" variant="primary" size="lg" loading={saving} leftIcon={<Save size={16} />}>
            Save Changes
          </Button>
        </div>
      </form>
    </Card>
  );
};

export default EditEventTab;
