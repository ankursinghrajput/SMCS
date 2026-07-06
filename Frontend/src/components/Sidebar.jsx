import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Home, Calendar, ClipboardList, Bell, GraduationCap, Users, School, LogOut, X, BookOpen, CalendarDays, MapPin, Phone } from 'lucide-react';
import { apiFetch } from '../lib/api';

const navConfig = {
  student: [
    { id: 'dashboard', label: 'Dashboard', icon: <Home size={20} strokeWidth={1.5} /> },
    { id: 'attendance', label: 'My Attendance', icon: <Calendar size={20} strokeWidth={1.5} /> },
    { id: 'marks', label: 'My Marks', icon: <ClipboardList size={20} strokeWidth={1.5} /> },
    { id: 'notices', label: 'Notices', icon: <Bell size={20} strokeWidth={1.5} /> },
    { id: 'holidays', label: 'Holidays', icon: <CalendarDays size={20} strokeWidth={1.5} /> },
  ],
  faculty: [
    { id: 'dashboard', label: 'Dashboard', icon: <Home size={20} strokeWidth={1.5} /> },
    { id: 'students', label: 'Students', icon: <GraduationCap size={20} strokeWidth={1.5} /> },
    { id: 'attendance', label: 'Attendance', icon: <Calendar size={20} strokeWidth={1.5} /> },
    { id: 'marks', label: 'Marks', icon: <ClipboardList size={20} strokeWidth={1.5} /> },
    { id: 'notices', label: 'Notices', icon: <Bell size={20} strokeWidth={1.5} /> },
    { id: 'holidays', label: 'Holidays', icon: <CalendarDays size={20} strokeWidth={1.5} /> },
  ],
  admin: [
    { id: 'dashboard', label: 'Dashboard', icon: <Home size={20} strokeWidth={1.5} /> },
    { id: 'students', label: 'Students', icon: <GraduationCap size={20} strokeWidth={1.5} /> },
    { id: 'faculty', label: 'Faculty', icon: <Users size={20} strokeWidth={1.5} /> },
    { id: 'classes', label: 'Classes', icon: <School size={20} strokeWidth={1.5} /> },
    { id: 'subjects', label: 'Subjects', icon: <BookOpen size={20} strokeWidth={1.5} /> },
    { id: 'attendance', label: 'Attendance', icon: <Calendar size={20} strokeWidth={1.5} /> },
    { id: 'marks', label: 'Marks', icon: <ClipboardList size={20} strokeWidth={1.5} /> },
    { id: 'notices', label: 'Notices', icon: <Bell size={20} strokeWidth={1.5} /> },
    { id: 'holidays', label: 'Holidays', icon: <CalendarDays size={20} strokeWidth={1.5} /> },
  ],
};

const avatarColors = {
  student: 'avatar-primary',
  faculty: 'avatar-success',
  admin: 'avatar-accent',
};

