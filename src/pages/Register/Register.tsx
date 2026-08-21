import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { crewService, authService } from '../../utils/firebase/services';
import { RootState } from '../../utils/redux/store';
import toast from 'react-hot-toast';
import { Button, InputField } from 'components';
import './Register.scss';

// Tambahkan props untuk modal
interface RegisterProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  isModal?: boolean;
  isBphOnly?: boolean; // Tambahkan prop ini
  crewsWithAccounts?: Set<string>; // Tambahkan prop ini
}

const Register: React.FC<RegisterProps> = ({ 
  onSuccess, 
  onCancel,
  isModal = false,
  isBphOnly = false,
  crewsWithAccounts = new Set()
}) => {
  const [formData, setFormData] = useState({
    crewId: '',
    username: '',
    password: '',
    confirmPassword: '',
    role: 'BPH'
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [availableCrews, setAvailableCrews] = useState<any[]>([]);

  const { crews } = useSelector((state: RootState) => state.crew);

  useEffect(() => {
    filterAvailableCrews();
  }, [crews, crewsWithAccounts, isBphOnly]);

  const filterAvailableCrews = () => {
    let filtered = crews;
    
    // Filter hanya BPH crew jika isBphOnly true
    if (isBphOnly) {
      filtered = filtered.filter(crew => 
        crew.isBPH === true && crew.bphGeneration && crew.bphGeneration > 0
      );
    }
    
    // Filter out crews that already have accounts
    filtered = filtered.filter(crew => !crewsWithAccounts.has(crew.id || ''));
    
    setAvailableCrews(filtered);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.crewId) {
      newErrors.crewId = 'Please select a crew member';
    }

    if (!formData.username) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);

    try {
      // Cek apakah crew sudah punya akun
      const hasAccount = await authService.checkCrewHasAccount(formData.crewId);
      if (hasAccount) {
        toast.error('This crew member already has an account');
        setLoading(false);
        return;
      }

      await authService.register({
        crewId: formData.crewId,
        username: formData.username,
        password: formData.password,
        role: formData.role
      });

      toast.success('Registration successful!');
      
      // Reset form
      setFormData({
        crewId: '',
        username: '',
        password: '',
        confirmPassword: '',
        role: 'BPH'
      });
      setErrors({});

      // Filter ulang available crews
      filterAvailableCrews();

      // Jika dalam modal, panggil onSuccess
      if (isModal && onSuccess) {
        onSuccess();
      } else {
        toast.success('User registered successfully!');
      }
    } catch (error: any) {
      toast.error(error.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const selectedCrew = crews.find(crew => crew.id === formData.crewId);

  return (
    <div className={isModal ? "register-modal-content" : "register-page"}>
      {!isModal && (
        <div className="register-header">
          <h1 className="text-2xl font-bold text-primary-dark mb-2">
            {isBphOnly ? 'Register BPH User' : 'Register User'}
          </h1>
          <p className="text-gray-600">
            {isBphOnly 
              ? 'Create new user account for BPH members only' 
              : 'Create new user account for BPH Area'}
          </p>
          {isBphOnly && availableCrews.length === 0 && (
            <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
              <p className="text-sm text-yellow-800">
                No BPH crew available for registration. All BPH crew already have accounts.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Header untuk modal version */}
      {isModal && (
        <div className="modal-header-inner">
          <h2>{isBphOnly ? 'Register New BPH User' : 'Register New User'}</h2>
          <p>
            {isBphOnly 
              ? 'Create new user account for BPH members only' 
              : 'Create new user account for BPH Area'}
          </p>
          {isBphOnly && availableCrews.length === 0 && (
            <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
              <p className="text-sm text-yellow-800">
                No BPH crew available for registration.
              </p>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="register-form">
        <div className="form-section">
          <h3 className="section-title">
            {isBphOnly ? 'Select BPH Crew Member' : 'Select Crew Member'}
          </h3>
          
          {isBphOnly && (
            <div className="mb-3 p-2 bg-blue-50 rounded border border-blue-200">
              <p className="text-xs text-blue-800">
                <strong>Note:</strong> Only crew with BPH generation can be selected.
                Available: {availableCrews.length} crew members
              </p>
            </div>
          )}
          
          <div className="crew-select">
            <select
              className={`select-input ${errors.crewId ? 'error' : ''}`}
              value={formData.crewId}
              onChange={(e) => {
                setFormData({ ...formData, crewId: e.target.value });
                setErrors({ ...errors, crewId: '' });
              }}
              required
              disabled={availableCrews.length === 0}
            >
              <option value="">
                {availableCrews.length === 0 
                  ? 'No crew members available' 
                  : isBphOnly 
                    ? 'Select a BPH crew member' 
                    : 'Select a crew member'}
              </option>
              {availableCrews.map((crew) => (
                <option key={crew.id} value={crew.id}>
                  {crew.name} - {crew.major} ({crew.batch}) 
                  {crew.bphGeneration ? ` [BPH Gen ${crew.bphGeneration}]` : ''}
                  {crew.isBPH ? ' ★' : ''}
                </option>
              ))}
            </select>
            {errors.crewId && <p className="error-text">{errors.crewId}</p>}
            {availableCrews.length === 0 && (
              <p className="text-sm text-gray-500 mt-2">
                All eligible crew members already have accounts or no BPH crew available.
              </p>
            )}
          </div>

          {selectedCrew && (
            <div className="crew-info">
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Name:</span>
                  <span className="info-value">{selectedCrew.name}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Major:</span>
                  <span className="info-value">{selectedCrew.major}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Batch:</span>
                  <span className="info-value">{selectedCrew.batch}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Gen:</span>
                  <span className="info-value">{selectedCrew.gen}</span>
                </div>
                {selectedCrew.bphGeneration && (
                  <div className="info-item">
                    <span className="info-label">BPH Gen:</span>
                    <span className="info-value font-semibold">
                      {selectedCrew.bphGeneration}
                    </span>
                  </div>
                )}
                {selectedCrew.role && (
                  <div className="info-item">
                    <span className="info-label">Role:</span>
                    <span className="info-value">{selectedCrew.role}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="form-section">
          <h3 className="section-title">Account Details</h3>
          
          <div className="form-grid">
            <InputField
              label="Username"
              value={formData.username}
              onChange={(e) => {
                setFormData({ ...formData, username: e.target.value });
                setErrors({ ...errors, username: '' });
              }}
              placeholder="Enter username"
              required
              error={errors.username}
            />


            <InputField
              label="Password"
              type="password"
              value={formData.password}
              onChange={(e) => {
                setFormData({ ...formData, password: e.target.value });
                setErrors({ ...errors, password: '' });
              }}
              placeholder="Enter password"
              required
              error={errors.password}
            />

            <InputField
              label="Confirm Password"
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => {
                setFormData({ ...formData, confirmPassword: e.target.value });
                setErrors({ ...errors, confirmPassword: '' });
              }}
              placeholder="Confirm password"
              required
              error={errors.confirmPassword}
            />
          </div>
        </div>

        <div className="form-actions">
          {isModal ? (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={onCancel}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={loading || availableCrews.length === 0}
                className="register-button"
              >
                {loading ? 'Registering...' : 'Register User'}
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => window.history.back()}
                disabled={loading}
              >
                Back
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={loading || availableCrews.length === 0}
                className="register-button"
              >
                {loading ? 'Registering...' : 'Register User'}
              </Button>
            </>
          )}
        </div>
      </form>
    </div>
  );
};

export default Register;