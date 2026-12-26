import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { authService } from '../api/auth';
import { vendorService } from '../api/vendor';
import { User, Mail, Lock, Phone, Camera, Loader2, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { getNames } from 'country-list';

const COUNTRIES = getNames();

const Signup = () => {
  const { type } = useParams(); // 'owner', 'vendor', or 'attendee'
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefilledEmail = searchParams.get('email') || '';
  const isClaimFlow = searchParams.get('claim') === '1';
  const rawNext = searchParams.get('next') || '';
  const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '';
  
  const [formData, setFormData] = useState({
    first_name: '', last_name: '', email: prefilledEmail, phone_number: '', 
    password: '', password_confirm: '', vendor_subtype: 'PHOTOGRAPHER',
    business_name: '', is_registered: false, registration_number: '',
    country_of_registration: '', address: '', city: '', state_or_county: '', country: ''
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [vendorTypes, setVendorTypes] = useState([]);
  const [customType, setCustomType] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const errorMessages = error
    ? Object.entries(error).flatMap(([field, messages]) => {
        const list = Array.isArray(messages) ? messages : [messages];
        const label = field === 'detail' || field === 'non_field_errors' ? null : field.replace(/_/g, ' ');
        return list.map((m) => (label ? `${label}: ${m}` : m));
      })
    : [];

  useEffect(() => {
    if (type === 'vendor') {
      const fetchTypes = async () => {
        try {
          const res = await vendorService.getVendorTypes();
          setVendorTypes(res.data.results || res.data || []);
        } catch (err) {
          console.error("Failed to fetch vendor types", err);
        }
      };
      fetchTypes();
    }
  }, [type]);

  const handleChange = (e) => {
    const { name, value, type: inputType, checked } = e.target;
    setFormData({ 
      ...formData, 
      [name]: inputType === 'checkbox' ? checked : value 
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (type === 'vendor') {
        const payload = { ...formData };
        if (payload.vendor_subtype === 'OTHER' && customType) {
          payload.vendor_subtype = customType;
        }
        await authService.registerVendor(payload);
      } else if (type === 'attendee') {
        const {
          vendor_subtype, business_name, is_registered, registration_number,
          country_of_registration, address, city, country, state_or_county,
          ...attendeeData
        } = formData;
        await authService.registerAttendee(attendeeData);
      } else {
        // Owner doesn't need phone, subtype or business details
        const { 
          vendor_subtype, phone_number, business_name, is_registered, 
          registration_number, country_of_registration, address, city, 
          ...ownerData 
        } = formData;
        await authService.registerOwner(ownerData);
      }
      navigate('/verify-email', { state: { email: formData.email, next: safeNext || undefined } });
    } catch (err) {
      setError(err.response?.data || { detail: "Something went wrong" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div className="glass" style={styles.formCard}>
        <button type="button" onClick={() => navigate('/signup')} style={styles.backBtn}><ArrowLeft size={18}/> Back</button>
        
        <h2 style={styles.title}>
          {isClaimFlow && type === 'attendee'
            ? 'Claim Your Guest Account'
            : `Create ${type === 'vendor' ? 'Vendor' : type === 'attendee' ? 'Attendee' : 'Owner'} Account`}
        </h2>

        {isClaimFlow && type === 'attendee' && (
          <div style={{ padding: '14px 16px', background: 'rgba(255, 177, 115, 0.1)', border: '1px solid rgba(255, 177, 115, 0.35)', borderRadius: '12px', fontSize: '0.88rem', color: 'var(--on-surface)', marginBottom: '20px', lineHeight: 1.5 }}>
            Set a password below to claim your event registration and unlock your private AI-matched photo gallery. We&apos;ll send a 6-digit verification code to your email.
          </div>
        )}

        {error && (
          <div style={styles.errorBox}>
            {errorMessages.map((msg, i) => <div key={i}>{msg}</div>)}
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div className="responsive-row" style={styles.inputRow}>
            <div style={styles.field}>
              <label style={styles.label}>First Name</label>
              <input name="first_name" onChange={handleChange} required style={styles.input} />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Last Name</label>
              <input name="last_name" onChange={handleChange} required style={styles.input} />
            </div>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Email</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} required style={styles.input} />
          </div>

          {type === 'attendee' && (
            <div style={styles.field}>
              <label style={styles.label}>Phone Number (Optional)</label>
              <input name="phone_number" placeholder="+234..." onChange={handleChange} style={styles.input} />
            </div>
          )}

          {type === 'owner' && (
            <>
              <div className="responsive-row" style={styles.inputRow}>
                <div style={styles.field}>
                  <label style={styles.label}>Country</label>
                  <select name="country" onChange={handleChange} required style={styles.input} value={formData.country}>
                    <option value="" disabled>Select a country</option>
                    {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>State/County</label>
                  <input name="state_or_county" onChange={handleChange} required style={styles.input} />
                </div>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Phone Number</label>
                <input name="phone_number" placeholder="+234..." onChange={handleChange} required style={styles.input} />
              </div>
            </>
          )}

          {type === 'vendor' && (
            <>
              <div className="responsive-row" style={styles.inputRow}>
                <div style={styles.field}>
                  <label style={styles.label}>Phone Number</label>
                  <input name="phone_number" placeholder="+234..." onChange={handleChange} required style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Service Type</label>
                  <select name="vendor_subtype" onChange={handleChange} style={styles.input} value={formData.vendor_subtype}>
                    {vendorTypes.map(vt => (
                      <option key={vt} value={vt}>{vt.replace('_', ' ')}</option>
                    ))}
                    <option value="OTHER">Others (Specify)</option>
                  </select>
                </div>
              </div>
              
              {formData.vendor_subtype === 'OTHER' && (
                <div className="responsive-row" style={styles.inputRow}>
                  <div style={styles.field}>
                    <label style={styles.label}>Specify Service Type</label>
                    <input name="customType" placeholder="e.g. DJ, Florist" value={customType} onChange={e => setCustomType(e.target.value)} required style={styles.input} />
                  </div>
                </div>
              )}

              <div className="responsive-row" style={styles.inputRow}>
                <div style={styles.field}>
                  <label style={styles.label}>Business Name</label>
                  <input name="business_name" onChange={handleChange} required style={styles.input} />
                </div>
                <div style={{ ...styles.field, flexDirection: 'row', alignItems: 'center', gap: '10px' }}>
                  <input type="checkbox" name="is_registered" id="is_registered" onChange={handleChange} style={{ width: 'auto' }} />
                  <label htmlFor="is_registered" style={{ ...styles.label, marginBottom: 0 }}>Is Business Registered?</label>
                </div>
              </div>

              {formData.is_registered && (
                <div className="responsive-row" style={styles.inputRow}>
                  <div style={styles.field}>
                    <label style={styles.label}>Registration Number</label>
                    <input name="registration_number" onChange={handleChange} required style={styles.input} />
                  </div>
                  <div style={styles.field}>
                    <label style={styles.label}>Country of Registration</label>
                    <select name="country_of_registration" onChange={handleChange} required style={styles.input} value={formData.country_of_registration}>
                      <option value="" disabled>Select a country</option>
                      {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              )}

              <div className="responsive-row" style={styles.inputRow}>
                <div style={styles.field}>
                  <label style={styles.label}>Address</label>
                  <input name="address" onChange={handleChange} required style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>City</label>
                  <input name="city" onChange={handleChange} required style={styles.input} />
                </div>
              </div>

              <div className="responsive-row" style={styles.inputRow}>
                <div style={styles.field}>
                  <label style={styles.label}>State/County</label>
                  <input name="state_or_county" onChange={handleChange} required style={styles.input} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Country</label>
                  <select name="country" onChange={handleChange} required style={styles.input} value={formData.country}>
                    <option value="" disabled>Select a country</option>
                    {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
            </>
          )}

          <div className="responsive-row" style={styles.inputRow}>
            <div style={styles.field}>
              <label style={styles.label}>Password</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input type={showPassword ? "text" : "password"} name="password" onChange={handleChange} required style={{...styles.input, width: '100%', paddingRight: '40px'}} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '12px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--on-surface-variant)', display: 'flex', alignItems: 'center' }}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Confirm Password</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input type={showConfirmPassword ? "text" : "password"} name="password_confirm" onChange={handleChange} required style={{...styles.input, width: '100%', paddingRight: '40px'}} />
                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} style={{ position: 'absolute', right: '12px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--on-surface-variant)', display: 'flex', alignItems: 'center' }}>
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>

          <button type="submit" disabled={loading} style={styles.submitBtn}>
            {loading ? <Loader2 className="spinner" /> : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
};

const styles = {
  container: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(1.2rem, 5vw, 2.5rem)', backgroundColor: 'var(--bg-color)', color: 'var(--on-surface)' },
  formCard: { width: '100%', maxWidth: '700px', padding: 'clamp(1.5rem, 5vw, 2.5rem)', borderRadius: '24px', position: 'relative' },
  backBtn: { position: 'absolute', top: '20px', left: '20px', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--on-surface-variant)' },
  title: { fontSize: 'clamp(1.4rem, 4vw, 1.8rem)', fontWeight: 800, marginBottom: '30px', marginTop: '2.5rem', textAlign: 'center', color: 'var(--on-surface)' },
  form: { display: 'flex', flexDirection: 'column', gap: '20px' },
  inputRow: { display: 'flex', gap: '15px' },
  field: { flex: 1, display: 'flex', flexDirection: 'column', gap: '5px' },
  label: { fontSize: '0.85rem', fontWeight: 700, color: 'var(--on-surface)' },
  input: { padding: '12px', borderRadius: '10px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--surface)', color: 'var(--on-surface)', outline: 'none' },
  submitBtn: { padding: '15px', borderRadius: '12px', background: 'var(--primary)', color: 'var(--on-primary)', fontWeight: 700, border: 'none', cursor: 'pointer', marginTop: '10px' },
  errorBox: { padding: '15px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: '10px', fontSize: '0.8rem', border: '1px solid rgba(239, 68, 68, 0.2)' }
};

export default Signup;
