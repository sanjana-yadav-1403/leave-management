import { useState } from 'react';
import api from '../services/api';

const TwoFactorVerification = ({ email, password, onSuccess, onCancel }) => {
  const [code, setCode] = useState('');
  const [useBackup, setUseBackup] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/2fa/verify', {
        email,
        password,
        token: code,
        useBackupCode: useBackup
      });

      if (response.data.success) {
        // Pass token and user data to parent
        onSuccess(response.data.data);
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-8">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Two-Factor Authentication
        </h2>
        <p className="text-gray-600 text-sm">
          {useBackup 
            ? 'Enter one of your backup codes' 
            : 'Enter the 6-digit code from your authenticator app'}
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {useBackup ? 'Backup Code' : 'Verification Code'}
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\s/g, ''))}
            required
            maxLength={useBackup ? 8 : 6}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-2xl tracking-widest"
            placeholder={useBackup ? 'XXXXXXXX' : '000000'}
            autoFocus
          />
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition duration-200 font-medium disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Verify'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 transition duration-200 font-medium"
          >
            Cancel
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setUseBackup(!useBackup);
            setCode('');
            setError('');
          }}
          className="w-full text-sm text-blue-600 hover:text-blue-700 underline"
        >
          {useBackup ? 'Use authenticator app code' : 'Use backup code instead'}
        </button>
      </form>
    </div>
  );
};

export default TwoFactorVerification;