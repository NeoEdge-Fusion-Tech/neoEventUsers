import React, { useState, useContext, useEffect, useCallback } from 'react';
import { User, Mail, Camera, Save, Loader2, ShieldCheck, Fingerprint, Lock, CheckCircle2, AlertCircle, Building2, Globe, FileText, Briefcase, MapPin, DollarSign, Clock as ClockIcon, Phone, RefreshCw, Trash2 } from 'lucide-react';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import { Badge, Button, ConfirmDialog, useToast } from '../components/ui';
import './ProfileSettings.css';

const BIOMETRIC_STATUS_META = {
  READY: { label: 'Active', variant: 'success' },
  PROCESSING: { label: 'Processing', variant: 'warning' },
  NO_FACE: { label: 'No Face Detected', variant: 'danger' },
  FAILED: { label: 'Processing Failed', variant: 'danger' },
  NOT_SET: { label: 'Not Set', variant: 'neutral' },
};

const ProfileSettings = () => {
  const { user: authUser, setUser: setAuthUser } = useContext(AuthContext);
  const toast = useToast();
  const [user, setUser] = useState(authUser);
  const [updating, setUpdating] = useState(false);
  const [savingBiometric, setSavingBiometric] = useState(false);
  const [deletingBiometric, setDeletingBiometric] = useState(false);
  const [refreshingBiometric, setRefreshingBiometric] = useState(false);
  const [deleteBiometricOpen, setDeleteBiometricOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  
  const getFullName = (u) => u ? (`${u.first_name || ''} ${u.last_name || ''}`.trim() || (u.username && !u.username.includes('@') ? u.username : '')) : '';

  const getProfileImage = (u) => {
    if (!u) return null;
    if (u.role === 'VENDOR') return u.vendor_profile?.profile_image;
    if (u.role === 'OWNER') return u.owner_profile?.organisation_logo;
    return u.profile_image;
  };

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    organisation_name: '',
    organisation_website: '',
    business_registration_number: '',
    bio: '',
    service_title: '',
    service_areas: '',
    base_rate: '',
    years_of_experience: ''
  });

  useEffect(() => {
    if (authUser) {
      setUser(authUser);
      setFormData({
        first_name: authUser.first_name || '',
        last_name: authUser.last_name || '',
        email: authUser.email || '',
        phone_number: authUser.phone_number || '',
        organisation_name: authUser.owner_profile?.organisation_name || '',
        organisation_website: authUser.owner_profile?.organisation_website || '',
        business_registration_number: authUser.owner_profile?.business_registration_number || '',
        bio: authUser.vendor_profile?.bio || '',
        service_title: authUser.vendor_profile?.service_title || '',
        service_areas: authUser.vendor_profile?.service_areas || '',
        base_rate: authUser.vendor_profile?.base_rate || '',
        years_of_experience: authUser.vendor_profile?.years_of_experience || ''
      });
    }
  }, [authUser]);

  const [profileImage, setProfileImage] = useState(null);
  const [referenceImage, setReferenceImage] = useState(null);

  const syncBiometricProfile = useCallback(async (silent = true) => {
    if (!silent) setRefreshingBiometric(true);
    try {
      const res = await api.get('profile/');
      const data = res.data || {};
      setUser((prev) => {
        const merged = {
          ...(prev || {}),
          reference_image: data.reference_image ?? null,
          biometric_status: data.biometric_status || 'NOT_SET',
          biometric_status_message: data.biometric_status_message || '',
        };
        localStorage.setItem('user', JSON.stringify(merged));
        setAuthUser(merged);
        return merged;
      });
    } catch (err) {
      if (!silent) {
        console.error('Failed to refresh biometric status', err);
        toast.error('Could not refresh biometric status.');
      }
    } finally {
      if (!silent) setRefreshingBiometric(false);
    }
  }, [setAuthUser, toast]);

  useEffect(() => {
    syncBiometricProfile(true);
  }, [syncBiometricProfile]);

  const handleSaveReferencePhoto = async () => {
    if (!referenceImage) return;
    setSavingBiometric(true);
    try {
      const data = new FormData();
      data.append('reference_image', referenceImage);
      const response = await api.patch('profile/', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const updated = response.data || {};
      const nextUser = {
        ...user,
        reference_image: updated.reference_image ?? user?.reference_image,
        biometric_status: updated.biometric_status || 'PROCESSING',
        biometric_status_message:
          updated.biometric_status_message || 'Analyzing your reference photo...',
      };
      localStorage.setItem('user', JSON.stringify(nextUser));
      setUser(nextUser);
      setAuthUser(nextUser);
      setReferenceImage(null);
      toast.success('Reference photo uploaded. AI face indexing is now processing.');
    } catch (err) {
      console.error('Failed to upload reference photo', err);
      toast.error(err.response?.data?.detail || 'Failed to upload reference photo.');
    } finally {
      setSavingBiometric(false);
    }
  };

  const handleDeleteBiometricData = async () => {
    setDeletingBiometric(true);
    try {
      await api.delete('profile/biometrics/');
      const nextUser = {
        ...user,
        reference_image: null,
        biometric_status: 'NOT_SET',
        biometric_status_message: '',
      };
      localStorage.setItem('user', JSON.stringify(nextUser));
      setUser(nextUser);
      setAuthUser(nextUser);
      setReferenceImage(null);
      setDeleteBiometricOpen(false);
      toast.success('Your biometric profile and AI-matched photo links have been deleted.');
    } catch (err) {
      console.error('Failed to delete biometric data', err);
      toast.error(err.response?.data?.detail || 'Failed to delete biometric data.');
    } finally {
      setDeletingBiometric(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setUpdating(true);
    setMessage('');
    setIsError(false);
    
    const data = new FormData();
    data.append('first_name', formData.first_name);
    data.append('last_name', formData.last_name);
    data.append('phone_number', formData.phone_number);

    // Append role-specific fields
    if (user?.role === 'OWNER') {
      if (formData.organisation_name) data.append('organisation_name', formData.organisation_name);
      if (formData.organisation_website) data.append('organisation_website', formData.organisation_website);
      if (formData.business_registration_number) data.append('business_registration_number', formData.business_registration_number);
      if (profileImage) data.append('organisation_logo', profileImage);
    } else if (user?.role === 'VENDOR') {
      if (formData.bio) data.append('bio', formData.bio);
      if (formData.service_title) data.append('service_title', formData.service_title);
      if (formData.service_areas) data.append('service_areas', formData.service_areas);
      if (formData.base_rate) data.append('base_rate', formData.base_rate);
      if (formData.years_of_experience) data.append('years_of_experience', formData.years_of_experience);
      if (profileImage) data.append('profile_image', profileImage);
    } else {
      if (profileImage) data.append('profile_image', profileImage);
    }

    if (referenceImage) data.append('reference_image', referenceImage);

    let endpoint = 'profile/';
    if (user?.role === 'VENDOR') endpoint = 'vendor/profile/';
    if (user?.role === 'OWNER') endpoint = 'me/';

    try {
      const response = await api.patch(endpoint, data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const updatedProfile = response.data;
      let updatedUser = { ...user };
      
      if (user?.role === 'VENDOR') {
        updatedUser.vendor_profile = { ...updatedUser.vendor_profile, ...updatedProfile };
        if (updatedProfile.first_name) updatedUser.first_name = updatedProfile.first_name;
        if (updatedProfile.last_name) updatedUser.last_name = updatedProfile.last_name;
        if (updatedProfile.phone_number !== undefined) updatedUser.phone_number = updatedProfile.phone_number;
      } else if (user?.role === 'OWNER') {
        updatedUser.owner_profile = { ...updatedUser.owner_profile, ...updatedProfile };
        if (updatedProfile.first_name) updatedUser.first_name = updatedProfile.first_name;
        if (updatedProfile.last_name) updatedUser.last_name = updatedProfile.last_name;
        if (updatedProfile.phone_number !== undefined) updatedUser.phone_number = updatedProfile.phone_number;
      } else {
        updatedUser = { ...updatedUser, ...updatedProfile };
      }
      
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      setAuthUser(updatedUser);
      
      setMessage('Identity Synchronized Successfully');
      setTimeout(() => setMessage(''), 4000);
    } catch (err) {
      console.error('Update failed', err);
      setIsError(true);
      setMessage(err.response?.data?.detail || 'Synchronization Failed. Please verify data.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="settings-wrapper">
      <header className="settings-header">
        <span style={{ color: 'var(--primary)', fontWeight: 800, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '4px' }}>System Configuration</span>
        <h1 className="settings-header-title">Account <span style={{ color: 'var(--primary)' }}>Identity</span></h1>
        <p style={{ color: 'var(--on-surface-variant)', fontSize: '1.2rem', fontWeight: 500, marginTop: '0.5rem' }}>Manage your global credentials and system signature.</p>
      </header>

      <div className="settings-grid">
        <section>
            <div className="glass" style={{ padding: '3rem', borderRadius: '40px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '3rem' }}>
                 <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'var(--accent-glow)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'var(--primary)', border: '1px solid var(--glass-border)' }}>
                    <User size={28} strokeWidth={2.5} />
                 </div>
                 <h2 style={{ fontSize: '2rem', fontWeight: 900, letterSpacing: '-0.5px' }}>Profile Details</h2>
              </div>

              <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
                <div className="settings-form-grid">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                      First Name
                    </label>
                    <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px' }}>
                      <User size={20} color="var(--primary)" />
                      <input 
                        type="text" 
                        value={formData.first_name}
                        onChange={(e) => setFormData({...formData, first_name: e.target.value})}
                        style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                      Last Name
                    </label>
                    <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px' }}>
                      <User size={20} color="var(--primary)" />
                      <input 
                        type="text" 
                        value={formData.last_name}
                        onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                        style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }}
                      />
                    </div>
                  </div>
                </div>

                <div className="settings-form-grid">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>Email Address</label>
                    <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px', opacity: 0.6 }}>
                      <Mail size={20} color="var(--on-surface-variant)" />
                      <input 
                        type="email" 
                        value={formData.email}
                        disabled
                        style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', cursor: 'not-allowed', width: '100%' }}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>Phone Number</label>
                    <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px' }}>
                      <Phone size={20} color="var(--primary)" />
                      <input 
                        type="text" 
                        value={formData.phone_number}
                        onChange={(e) => setFormData({...formData, phone_number: e.target.value})}
                        placeholder="+1..."
                        style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }}
                      />
                    </div>
                  </div>
                </div>

                {user?.role === 'OWNER' && (
                  <>
                    <div className="settings-form-grid">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>Organization Name</label>
                        <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px' }}>
                          <Building2 size={20} color="var(--primary)" />
                          <input 
                            type="text" 
                            value={formData.organisation_name}
                            onChange={(e) => setFormData({...formData, organisation_name: e.target.value})}
                            style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }}
                          />
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>Organization Website</label>
                        <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px' }}>
                          <Globe size={20} color="var(--primary)" />
                          <input 
                            type="url" 
                            value={formData.organisation_website}
                            onChange={(e) => setFormData({...formData, organisation_website: e.target.value})}
                            placeholder="https://"
                            style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }}
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                      <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>Business Registration Number</label>
                      <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px' }}>
                        <FileText size={20} color="var(--primary)" />
                        <input 
                          type="text" 
                          value={formData.business_registration_number}
                          onChange={(e) => setFormData({...formData, business_registration_number: e.target.value})}
                          style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }}
                        />
                      </div>
                    </div>
                  </>
                )}

                {user?.role === 'VENDOR' && (
                  <>
                    <div className="settings-form-grid">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>Service Title</label>
                        <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px' }}>
                          <Briefcase size={20} color="var(--primary)" />
                          <input 
                            type="text" 
                            value={formData.service_title}
                            onChange={(e) => setFormData({...formData, service_title: e.target.value})}
                            style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }}
                          />
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>Service Areas</label>
                        <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px' }}>
                          <MapPin size={20} color="var(--primary)" />
                          <input 
                            type="text" 
                            value={formData.service_areas}
                            onChange={(e) => setFormData({...formData, service_areas: e.target.value})}
                            placeholder="e.g. Lagos, Abuja"
                            style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="settings-form-grid">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>Base Rate (₦)</label>
                        <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px' }}>
                          <DollarSign size={20} color="var(--primary)" />
                          <input 
                            type="number" 
                            value={formData.base_rate}
                            onChange={(e) => setFormData({...formData, base_rate: e.target.value})}
                            style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }}
                          />
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>Years of Experience</label>
                        <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px' }}>
                          <ClockIcon size={20} color="var(--primary)" />
                          <input 
                            type="number" 
                            value={formData.years_of_experience}
                            onChange={(e) => setFormData({...formData, years_of_experience: e.target.value})}
                            style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }}
                          />
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                      <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>Bio</label>
                      <div className="glass" style={{ display: 'flex', alignItems: 'flex-start', padding: '1.5rem', borderRadius: '16px' }}>
                        <input 
                          type="text" 
                          value={formData.bio}
                          onChange={(e) => setFormData({...formData, bio: e.target.value})}
                          placeholder="Tell us about your services..."
                          style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }}
                        />
                      </div>
                    </div>
                  </>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                    {user?.role === 'OWNER' ? 'Organization Logo' : 'Profile Image'}
                  </label>
                  <div className="profile-img-container">
                    <div className="profile-img-box">
                      {getProfileImage(user) ? <img src={getProfileImage(user)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}><User size={48} color="var(--primary)" /></div>}
                    </div>
                    <label className="btn-primary" style={{ padding: '1.2rem 2.5rem', borderRadius: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '1rem', fontWeight: 900, fontSize: '0.95rem' }}>
                      <Camera size={22} /> {profileImage ? 'IMAGE STAGED' : (user?.role === 'OWNER' ? 'UPLOAD LOGO' : 'CHANGE AVATAR')}
                      <input type="file" hidden onChange={(e) => setProfileImage(e.target.files[0])} />
                    </label>
                  </div>
                </div>

                {message && (
                  <div className="glass" style={{ padding: '1.5rem', borderRadius: '20px', background: isError ? 'rgba(239, 68, 68, 0.1)' : 'rgba(34, 197, 94, 0.1)', color: isError ? '#ef4444' : '#22c55e', display: 'flex', alignItems: 'center', gap: '1.2rem', fontWeight: 800, fontSize: '1rem', border: `1px solid ${isError ? '#ef4444' : '#22c55e'}` }}>
                    {isError ? <AlertCircle size={22} /> : <CheckCircle2 size={22} />}
                    {message}
                  </div>
                )}

                <button type="submit" disabled={updating} className="btn-primary" style={{ marginTop: '2.5rem', padding: '1.5rem', borderRadius: '22px', fontSize: '1.15rem', fontWeight: 900, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1.2rem' }}>
                  {updating ? <Loader2 className="animate-spin" size={26} /> : <Save size={26} />}
                  {updating ? 'SYNCHRONIZING...' : 'UPDATE IDENTITY'}
                </button>
              </form>
            </div>

            <div className="glass" style={{ padding: '3rem', borderRadius: '40px', marginTop: '3rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '3rem' }}>
                 <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'var(--accent-glow)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'var(--primary)', border: '1px solid var(--glass-border)' }}>
                    <Lock size={28} strokeWidth={2.5} />
                 </div>
                 <h2 style={{ fontSize: '2rem', fontWeight: 900, letterSpacing: '-0.5px' }}>Security</h2>
              </div>
              
              <form onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                const oldPassword = formData.get('old_password');
                const newPassword = formData.get('new_password');
                const newPasswordConfirm = formData.get('new_password_confirm');
                
                if (newPassword !== newPasswordConfirm) {
                   setMessage('New passwords do not match');
                   setIsError(true);
                   return;
                }
                
                setUpdating(true);
                try {
                  await api.post('auth/password/change/', {
                    current_password: oldPassword,
                    old_password: oldPassword,
                    new_password: newPassword,
                    new_password_confirm: newPasswordConfirm
                  });
                  setMessage('Password changed successfully');
                  setIsError(false);
                  e.target.reset();
                } catch (err) {
                  setMessage(err.response?.data?.detail || 'Failed to change password');
                  setIsError(true);
                } finally {
                  setUpdating(false);
                }
              }} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>Current Password</label>
                  <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px' }}>
                    <Lock size={20} color="var(--on-surface-variant)" />
                    <input name="old_password" type="password" required style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }} />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>New Password</label>
                  <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px' }}>
                    <Lock size={20} color="var(--primary)" />
                    <input name="new_password" type="password" required style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }} />
                  </div>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '1px' }}>Confirm New Password</label>
                  <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: '0 1.5rem', borderRadius: '16px' }}>
                    <Lock size={20} color="var(--primary)" />
                    <input name="new_password_confirm" type="password" required style={{ background: 'transparent', border: 'none', color: 'var(--on-surface)', padding: '1.2rem', flex: 1, fontSize: '1.1rem', fontWeight: 600, outline: 'none', width: '100%' }} />
                  </div>
                </div>

                <button type="submit" disabled={updating} className="btn-primary" style={{ marginTop: '1rem', padding: '1.5rem', borderRadius: '22px', fontSize: '1.15rem', fontWeight: 900, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1.2rem', background: 'transparent', border: '2px solid var(--primary)', color: 'var(--primary)' }}>
                  {updating ? <Loader2 className="animate-spin" size={26} /> : <Lock size={26} />}
                  {updating ? 'UPDATING...' : 'CHANGE PASSWORD'}
                </button>
              </form>
            </div>
          </section>

          <aside style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
            <div className="glass" style={{ padding: '2.5rem', borderRadius: '32px', border: '1px solid var(--primary)', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: '-60px', right: '-60px', width: '180px', height: '180px', background: 'var(--primary)', opacity: 0.1, borderRadius: '50%', filter: 'blur(50px)' }}></div>
              
              <div style={{ position: 'relative', zIndex: 1 }}>
                 <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'var(--accent-glow)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'var(--primary)', border: '1px solid var(--glass-border)' }}>
                         <Fingerprint size={24} strokeWidth={2.5} />
                      </div>
                      <h3 style={{ fontSize: '1.45rem', fontWeight: 800, letterSpacing: '-0.3px', margin: 0 }}>Biometric Vault</h3>
                    </div>
                    {(() => {
                      const statusKey = user?.biometric_status || (user?.reference_image ? 'PROCESSING' : 'NOT_SET');
                      const meta = BIOMETRIC_STATUS_META[statusKey] || BIOMETRIC_STATUS_META.NOT_SET;
                      return (
                        <Badge variant={meta.variant} size="sm">
                          {meta.label}
                        </Badge>
                      );
                    })()}
                 </div>
                 
                 <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.95rem', lineHeight: '1.65', marginBottom: '1.25rem', fontWeight: 500 }}>
                    Upload a clear, front-facing selfie to automatically find and collect photos of you across events where you enable AI Photo Matching.
                 </p>

                 {user?.biometric_status_message && (
                   <div
                     style={{
                       padding: '0.75rem 1rem',
                       borderRadius: '12px',
                       marginBottom: '1.25rem',
                       fontSize: '0.85rem',
                       lineHeight: 1.5,
                       background:
                         user.biometric_status === 'NO_FACE' || user.biometric_status === 'FAILED'
                           ? 'rgba(239, 68, 68, 0.12)'
                           : user.biometric_status === 'READY'
                           ? 'rgba(34, 197, 94, 0.1)'
                           : 'rgba(255, 177, 115, 0.1)',
                       border: `1px solid ${
                         user.biometric_status === 'NO_FACE' || user.biometric_status === 'FAILED'
                           ? 'rgba(239, 68, 68, 0.35)'
                           : user.biometric_status === 'READY'
                           ? 'rgba(34, 197, 94, 0.35)'
                           : 'rgba(255, 177, 115, 0.35)'
                       }`,
                       color: 'var(--on-surface)',
                       display: 'flex',
                       alignItems: 'center',
                       justifyContent: 'space-between',
                       gap: '0.75rem',
                     }}
                   >
                     <span>{user.biometric_status_message}</span>
                     {user.biometric_status === 'PROCESSING' && (
                       <Button
                         type="button"
                         variant="ghost"
                         size="sm"
                         loading={refreshingBiometric}
                         leftIcon={<RefreshCw size={13} />}
                         onClick={() => syncBiometricProfile(false)}
                       >
                         Refresh
                       </Button>
                     )}
                   </div>
                 )}

                 <div style={{ marginBottom: '1.5rem' }}>
                    <div onClick={() => document.getElementById('ref-img').click()} style={{ width: '100%', height: '260px', borderRadius: '24px', background: 'var(--bg-color)', border: '2px dashed var(--primary)', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '1rem', position: 'relative', cursor: 'pointer' }}>
                      {referenceImage ? (
                        <>
                          <CheckCircle2 size={48} color="#22c55e" />
                          <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#22c55e' }}>NEW PHOTO READY TO SAVE</span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)' }}>{referenceImage.name}</span>
                        </>
                      ) : user?.reference_image ? (
                        <img src={user.reference_image} alt="Biometric reference" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <>
                          <ShieldCheck size={48} style={{ opacity: 0.25, color: 'var(--on-surface)' }} />
                          <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--on-surface-variant)', opacity: 0.75 }}>NO REFERENCE PHOTO</span>
                        </>
                      )}
                      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.45), transparent)', opacity: 0.35, pointerEvents: 'none' }}></div>
                      <input type="file" accept="image/*" hidden id="ref-img" onChange={(e) => setReferenceImage(e.target.files?.[0] || null)} />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                      <label htmlFor="ref-img" style={{ display: 'block', margin: 0 }}>
                        <div className="glass" style={{ padding: '0.9rem 1rem', borderRadius: '14px', textAlign: 'center', fontWeight: 700, cursor: 'pointer', background: 'var(--accent-glow)', color: 'var(--on-surface)', border: '1px solid var(--primary)', fontSize: '0.9rem' }}>
                          {referenceImage ? 'Choose Different Photo' : (user?.reference_image ? 'Replace Reference Photo' : 'Select Reference Photo')}
                        </div>
                      </label>

                      {referenceImage && (
                        <Button
                          type="button"
                          variant="primary"
                          loading={savingBiometric}
                          leftIcon={<Save size={16} />}
                          onClick={handleSaveReferencePhoto}
                          style={{ width: '100%' }}
                        >
                          {savingBiometric ? 'Uploading & Indexing...' : 'Save Reference Photo'}
                        </Button>
                      )}

                      {(user?.reference_image || (user?.biometric_status && user.biometric_status !== 'NOT_SET')) && (
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          leftIcon={<Trash2 size={14} />}
                          onClick={() => setDeleteBiometricOpen(true)}
                          style={{ width: '100%', marginTop: '0.25rem' }}
                        >
                          Delete Biometric Data
                        </Button>
                      )}
                    </div>
                 </div>
              </div>
            </div>
          </aside>
      </div>

      <ConfirmDialog
        open={deleteBiometricOpen}
        onClose={() => setDeleteBiometricOpen(false)}
        onConfirm={handleDeleteBiometricData}
        title="Delete Biometric Data"
        description="This permanently deletes your reference selfie, removes your facial recognition embedding, disables AI Photo Matching across your registrations, and clears AI-matched photo links. You can always opt back in later."
        confirmLabel="Delete Biometric Data"
        variant="danger"
        loading={deletingBiometric}
      />
    </div>
  );
};

export default ProfileSettings;
