import React, { useEffect, useState } from 'react';
import { checkForAppUpdate, retryAppUpdate } from '../services/appUpdateService';

interface AppUpdateGateProps {
  children: React.ReactNode;
}

export default function AppUpdateGate({
  children,
}: AppUpdateGateProps) {
  const [checking, setChecking] = useState(true);
  const [updateRequired, setUpdateRequired] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    let mounted = true;

    const checkUpdate = async () => {
      try {
        const required = await checkForAppUpdate();

        if (mounted) {
          setUpdateRequired(required);
        }
      } finally {
        if (mounted) {
          setChecking(false);
        }
      }
    };

    checkUpdate();

    return () => {
      mounted = false;
    };
  }, []);

  const handleUpdate = async () => {
    setRetrying(true);

    try {
      await retryAppUpdate();
    } catch (error) {
      console.error('Unable to open Play Store:', error);
    } finally {
      setRetrying(false);
    }
  };

  if (checking) {
    return (
      <div style={styles.container}>
        <div style={styles.spinner} />
        <h3>Checking for updates...</h3>
        <p>Please wait while we check your app version.</p>
      </div>
    );
  }

  if (updateRequired) {
    return (
      <div style={styles.container}>
        <div style={styles.icon}>↻</div>

        <h1>Update Required</h1>

        <p>
          A new version of the College Hostel & Transport
          Management app is available.
        </p>

        <p>
          Please update your app to continue using all
          services.
        </p>

        <button
          onClick={handleUpdate}
          disabled={retrying}
          style={styles.button}
        >
          {retrying ? 'Opening Play Store...' : 'Update Now'}
        </button>

        <small>
          Updating is required to continue.
        </small>
      </div>
    );
  }

  return <>{children}</>;
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'fixed',
    inset: 0,
    zIndex: 999999,
    background: '#ffffff',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '28px',
    textAlign: 'center',
    fontFamily: 'Arial, sans-serif',
    color: '#172033',
  },
  spinner: {
    width: 38,
    height: 38,
    border: '4px solid #e5e7eb',
    borderTop: '4px solid #2563eb',
    borderRadius: '50%',
    animation: 'appUpdateSpin 1s linear infinite',
  },
  icon: {
    fontSize: 64,
    color: '#2563eb',
  },
  button: {
    marginTop: 24,
    width: '100%',
    maxWidth: 320,
    padding: '16px',
    border: 'none',
    borderRadius: 12,
    background: '#2563eb',
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
  },
};