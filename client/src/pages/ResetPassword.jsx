import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import MoonLogo from '../components/MoonLogo';

const pageStyle = {
  height: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px',
  background: 'var(--bg)',
};

const cardStyle = {
  width: '100%',
  maxWidth: '400px',
  display: 'flex',
  flexDirection: 'column',
  gap: '28px',
};

const headerStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '12px',
  textAlign: 'center',
};

const logoStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const titleStyle = {
  fontSize: '32px',
  fontFamily: "'Outfit', sans-serif",
  fontWeight: '800',
  color: 'var(--ink)',
  letterSpacing: '-0.5px',
  margin: '0',
};

const descriptionStyle = {
  fontSize: '14px',
  color: 'var(--text2)',
  lineHeight: '1.5',
};

const formStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '16px',
};

const linkStyle = {
  color: 'var(--accent)',
  textDecoration: 'none',
  transition: 'opacity 0.2s',
  textAlign: 'center',
  fontSize: '14px',
};

const successStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '20px',
  textAlign: 'center',
};

const checkIconStyle = {
  width: '64px',
  height: '64px',
  borderRadius: '50%',
  background: 'var(--accent-dim)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '32px',
  color: 'var(--accent)',
};

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [ready, setReady] = useState(false);
  const [expired, setExpired] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Check for error in URL hash (e.g. expired/invalid link)
    const hash = window.location.hash;
    if (hash && hash.includes('error=')) {
      const params = new URLSearchParams(hash.substring(1));
      const errorCode = params.get('error_code');
      const errorDesc = params.get('error_description');
      if (errorCode === 'otp_expired' || (errorDesc && errorDesc.includes('expired'))) {
        setExpired(true);
        return;
      }
      if (errorDesc) {
        setError(errorDesc.replace(/\+/g, ' '));
        return;
      }
    }

    // Listen for the PASSWORD_RECOVERY event from Supabase
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setReady(true);
      }
    });

    // Also check if we already have a session (user clicked the link and token was processed)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setReady(true);
      }
    });

    // Give Supabase a moment to process the hash token, then check again
    const timer = setTimeout(() => {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          setReady(true);
        }
      });
    }, 1500);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
    } catch (err) {
      setError(err.message || 'Error updating password');
    } finally {
      setLoading(false);
    }
  };

  if (expired) {
    return (
      <div style={pageStyle}>
        <div style={cardStyle} className="anim-in">
          <div style={successStyle}>
            <div style={{ ...checkIconStyle, background: '#fde8e8', color: '#c53030' }}>!</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <h2 style={{ ...titleStyle, fontSize: '22px' }}>Link expired</h2>
              <p style={descriptionStyle}>
                This password reset link has expired or is no longer valid. Please request a new one.
              </p>
            </div>
            <Link
              to="/forgot-password"
              className="btn btn-primary btn-lg btn-full"
              style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              Request new link
            </Link>
            <Link to="/login" style={linkStyle}>
              Back to login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div style={pageStyle}>
        <div style={cardStyle} className="anim-in">
          <div style={successStyle}>
            <div style={checkIconStyle}>✓</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <h2 style={{ ...titleStyle, fontSize: '22px' }}>Password updated</h2>
              <p style={descriptionStyle}>
                Your password has been successfully reset. You can now sign in with your new password.
              </p>
            </div>
            <Link
              to="/login"
              className="btn btn-primary btn-lg btn-full"
              style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              onClick={() => {
                // Sign out so they log in fresh with new password
                supabase.auth.signOut();
              }}
            >
              Back to login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div style={pageStyle}>
        <div style={cardStyle} className="anim-in">
          <div style={headerStyle}>
            <div style={logoStyle}>
              <MoonLogo size={56} />
            </div>
            <h1 style={{ ...titleStyle, fontSize: '22px' }}>Verifying reset link...</h1>
            <p style={descriptionStyle}>
              Please wait while we verify your password reset link.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      <div style={cardStyle} className="anim-in">
        <div style={headerStyle}>
          <div style={logoStyle}>
            <MoonLogo size={56} />
          </div>
          <h1 style={titleStyle}>New password</h1>
          <p style={descriptionStyle}>
            Enter your new password below.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={formStyle}>
          <div className="form-group">
            <label className="form-label">New password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
              minLength={6}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Confirm password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={loading}
              minLength={6}
            />
          </div>

          {error && <div className="msg-error">{error}</div>}

          <button
            type="submit"
            className="btn btn-primary btn-lg btn-full"
            disabled={loading}
          >
            {loading ? 'Updating...' : 'Set new password'}
          </button>
        </form>

        <Link to="/login" style={linkStyle}>
          Back to login
        </Link>
      </div>
    </div>
  );
}
