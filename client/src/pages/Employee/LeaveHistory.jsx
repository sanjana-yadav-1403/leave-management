import { useState, useEffect } from "react";
import { getLeaveHistory } from "../../services/employeeService";
import { FileText, Calendar } from "lucide-react";

const LeaveHistory = () => {
    const [leaves, setLeaves] = useState([]);
    const [filter, setFilter] = useState('all');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchLeaveHistory();
    }, []);

    const fetchLeaveHistory = async () => {
        setLoading(true);
        const result = await getLeaveHistory();

        if (result.success) {
            setLeaves(result.data.leaves);
        } else {
            setError(result.message);
        }
        setLoading(false);
    };

    const filteredLeaves = leaves.filter(leave => {
        if (filter === 'all') return true;
        return leave.status === filter;
    });

    const getStatusColor = (status) => {
        switch (status) {
            case 'pending':
                return 'bg-yellow-100 text-yellow-800';
            case 'approved':
                return 'bg-green-100 text-green-800';
            case 'rejected':
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    if (loading) {
        return (
            <div className="bg-white rounded-lg shadow p-6">
                <div className="text-center py-8">
                    <div className="text-gray-600">Loading leave history...</div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-white rounded-lg shadow p-6">
                <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded">
                    {error}
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
                <div className="flex justify-between items-center mb-4">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800">Leave History</h2>
                        <p className="text-sm text-gray-600 mt-1">
                            Total: {leaves.length} {leaves.length === 1 ? 'application' : 'applications'}
                        </p>
                    </div>
                </div>

                {/* Filter buttons */}
                <div className="flex gap-2 flex-wrap">
                    <button
                        onClick={() => setFilter('all')}
                        className={`px-4 py-2 text-sm font-medium rounded-lg transition ${filter === 'all'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                    >
                        All ({leaves.length})
                    </button>
                    <button
                        onClick={() => setFilter('pending')}
                        className={`px-4 py-2 text-sm font-medium rounded-lg transition ${filter === 'pending'
                            ? 'bg-yellow-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                    >
                        Pending ({leaves.filter(l => l.status === 'pending').length})
                    </button>
                    <button
                        onClick={() => setFilter('approved')}
                        className={`px-4 py-2 text-sm font-medium rounded-lg transition ${filter === 'approved'
                            ? 'bg-green-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                    >
                        Approved ({leaves.filter(l => l.status === 'approved').length})
                    </button>
                    <button
                        onClick={() => setFilter('rejected')}
                        className={`px-4 py-2 text-sm font-medium rounded-lg transition ${filter === 'rejected'
                            ? 'bg-red-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                    >
                        Rejected ({leaves.filter(l => l.status === 'rejected').length})
                    </button>
                </div>
            </div>

            {filteredLeaves.length === 0 ? (
                <div className="p-8 text-center">
                    <FileText className="mx-auto mb-4" size={48} color="gray" />
                    <h3 className="text-lg font-medium text-gray-700 mb-2">No Leave Applications</h3>
                    <p className="text-gray-600">
                        {filter === 'all'
                            ? "You haven't applied for any leaves yet"
                            : `No ${filter} leave applications`}
                    </p>
                </div>
            ) : (
                <div className="divide-y divide-gray-200">
                    {filteredLeaves.map((leave) => (
                        <div key={leave.id} className="p-6 hover:bg-gray-50">
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <span className="text-2xl">
                                            <FileText color="blue" size={32} />
                                        </span>
                                        <div>
                                            <h3 className="text-lg font-semibold text-gray-800">
                                                {leave.leaveTypeName}
                                            </h3>
                                            <p className="text-sm text-gray-600 flex items-center gap-2">
                                                <Calendar size={16} />
                                                {new Date(leave.fromDate).toLocaleDateString('en-US', {
                                                    year: 'numeric',
                                                    month: 'short',
                                                    day: 'numeric'
                                                })} - {new Date(leave.toDate).toLocaleDateString('en-US', {
                                                    year: 'numeric',
                                                    month: 'short',
                                                    day: 'numeric'
                                                })}
                                                <span className="ml-2 font-medium">({leave.totalDays} days)</span>
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-3 space-y-2">
                                        <div>
                                            <p className="text-sm font-medium text-gray-700">Reason:</p>
                                            <p className="text-sm text-gray-600">{leave.reason}</p>
                                        </div>
                                        {leave.managerComment && (
                                            <div>
                                                <p className="text-sm font-medium text-gray-700">Manager Comment:</p>
                                                <p className="text-sm text-gray-600">{leave.managerComment}</p>
                                            </div>
                                        )}
                                        <div className="flex items-center gap-4 text-xs text-gray-500">
                                            <span>Applied: {new Date(leave.appliedAt).toLocaleDateString()}</span>
                                            {leave.reviewedAt && (
                                                <span>Reviewed: {new Date(leave.reviewedAt).toLocaleDateString()}</span>
                                            )}
                                            {leave.managerName && (
                                                <span>Manager: {leave.managerName}</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="ml-4">
                                    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(leave.status)}`}>
                                        {leave.status.toUpperCase()}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default LeaveHistory;