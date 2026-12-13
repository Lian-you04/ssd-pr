import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { fetchMyOrders } from '../services/shopService';
import {
  getPasswordChecks,
  validatePasswordStrength,
  formatCurrency,
  extractErrorMessage,
} from '../utils/security';

function ProfilePage() {
  const { user, updateProfile, updatePassword, requestAccountDeletion, logout } = useAuth();
  const { itemCount, totalPrice } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [defaultAddress, setDefaultAddress] = useState(user?.defaultAddress || '');
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const [orderCount, setOrderCount] = useState(0);

  useEffect(() => {
    setName(user?.name || '');
    setDefaultAddress(user?.defaultAddress || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    fetchMyOrders()
      .then((res) => {
        if (active) {
          setOrderCount((res.orders || []).length);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!user) {
    return null;
  }

  const passwordChecks = getPasswordChecks(newPassword);

  const handleProfileSave = async (event) => {
    event.preventDefault();
    setProfileError('');

    const cleanName = name.trim();
    const cleanAddress = defaultAddress.trim();

    if (cleanName.length < 2 || cleanName.length > 100) {
      setProfileError('Full name must be between 2 and 100 characters.');
      return;
    }

    if (cleanAddress && (cleanAddress.length < 10 || cleanAddress.length > 500)) {
      setProfileError('Saved delivery address must be between 10 and 500 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfile({ name: cleanName, defaultAddress: cleanAddress });
      showToast('Profile settings saved.');
    } catch (err) {
      setProfileError(extractErrorMessage(err, 'Could not update profile settings.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    setPasswordError('');

    if (!currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }

    const strengthIssue = validatePasswordStrength(newPassword);
    if (strengthIssue) {
      setPasswordError(strengthIssue);
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordError('New password must be different from your current password.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await updatePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Password updated successfully.');
    } catch (err) {
      setPasswordError(extractErrorMessage(err, 'Could not update password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteAccount = async (event) => {
    event.preventDefault();
    setDeleteError('');

    if (deleteConfirmationText.trim() !== 'DELETE') {
      setDeleteError('Please type DELETE in uppercase to confirm account removal.');
      return;
    }

    setDeletingAccount(true);
    try {
      await requestAccountDeletion();
      showToast('Your account has been closed.');
      navigate('/');
    } catch (err) {
      setDeleteError(extractErrorMessage(err, 'Could not process account deletion request.'));
      setDeletingAccount(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    showToast('Signed out.');
    navigate('/login');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Account Settings</h1>
          <p className="page-subtitle">Manage your personal details, security, and delivery preferences.</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleSignOut}>
          Sign Out
        </button>
      </div>

      <div className="stats-grid" style={{ marginBottom: '22px' }}>
        <div className="stat-card">
          <div className="stat-label">Orders Placed</div>
          <div className="stat-value">{orderCount}</div>
          <div style={{ marginTop: '8px' }}>
            <Link to="/orders">View Order History &rarr;</Link>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Shopping Cart</div>
          <div className="stat-value">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </div>
          <div style={{ marginTop: '8px' }}>
            <Link to="/cart">Subtotal {formatCurrency(totalPrice)} &rarr;</Link>
          </div>
        </div>
      </div>

      <div className="detail-layout" style={{ marginBottom: '22px' }}>
        <div>
          <h3 style={{ marginTop: 0 }}>Personal &amp; Delivery Details</h3>
          {profileError && <div className="alert alert-error">{profileError}</div>}

          <form onSubmit={handleProfileSave} noValidate>
            <div className="form-group">
              <label htmlFor="profile-name">Full Name</label>
              <input
                id="profile-name"
                type="text"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="profile-email">Email Address</label>
              <input
                id="profile-email"
                type="email"
                className="input"
                value={user.email}
                disabled
              />
              <div className="hint-text">Your registered email is used for order receipts and sign-in.</div>
            </div>

            <div className="form-group">
              <label htmlFor="profile-address">Default Delivery Address</label>
              <textarea
                id="profile-address"
                className="textarea"
                placeholder="Save your preferred street, building, city, and postal code for faster checkout"
                value={defaultAddress}
                onChange={(e) => setDefaultAddress(e.target.value)}
                maxLength={500}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        <div>
          <h3 style={{ marginTop: 0 }}>Change Password</h3>
          {passwordError && <div className="alert alert-error">{passwordError}</div>}

          <form onSubmit={handlePasswordChange} noValidate>
            <div className="form-group">
              <label htmlFor="current-password">Current Password</label>
              <div className="password-field">
                <input
                  id="current-password"
                  type={showPasswords ? 'text' : 'password'}
                  className="input"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                >
                  {showPasswords ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="new-password">New Password</label>
              <input
                id="new-password"
                type={showPasswords ? 'text' : 'password'}
                className="input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
              <ul className="password-checklist" aria-label="New password requirements">
                {passwordChecks.map((rule) => (
                  <li key={rule.key} className={rule.valid ? 'rule-valid' : 'rule-pending'}>
                    <span>{rule.valid ? '✓' : '•'}</span>
                    <span>{rule.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="form-group">
              <label htmlFor="confirm-new-password">Confirm New Password</label>
              <input
                id="confirm-new-password"
                type={showPasswords ? 'text' : 'password'}
                className="input"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingPassword}>
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>

      <div className="card danger-zone-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
          }}
        >
          <div>
            <h3 style={{ margin: '0 0 4px' }}>Close &amp; Delete Account</h3>
            <p>
              Permanently close your store account and sign out from all active sessions.
            </p>
          </div>
          {!showDeleteConfirm && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => setShowDeleteConfirm(true)}
            >
              Request Account Deletion
            </button>
          )}
        </div>

        {showDeleteConfirm && (
          <form onSubmit={handleDeleteAccount} style={{ marginTop: '16px' }} noValidate>
            {deleteError && <div className="alert alert-error">{deleteError}</div>}
            <div className="form-group">
              <label htmlFor="delete-confirm-input">
                Type DELETE to confirm permanent account closure
              </label>
              <input
                id="delete-confirm-input"
                type="text"
                className="input"
                style={{ maxWidth: '280px' }}
                value={deleteConfirmationText}
                onChange={(e) => setDeleteConfirmationText(e.target.value)}
                placeholder="DELETE"
                required
              />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" className="btn btn-danger btn-sm" disabled={deletingAccount}>
                {deletingAccount ? 'Closing Account...' : 'Confirm Account Deletion'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeleteConfirmationText('');
                  setDeleteError('');
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default ProfilePage;
