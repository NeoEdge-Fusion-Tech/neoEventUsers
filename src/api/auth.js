// src/api/auth.js 
import API from './axios';

export const authService = {
  // Login handled directly in Context, but can be moved here for consistency
  login: (credentials) => API.post('account/login/', credentials),

  // Registration for different roles
  registerVendor: (data) => API.post('account/vendor/register/', data),
  registerOwner: (data) => API.post('account/owner/register/', data),
  registerAttendee: (data) => API.post('account/attendee/register/', data),

  // Token & Session
  refresh: () => API.post('account/refresh/'),
  logout: () => API.post('account/logout/'),
  switchProfile: (data) => API.post('account/switch-profile/', data),

  // Verification & Password management
  verifyEmail: (data) => API.post('auth/verify-email/', data),
  resendOtp: (data) => API.post('auth/resend-otp/', data),
  requestPasswordReset: (data) => API.post('auth/password-reset/', data),
  confirmPasswordReset: (data) => API.post('auth/password-reset/confirm/', data),
  changePassword: (data) => API.post('auth/password/change/', data),

  // Profile management (Me-style endpoints)
  getAttendeeProfile: () => API.get('profile/'),
  updateAttendeeProfile: (data) => API.patch('profile/', data),
  getOwnerProfile: () => API.get('me/'),
  getVendorProfile: () => API.get('vendor/profile/'),
  updateOwnerProfile: (data) => API.patch('me/', data),
  updateVendorProfile: (data) => API.patch('vendor/profile/', data),
};

