import { useContext, useState } from 'react';
import { Routes, Route, Link, useLocation, Navigate, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { User, Briefcase, MapPin, AlertCircle, Save, Edit2, X, Hourglass, Users, FileText, Shield } from 'lucide-react';
import PendingLeaves from './PendingLeaves';
import TeamMembers from './TeamMembers';
import { getProfile, updateProfile } from '../../services/managerService';
import TwoFactorSettings from '../TwoFactorSettings';

const Dashboard = () => {

    const { user, logout } = useContext(AuthContext);
    const location = useLocation();
    const navigate = useNavigate();
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [formData, setFormData] = useState({});
    const [saving, setSaving] = useState(false);

    const isActive = (path) => {
        return location.pathname === path;
    };

    const fetchProfile = async () => {
        setLoading(true);
        const result = await getProfile();

        if (result.success) {
            setProfile(result.data);
            setFormData({
                fullName: result.data.fullName || '',
                phoneNumber: result.data.phoneNumber || '',
                dateOfBirth: result.data.dateOfBirth || '',
                workRole: result.data.workRole || '',
                address: result.data.address || '',
                emergencyContactName: result.data.emergencyContactName || '',
                emergencyContactNumber: result.data.emergencyContactNumber || ''
            });
        } else {
            alert('Error: ' + result.message);
        }

        setLoading(false);
    };

    const openProfileModal = () => {
        setShowProfileModal(true);
        fetchProfile();
    };

    const closeModal = () => {
        setShowProfileModal(false);
        setEditMode(false);
        setProfile(null);
    };

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleUpdate = async () => {
        setSaving(true);
        const result = await updateProfile(formData);

        if (result.success) {
            // Fetch updated profile
            await fetchProfile();
            setEditMode(false);
            alert('Profile updated successfully!');
        } else {
            alert('Error: ' + result.message);
        }

        setSaving(false);
    };

    const cancelEdit = () => {
        setFormData({
            fullName: profile.fullName || '',
            phoneNumber: profile.phoneNumber || '',
            dateOfBirth: profile.dateOfBirth || '',
            workRole: profile.workRole || '',
            address: profile.address || '',
            emergencyContactName: profile.emergencyContactName || '',
            emergencyContactNumber: profile.emergencyContactNumber || ''
        });
        setEditMode(false);
    };

    return (
        <>
            <div className="min-h-screen bg-gray-50">
                {/* Header */}
                <header className="bg-white shadow">
                    <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">Manager Dashboard</h1>
                            <p className="text-sm text-gray-600">{user?.companyName}</p>
                        </div>
                        <div className="flex items-center gap-4">
                            <div
                                className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition"
                                onClick={openProfileModal}
                            >
                                <div className="flex-shrink-0 h-10 w-10 bg-blue-600 rounded-full flex items-center justify-center">
                                    <span className="text-white font-semibold text-lg">
                                        {user?.fullName?.charAt(0).toUpperCase()}
                                    </span>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm font-medium text-gray-700">{user?.fullName}</p>
                                    <p className="text-xs text-gray-500">{user?.email}</p>
                                </div>
                            </div>
                            <button
                                className="bg-red-600 rounded-lg px-4 py-2 hover:bg-red-700 transition duration-200 text-white"
                                onClick={logout}
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </header>

                {/* Navigation */}
                <nav className="bg-white border-b border-gray-200">
                    <div className="max-w-7xl mx-auto px-4">
                        <div className="flex gap-2 py-3">
                            <Link
                                to="/manager"
                                className={`px-4 py-2 text-sm font-medium rounded-lg transition duration-200 ${isActive('/manager')
                                    ? 'bg-purple-600 text-white'
                                    : 'bg-gray-20 hover:bg-gray-100'
                                    }`}
                            ><div className='flex items-center gap-2'><Hourglass /><span>Pending Requests</span></div>
                            </Link>
                            <Link
                                to="/manager/team"
                                className={`px-4 py-2 text-sm font-medium rounded-lg transition duration-200 ${isActive('/manager/team')
                                    ? 'bg-purple-600 text-white'
                                    : 'bg-gray-20 hover:bg-gray-100'
                                    }`}
                            ><div className='flex items-center gap-2'><Users /><span>My Team</span></div>
                            </Link>
                            <button
                                onClick={() => navigate('/employee')}
                                className={`px-4 py-2 text-sm font-medium rounded-lg transition duration-200 ${isActive('/employee')
                                    ? 'bg-purple-600 text-white'
                                    : 'bg-gray-20 hover:bg-gray-100'
                                    }`}
                            >
                                <div className='flex items-center gap-2'><FileText /><span>My Leaves</span></div>
                            </button>
                            {/* NEW: 2FA Settings Link */}
                            <Link
                                to="/manager/settings/2fa"
                                className={`px-4 py-2 text-sm font-medium rounded-lg transition duration-200 ${isActive('/settings/2fa')
                                        ? 'bg-blue-600 text-white'
                                        : 'text-gray-700 hover:bg-gray-100'
                                    }`}
                            >
                                <div className="flex items-center gap-2">
                                    <Shield size={18} />
                                    <span>Two-Factor Auth</span>
                                </div>
                            </Link>
                        </div>
                    </div>
                </nav>

                {/* Main Content */}
                <main className="max-w-7xl mx-auto px-4 py-8">
                    <Routes>
                        <Route path="/" element={<PendingLeaves />} />
                        <Route path="/team" element={<TeamMembers />} />
                        <Route path="*" element={<Navigate to="/manager" replace />} />
                        <Route path='/settings/2fa' element={<TwoFactorSettings />} />
                    </Routes>
                </main>
            </div>

            {/* Profile Modal */}
            {showProfileModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className='bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto'>
                        {/* Modal Header */}
                        <div className='p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 sticky top-0'>
                            <div className='flex items-center justify-between'>
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                                        {profile?.fullName?.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <h3 className='text-2xl font-bold text-gray-800'>{profile?.fullName}</h3>
                                        <p className='text-sm text-gray-600'>{profile?.email}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={closeModal}
                                    className='text-gray-400 hover:text-gray-600 text-2xl font-bold w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded-full transition'
                                >
                                    X
                                </button>
                            </div>
                        </div>

                        {/* Modal Body */}
                        <div className='p-6'>
                            {loading ? (
                                <div className="text-center py-8">
                                    <div className="text-gray-600">Loading profile...</div>
                                </div>
                            ) : !editMode ? (
                                // View mode
                                <div className='space-y-6'>
                                    {/* Basic Info */}
                                    <div>
                                        <h4 className='text-lg font-semibold text-gray-700 mb-3 flex items-center gap-2'>
                                            <User className="w-5 h-5" />
                                            Basic Information
                                        </h4>
                                        <div className='grid grid-cols-2 gap-4'>
                                            <div>
                                                <label className="text-sm font-medium text-gray-600">Full Name</label>
                                                <p className="text-gray-800">{profile?.fullName}</p>
                                            </div>
                                            <div>
                                                <label className='text-sm font-medium text-gray-600'>Email</label>
                                                <p className='text-gray-800'>{profile?.email}</p>
                                            </div>
                                            <div>
                                                <label className="text-sm font-medium text-gray-600">Phone Number</label>
                                                <p className="text-gray-800">{profile?.phoneNumber || 'Not provided'}</p>
                                            </div>
                                            <div>
                                                <label className="text-sm font-medium text-gray-600">Date of Birth</label>
                                                <p className="text-gray-800">
                                                    {profile?.dateOfBirth
                                                        ? new Date(profile.dateOfBirth).toLocaleDateString()
                                                        : 'Not provided'}
                                                </p>
                                            </div>
                                            <div>
                                                <label className="text-sm font-medium text-gray-600">Work Role</label>
                                                <p className="text-gray-800">{profile?.workRole || 'Not specified'}</p>
                                            </div>
                                            <div>
                                                <label className="text-sm font-medium text-gray-600">Date of Joining</label>
                                                <p className="text-gray-800">
                                                    {profile?.dateOfJoining
                                                        ? new Date(profile.dateOfJoining).toLocaleDateString()
                                                        : 'Not available'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Address */}
                                    <div>
                                        <h4 className='text-lg font-semibold text-gray-700 mb-3 flex items-center gap-2'>
                                            <MapPin className="w-5 h-5" />
                                            Address
                                        </h4>
                                        <p className='text-gray-800'>{profile?.address || 'Not provided'}</p>
                                    </div>

                                    {/* Emergency Contact */}
                                    <div>
                                        <h4 className='text-lg font-semibold text-gray-700 mb-3 flex items-center gap-2'>
                                            <AlertCircle className="w-5 h-5" />
                                            Emergency Contact
                                        </h4>
                                        <div className='grid grid-cols-2 gap-4'>
                                            <div>
                                                <label className='text-sm font-medium text-gray-600'>Contact Name</label>
                                                <p className='text-gray-800'>{profile?.emergencyContactName || 'Not provided'}</p>
                                            </div>
                                            <div>
                                                <label className="text-sm font-medium text-gray-600">Contact Number</label>
                                                <p className="text-gray-800">{profile?.emergencyContactNumber || 'Not provided'}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Work Info */}
                                    <div>
                                        <h4 className="text-lg font-semibold text-gray-700 mb-3 flex items-center gap-2">
                                            <Briefcase className="w-5 h-5" />
                                            Work Information
                                        </h4>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-sm font-medium text-gray-600">Role</label>
                                                <p className="text-gray-800 capitalize">{profile?.role}</p>
                                            </div>
                                            <div>
                                                <label className="text-sm font-medium text-gray-600">Manager</label>
                                                <p className="text-gray-800">{profile?.managerName || 'No manager assigned'}</p>
                                            </div>
                                            <div className="flex gap-2">
                                                <label className="text-sm font-medium text-gray-600">Status</label>
                                                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${profile?.isActive
                                                    ? 'bg-green-100 text-green-800'
                                                    : 'bg-red-100 text-red-800'
                                                    }`}>
                                                    {profile?.isActive ? 'Active' : 'Inactive'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                // Edit Mode
                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Full Name <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                name="fullName"
                                                value={formData.fullName}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                                            <input
                                                type="tel"
                                                name="phoneNumber"
                                                value={formData.phoneNumber}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                                            <input
                                                type="date"
                                                name="dateOfBirth"
                                                value={formData.dateOfBirth}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Work Role</label>
                                            <select
                                                name="workRole"
                                                value={formData.workRole}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                            >
                                                <option value="">Select Role</option>
                                                <option value="CEO">CEO</option>
                                                <option value="Developer">Developer</option>
                                                <option value="Project Manager">Project Manager</option>
                                                <option value="Analyst">Analyst</option>
                                                <option value="Designer">Designer</option>
                                                <option value="HR">HR</option>
                                                <option value="Marketing">Marketing</option>
                                                <option value="Sales">Sales</option>
                                                <option value="Support">Support</option>
                                                <option value="Other">Other</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                                        <textarea
                                            name="address"
                                            value={formData.address}
                                            onChange={handleChange}
                                            rows="2"
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        ></textarea>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact Name</label>
                                            <input
                                                type="text"
                                                name="emergencyContactName"
                                                value={formData.emergencyContactName}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact Number</label>
                                            <input
                                                type="tel"
                                                name="emergencyContactNumber"
                                                value={formData.emergencyContactNumber}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className='p-6 border-t border-gray-200 flex gap-3'>
                            {!editMode ? (
                                <>
                                    <button
                                        onClick={() => setEditMode(true)}
                                        className='flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 font-medium flex items-center justify-center gap-2'
                                    >
                                        <Edit2 className="w-4 h-4" />
                                        Edit Profile
                                    </button>
                                    <button
                                        onClick={closeModal}
                                        className='flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 font-medium'
                                    >
                                        Close
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button
                                        onClick={handleUpdate}
                                        disabled={saving}
                                        className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 font-medium disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        <Save className="w-4 h-4" />
                                        {saving ? 'Saving...' : 'Save Changes'}
                                    </button>
                                    <button
                                        onClick={cancelEdit}
                                        className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 font-medium flex items-center justify-center gap-2"
                                    >
                                        <X className="w-4 h-4" />
                                        Cancel
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}

export default Dashboard;