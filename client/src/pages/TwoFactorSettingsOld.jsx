import { useState, useEffect } from 'react';
import api from '../services/api';

const TwoFactorSettings = () => {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [password, setPassword] = useState('');
  const [step, setStep] = useState('check');
  const [error, setError] = useState('');
  const [backupCodesCount, setBackupCodesCount] = useState(0);

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const response = await api.get('/2fa/status');
      if (response.data.success) {
        setEnabled(response.data.data.enabled);
        setBackupCodesCount(response.data.data.backupCodesRemaining);
        setStep(response.data.data.enabled ? 'enabled' : 'check');
      }
    } catch (err) {
      console.error('Failed to check 2FA status:', err);
    }
  };

  const startSetup = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/2fa/setup');
      if (response.data.success) {
        setQrCode(response.data.data.qrCode);
        setSecret(response.data.data.manualEntryKey);
        setStep('verify');
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      setError('Failed to setup 2FA');
    } finally {
      setLoading(false);
    }
  };

  const verifySetup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/2fa/verify-setup', {
        token: verificationCode
      });
      if (response.data.success) {
        setBackupCodes(response.data.data.backupCodes);
        setStep('backup');
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      setError('Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const finishSetup = () => {
    setEnabled(true);
    setStep('enabled');
    setQrCode('');
    setSecret('');
    setVerificationCode('');
    setBackupCodes([]);
  };

  const disable2FA = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/2fa/disable', { password });
      if (response.data.success) {
        setEnabled(false);
        setStep('check');
        setPassword('');
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      setError('Failed to disable 2FA');
    } finally {
      setLoading(false);
    }
  };

  const downloadBackupCodes = () => {
    const text = backupCodes.join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'backup-codes.txt';
    a.click();
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-6">Two-Factor Authentication</h2>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
          {error}
        </div>
      )}

      {step === 'check' && (
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-600 mb-4">
            Add an extra layer of security to your account by enabling two-factor authentication.
          </p>
          <button
            onClick={startSetup}
            disabled={loading}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Enable 2FA'}
          </button>
        </div>
      )}

      {step === 'verify' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Scan QR Code</h3>
          <p className="text-gray-600 mb-4 text-sm">
            Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
          </p>
          
          {qrCode && (
            <div className="mb-4 flex justify-center">
              <img src={qrCode} alt="QR Code" className="border p-2" />
            </div>
          )}

          <div className="mb-4 p-3 bg-gray-50 rounded">
            <p className="text-xs text-gray-600 mb-1">Or enter this key manually:</p>
            <code className="text-sm font-mono break-all">{secret}</code>
          </div>

          <form onSubmit={verifySetup}>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Enter the 6-digit code from your app
            </label>
            <input
              type="text"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
              maxLength={6}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4 text-center text-2xl tracking-widest"
              placeholder="000000"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={loading || verificationCode.length !== 6}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify'}
              </button>
              <button
                type="button"
                onClick={() => setStep('check')}
                className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {step === 'backup' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Save Backup Codes</h3>
          <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
            <p className="text-sm text-yellow-800 font-semibold mb-2">⚠️ Important!</p>
            <p className="text-sm text-yellow-700">
              Save these backup codes in a safe place. You can use them to access your account if you lose your phone.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-4 p-4 bg-gray-50 rounded font-mono text-sm">
            {backupCodes.map((code, index) => (
              <div key={index} className="p-2 bg-white rounded border">
                {code}
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              onClick={downloadBackupCodes}
              className="flex-1 bg-gray-600 text-white py-2 rounded-lg hover:bg-gray-700"
            >
              Download Codes
            </button>
            <button
              onClick={finishSetup}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
            >
              I've Saved My Codes
            </button>
          </div>
        </div>
      )}

      {step === 'enabled' && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mr-4">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold">2FA is Enabled</h3>
              <p className="text-sm text-gray-600">Your account is protected with two-factor authentication</p>
            </div>
          </div>

          {backupCodesCount > 0 && (
            <p className="text-sm text-gray-600 mb-4">
              You have {backupCodesCount} backup code{backupCodesCount !== 1 ? 's' : ''} remaining.
            </p>
          )}

          <form onSubmit={disable2FA}>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Enter your password to disable 2FA
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4"
              placeholder="Your password"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              {loading ? 'Disabling...' : 'Disable 2FA'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default TwoFactorSettings;