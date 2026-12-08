import { useState, useEffect } from "react";
import { applyLeave, getLeaveTypes } from "../../services/employeeService";
import { useNavigate } from "react-router-dom";
import { Calendar, CheckLine, FileText} from "lucide-react";

const ApplyLeave = () => {

    const navigate = useNavigate();
    const [leaveTypes, setLeaveTypes] = useState([]);
    const [formData, setFormData] = useState({
        leaveTypeId: '',
        fromDate: '',
        toDate: '',
        reason: ''
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [loadingTypes, setLoadingTypes] = useState(true);

    //Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0];

    // Colorful palette for different leave types
    const colorPalette = [
        { 
            border: 'border-green-500', 
            bg: 'bg-green-50', 
            selectedBg: 'bg-green-100',
            text: 'text-green-700',
            hoverBorder: 'hover:border-green-400'
        },
        { 
            border: 'border-orange-500', 
            bg: 'bg-orange-50', 
            selectedBg: 'bg-orange-100',
            text: 'text-orange-700',
            hoverBorder: 'hover:border-orange-400'
        },
        { 
            border: 'border-blue-500', 
            bg: 'bg-blue-50', 
            selectedBg: 'bg-blue-100',
            text: 'text-blue-700',
            hoverBorder: 'hover:border-blue-400'
        },
        { 
            border: 'border-purple-500', 
            bg: 'bg-purple-50', 
            selectedBg: 'bg-purple-100',
            text: 'text-purple-700',
            hoverBorder: 'hover:border-purple-400'
        },
        { 
            border: 'border-pink-500', 
            bg: 'bg-pink-50', 
            selectedBg: 'bg-pink-100',
            text: 'text-pink-700',
            hoverBorder: 'hover:border-pink-400'
        },
        { 
            border: 'border-indigo-500', 
            bg: 'bg-indigo-50', 
            selectedBg: 'bg-indigo-100',
            text: 'text-indigo-700',
            hoverBorder: 'hover:border-indigo-400'
        },
        { 
            border: 'border-yellow-500', 
            bg: 'bg-yellow-50', 
            selectedBg: 'bg-yellow-100',
            text: 'text-yellow-700',
            hoverBorder: 'hover:border-yellow-400'
        },
        { 
            border: 'border-teal-500', 
            bg: 'bg-teal-50', 
            selectedBg: 'bg-teal-100',
            text: 'text-teal-700',
            hoverBorder: 'hover:border-teal-400'
        },
    ];

    // Fetch leave types on component mount
    useEffect(() => {
        fetchLeaveTypes();
    }, []);

    const fetchLeaveTypes = async () => {
        setLoadingTypes(true);
        const result = await getLeaveTypes();
        if (result.success) {
            setLeaveTypes(result.data.leaveTypes);
        } else {
            setError('Failed to load leave types');
        }
        setLoadingTypes(false);
    };

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
        setError('');
    };

    const calculateBusinessDays = () => {
        if (formData.fromDate && formData.toDate) {
            let count = 0;
            const current = new Date(formData.fromDate);
            const end = new Date(formData.toDate);

            // Reset time to start of day
            current.setHours(0, 0, 0, 0);
            end.setHours(0, 0, 0, 0);

            while (current <= end) {
                const dayOfWeek = current.getDay();
                // 0 = Sunday, 6 = Saturday
                if (dayOfWeek !== 0 && dayOfWeek !== 6) {
                    count++;
                }
                current.setDate(current.getDate() + 1);
            }

            return count;
        }
        return 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        //Validation
        if (!formData.leaveTypeId || !formData.fromDate || !formData.toDate || !formData.reason) {
            setError('All fields are required!');
            setLoading(false);
            return;
        }

        //Date Validation
        const from = new Date(formData.fromDate);
        const to = new Date(formData.toDate);

        if (to < from) {
            setError('End date cannot be before start date!');
            setLoading(false);
            return;
        }

        if (formData.reason.length < 10) {
            setError('Please provide a detailed reason (at least 10 characters)');
            setLoading(false);
            return;
        }

        const result = await applyLeave(formData);
        if (result.success) {
            setSuccess(true);
            setTimeout(() => {
                navigate('/employee/leave-history');
            }, 2000);
        } else {
            setError(result.message);
        }

        setLoading(false);
    }

    if (success) {
        return (
            <div className="bg-white shadow rounded-lg p-6">
                <div className="text-center py-8">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckLine color='green' size={48} />
                    </div>
                    <h3 className="text-2xl font-bold text-green-600 mb-2">Leave Applied Successfully!</h3>
                    <p className="text-gray-600 mb-4">Your manager will review your request</p>
                    <p className="text-sm text-gray-500">Redirecting to leave history...</p>
                </div>
            </div>
        );
    }

    if (loadingTypes) {
        return (
            <div className="bg-white shadow rounded-lg p-6">
                <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <div className="text-gray-600">Loading leave types...</div>
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="max-w-4xl mx-auto">
                <div className="rounded-lg shadow-lg">
                    <div className="p-6 border-b border-gray-200 bg-white bg-opacity-70">
                        <h2 className="text-3xl font-bold text-gray-800">Apply for Leave</h2>
                        <p className="text-sm text-gray-600 mt-1">
                            Submit your leave request for manager approval
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="p-6 space-y-6">
                        {error && (
                            <div className="p-4 bg-red-50 border-l-4 border-red-500 rounded-lg shadow-sm">
                                <p className="text-sm text-red-700 font-medium">{error}</p>
                            </div>
                        )}

                        {/* Leave Type - Dynamic with Colors */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-3">
                                Select Leave Type <span className="text-red-500">*</span>
                            </label>
                            <div className={`grid gap-4 ${
                                leaveTypes.length <= 3 
                                    ? 'grid-cols-3' 
                                    : leaveTypes.length <= 4 
                                    ? 'grid-cols-2 md:grid-cols-4' 
                                    : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
                            }`}>
                                {leaveTypes.map((type, index) => {
                                    const colors = colorPalette[index % colorPalette.length];
                                    const isSelected = formData.leaveTypeId === type.id;

                                    return (
                                        <button
                                            key={type.id}
                                            type="button"
                                            onClick={() => setFormData({ ...formData, leaveTypeId: type.id })}
                                            className={`relative p-5 border-2 rounded-xl text-center transition-all duration-200 transform hover:scale-105 hover:shadow-lg ${
                                                isSelected
                                                    ? `${colors.border} ${colors.selectedBg} shadow-md scale-105`
                                                    : `border-gray-200 ${colors.bg} ${colors.hoverBorder}`
                                            }`}
                                        >
                                            
                                            
                                            <div className={`text-sm font-bold mb-1 ${colors.text}`}>
                                                {type.name}
                                            </div>
                                            <div className="text-xs text-gray-500 font-medium">
                                                {type.available} days available
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Date */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    From Date <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    name="fromDate"
                                    value={formData.fromDate}
                                    onChange={handleChange}
                                    min={today}
                                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    To Date <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    name="toDate"
                                    value={formData.toDate}
                                    onChange={handleChange}
                                    min={formData.fromDate || today}
                                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                                    required
                                />
                            </div>
                        </div>

                        {/* Days Calculation */}
                        {formData.fromDate && formData.toDate && (
                            <div className="p-5 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                                            <Calendar className="text-blue-600" size={20} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-600">Total Business Days</p>
                                            <p className="text-2xl font-bold text-blue-900">{calculateBusinessDays()} days</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Reason */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Reason<span className="text-red-500">*</span>
                            </label>
                            <textarea
                                name="reason"
                                value={formData.reason}
                                onChange={handleChange}
                                rows="5"
                                required
                                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all resize-none"
                                placeholder="Please provide a detailed reason for your leave..."
                            ></textarea>
                            <div className="flex items-center justify-between mt-2">
                                <p className="text-xs text-gray-500">
                                    Minimum 10 characters required
                                </p>
                                <p className={`text-xs font-medium ${
                                    formData.reason.length >= 10 ? 'text-green-600' : 'text-gray-400'
                                }`}>
                                    {formData.reason.length} / 10
                                </p>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-col sm:flex-row pt-4 gap-4">
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg py-3 px-6 hover:from-blue-700 hover:to-indigo-700 transition duration-200 font-semibold shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transform hover:-translate-y-0.5"
                            >
                                {loading ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        Submitting...
                                    </span>
                                ) : (
                                    'Submit Leave Request'
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate('/employee')}
                                className="flex-1 bg-gray-200 text-gray-700 py-3 px-6 rounded-lg hover:bg-gray-300 transition duration-200 font-semibold shadow-sm hover:shadow-md"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </>
    )
}
export default ApplyLeave;