export default function Sidebar({ activePage, setActivePage, isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navItems = navConfig[user?.role] || navConfig.student;

  const [showContactModal, setShowContactModal] = useState(false);
  const [contactNum, setContactNum] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [isLoadingContact, setIsLoadingContact] = useState(false);
  const [isSavingContact, setIsSavingContact] = useState(false);
  const [contactError, setContactError] = useState('');
  const [contactSuccess, setContactSuccess] = useState('');

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U';

  const handleNavClick = (id) => {
    setActivePage(id);
    if (onClose) onClose(); // close drawer on mobile after navigation
  };

  const handleOpenContactModal = async () => {
    setShowContactModal(true);
    setIsLoadingContact(true);
    setContactError('');
    setContactSuccess('');
    try {
      const res = await apiFetch('/api/admin/contact-info');
      const data = await res.json();
      if (res.ok && data.contactInfo) {
        setContactNum(data.contactInfo.contactNumber || '');
        setContactEmail(data.contactInfo.email || '');
      } else {
        setContactError(data.message || 'Failed to load contact info');
      }
    } catch (err) {
      setContactError('Network error loading contact info');
    } finally {
      setIsLoadingContact(false);
    }
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    if (!/^[0-9]{10}$/.test(contactNum)) {
      setContactError('Contact number must be exactly 10 digits');
      return;
    }
    setIsSavingContact(true);
    setContactError('');
    setContactSuccess('');
    try {
      const res = await apiFetch('/api/admin/contact-info', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactNumber: contactNum, email: contactEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        setContactSuccess('Contact details updated successfully!');
        setTimeout(() => {
          setShowContactModal(false);
        }, 1500);
      } else {
        setContactError(data.message || 'Failed to save contact info');
      }
    } catch (err) {
      setContactError('Network error saving contact info');
    } finally {
      setIsSavingContact(false);
    }
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar${isOpen ? ' sidebar-open' : ''}`}
        role="navigation"
        aria-label="Main navigation"
      >
        {/* Header */}
        <div className="sidebar-header">
          {/* Top row: brand info + close button */}
          <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: '10px' }}>
            <img
              src="/SMCS_logo_nobg_trimmed.png"
              alt="SMCS Logo"
              style={{ width: '46px', height: '46px', objectFit: 'contain', borderRadius: '6px', flexShrink: 0 }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="sidebar-brand">SMCS</div>
              <div className="sidebar-brand-sub" style={{ whiteSpace: 'normal', lineHeight: 1.3 }}>
                Sanjeev Memorial<br />Center School
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenContactModal}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--clr-text-muted, #9ca3af)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'transform 0.2s, color 0.2s',
                padding: '6px',
                borderRadius: '6px',
                flexShrink: 0
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.15)';
                e.currentTarget.style.color = 'var(--clr-text-primary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.color = 'var(--clr-text-muted, #9ca3af)';
              }}
              title={user?.role === 'admin' ? 'Update School Contact Details' : 'View School Contact Details'}
            >
              <Phone size={18} strokeWidth={2} />
            </button>

            <a
              href="https://www.google.com/maps/place/Sanjeev+memorial+central+school+and+science+coaching+centre/@24.7574227,84.3629553,18.32z/data=!4m6!3m5!1s0x398cfd861444f0d9:0x27c87a833786a2df!8m2!3d24.757687!4d84.3638249!16s%2Fg%2F11k45nf4kf?entry=ttu&g_ep=EgoyMDI2MDYyOS4wIKXMDSoASAFQAw%3D%3D"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: 'var(--clr-text-muted, #9ca3af)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'transform 0.2s, color 0.2s',
                padding: '6px',
                borderRadius: '6px',
                flexShrink: 0
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.15)';
                e.currentTarget.style.color = 'var(--clr-text-primary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.color = 'var(--clr-text-muted, #9ca3af)';
              }}
              title="View School Location on Map"
            >
              <MapPin size={18} strokeWidth={2} />
            </a>

            {/* Close button — only visible on mobile */}
            <button
              className="sidebar-close-btn"
              onClick={onClose}
              aria-label="Close menu"
            >
              <X size={20} strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Menu</div>
          {navItems.map(item => (
            <div
              key={item.id}
              id={`nav-${item.id}`}
              role="button"
              tabIndex={0}
              className={`nav-item${activePage === item.id ? ' active' : ''}`}
              onClick={() => handleNavClick(item.id)}
              onKeyDown={e => e.key === 'Enter' && handleNavClick(item.id)}
              aria-current={activePage === item.id ? 'page' : undefined}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </div>
          ))}
        </nav>

        {/* User Info / Logout */}
        <div className="sidebar-footer">
          <div className="sidebar-user" id="sidebar-user-menu">
            <div className={`avatar ${avatarColors[user?.role] || 'avatar-primary'}`}>
              {initials}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.name || 'User'}</div>
              <div className="sidebar-user-role" style={{ textTransform: 'capitalize' }}>
                {user?.role}
              </div>
            </div>
            <button
              className="btn-icon"
              onClick={logout}
              id="logout-btn"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut size={20} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </aside>

      {showContactModal && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowContactModal(false)}
          style={{ zIndex: 9999 }}
        >
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {user?.role === 'admin' ? 'Update Contact Details' : 'School Contact Details'}
              </h2>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setShowContactModal(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            {isLoadingContact ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '30px' }}>
                <span style={{ color: 'var(--clr-text-secondary)' }}>Loading details...</span>
              </div>
            ) : user?.role === 'admin' ? (
              /* Admin — full editable form */
              <form onSubmit={handleSaveContact}>
                {contactError && (
                  <div style={{ color: '#ef4444', backgroundColor: '#fee2e2', padding: '10px', borderRadius: '6px', marginBottom: '14px', fontSize: '0.875rem' }}>
                    {contactError}
                  </div>
                )}
                {contactSuccess && (
                  <div style={{ color: '#10b981', backgroundColor: '#ecfdf5', padding: '10px', borderRadius: '6px', marginBottom: '14px', fontSize: '0.875rem' }}>
                    {contactSuccess}
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label" htmlFor="school-contact-num">Contact Number *</label>
                  <input
                    id="school-contact-num"
                    type="text"
                    className="form-input"
                    placeholder="e.g. 9876543210"
                    required
                    value={contactNum}
                    onChange={e => setContactNum(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="school-contact-email">Email Address *</label>
                  <input
                    id="school-contact-email"
                    type="email"
                    className="form-input"
                    placeholder="e.g. contact@smcs.edu"
                    required
                    value={contactEmail}
                    onChange={e => setContactEmail(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '16px' }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setShowContactModal(false)}
                    disabled={isSavingContact}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={isSavingContact}
                  >
                    {isSavingContact ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              /* Student / Faculty — read-only view */
              <div>
                {contactError && (
                  <div style={{ color: '#ef4444', backgroundColor: '#fee2e2', padding: '10px', borderRadius: '6px', marginBottom: '14px', fontSize: '0.875rem' }}>
                    {contactError}
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '4px 0 8px' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--clr-text-muted)', marginBottom: '6px' }}>
                      Contact Number
                    </div>
                    <div style={{ fontSize: '1rem', color: 'var(--clr-text-primary)', fontWeight: 500 }}>
                      {contactNum || <span style={{ color: 'var(--clr-text-muted)', fontStyle: 'italic' }}>Not available</span>}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--clr-text-muted)', marginBottom: '6px' }}>
                      Email Address
                    </div>
                    <div style={{ fontSize: '1rem', color: 'var(--clr-text-primary)', fontWeight: 500 }}>
                      {contactEmail
                        ? <a href={`mailto:${contactEmail}`} style={{ color: 'var(--clr-primary)', textDecoration: 'none' }}>{contactEmail}</a>
                        : <span style={{ color: 'var(--clr-text-muted)', fontStyle: 'italic' }}>Not available</span>
                      }
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setShowContactModal(false)}
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
