import {useState, useEffect} from "react";
import { getPendingLeaves, approveLeave, rejectLeave } from "../../services/managerService";
import {Calendar, CheckLine, Frown, Palmtree, Wallet} from "lucide-react";

const PendingLeaves = () => {

    const [leaves, setLeaves] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionLoading, setActionLoading] = useState(null);
    const [selectedLeave, setSelectedLeave] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [modalType, setModalType] = useState(''); // 'approve' or 'reject'
    const [comment, setComment] = useState('');

    useEffect(() => {
        fetchPendingLeaves();
    }, []);

    const fetchPendingLeaves = async () => {
        setLoading(true);
        const result = await getPendingLeaves();
        
        if (result.success) {
        setLeaves(result.data.leaves);
        } else {
        setError(result.message);
        }
        setLoading(false);
    };

    const openModal = (l, t) => {
        setSelectedLeave(l);
        setModalType(t);
        setShowModal(true);
        setComment('');
    }

    const closeModal = () => {
        setShowModal(false);
        setSelectedLeave(null);
        setComment('');
        setModalType('');
    }

    // const getLeaveTypeIcon = (type) => {
    //     switch (type) {
    //         case 'Casual Leave':
    //             return <Palmtree color="green"/>;
    //         case 'Sick Leave':
    //             return <Frown color="orange"/>
    //         case 'Earn Leave':
    //             return <Wallet color="brown"/>
    //         default:
    //             return <Calendar color="blue"/>
    //     }
    // }

    const handleApprove = async () => {
        if (!selectedLeave) return;
    
        setActionLoading(selectedLeave.id);
        const result = await approveLeave(selectedLeave.id, comment);
        if(result.success) {
            setLeaves(leaves.filter(l => l.id !== selectedLeave.id));
            closeModal();
            alert('Leave approved successfully!');
        }
        else {
            alert('Error: ' + result.message);
        }
        setActionLoading(null);
    }

    const handleReject = async () => {
        const result = await rejectLeave(selectedLeave.id, comment);
        if(result.success){
            setLeaves(leaves.filter(l => l.id !== selectedLeave.id));
            closeModal();
            alert('Leave rejected successfully!');
        }
        else{
            alert('Error: ' + result.message);
        }
        setActionLoading(null);
    }

    if (loading) {
        return (
        <div className="bg-white rounded-lg shadow p-6">
            <div className="text-center py-8">
            <div className="text-gray-600">Loading pending requests...</div>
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
        <>
        <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
                <div className="flex justify-between items-center">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800">Pending Leave Requests</h2>
                        <p className="text-sm text-gray-600 mt-1">{leaves.length} {leaves.length === 1 ? 'request' : 'requests'} awaiting your approval!</p>
                    </div>
                    <button
                        onClick={fetchPendingLeaves}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                    >
                        Refresh
                    </button>
                </div>
            </div>

            {leaves.length === 0 ? (
                <div className="p-8 text-center">
                    <CheckLine className="mx-auto text-green-600" size="36"/>
                    <h3 className="text-lg font-medium text-gray-700 mb-2">All Caught Up!</h3>
                    <p className="text-gray-600">No pending leave requests at the moment</p>
                </div>
            ) : (
                <div className="divide-y divide-gray-200">
                    {leaves.map((leave) => (
                        <div key={leave.id} className="p-6 hover:bg-gray-50">
                            <div className="flex justify-between items-start">
                                <div className="flex-1">
                                    {/* Employee Info */}
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="flex-shrink-0 h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                                            <span className="text-blue-600 font-semibold text-lg">{leave.employee.name.charAt(0).toUpperCase()}</span>
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-semibold text-gray-800">
                                                {leave.employee.name}
                                            </h3>
                                            <p className="text-sm text-gray-600">{leave.employee.email}</p>
                                        </div>
                                    </div>

                                    {/* Leave details */}
                                    <div className="ml-15 space-y-2">
                                        <div className="flex items-center gap-2">
                                            {/* <span className="text-xl">{getLeaveTypeIcon(leave.leaveType)}</span> */}
                                            <span className="font-medium text-gray-800">{leave.leaveTypeName}</span>
                                        </div>

                                        <div className="text-sm text-gray-600">
                                            <span className="font-medium">Duration:</span> {new Date(leave.fromDate).toLocaleDateString('en-US', {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric'
                                            })} - {new Date(leave.toDate).toLocaleDateString('en-US', {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric'
                                            })}
                                            <span className="ml-2 font-semibold text-gray-800">({leave.totalDays} days)</span>
                                        </div>

                                        <div>
                                            <p className="text-sm font-medium text-gray-700">Reason:</p>
                                            <p className="text-sm text-gray-600 mt-1">{leave.reason}</p>
                                        </div>

                                        {/* Current Balance */}
                                        {leave.employee.leaveBalances && leave.employee.leaveBalances.length > 0 && (
                                                <div className="flex flex-wrap gap-2 mt-3">
                                                    {leave.employee.leaveBalances.map((balance) => (
                                                        <span 
                                                            key={balance.leave_type_id}
                                                            className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded font-medium"
                                                        >
                                                            {balance.leave_type_name}: {balance.available}
                                                        </span>
                                                    ))}
                                                </div>
                                        )}

                                        <div className="text-xs text-gray-500 mt-2">
                                            Applied On: {new Date(leave.appliedAt).toLocaleDateString('en-US', {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            })}
                                        </div>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className="ml-4 flex flex-col gap-2">
                                    <button
                                        onClick={() => openModal(leave, 'approve')}
                                        disabled={actionLoading === leave.id}
                                        className="px-4 py-2 bg-green-200 text-green-600 rounded-lg hover:bg-green-400 hover:text-white transition duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                                    >Approve
                                    </button>
                                    <button
                                        onClick={() => openModal(leave, 'reject')}
                                        disabled={actionLoading === leave.id}
                                        className="px-4 py-2 bg-red-200 text-red-600 rounded-lg hover:bg-red-400 hover:text-white transition duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                                    >Reject
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>

        {/* Approval/Rejection modal */}
        {showModal && selectedLeave && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                    <div className={`p-6 border-b text-gray-200 ${
                        modalType === 'approve' ? 'bg-green-50' : 'bg-red-50'
                    }`}>
                        <h3 className={`text-xl font-bold ${
                            modalType === 'approve' ? 'text-green-800' : 'text-red-800'
                        }`}>
                            {modalType === 'approve' ? '✓ Approve Leave' : '✗ Reject Leave'}
                        </h3>
                    </div>

                    <div className="p-6 space-y-4">
                        <div>
                            <p className="text-sm text-gray-600 mb-2">
                                <span className="font-semibold">Employee: </span>{selectedLeave.employee.name}
                            </p>
                            <p className="text-sm text-gray-600 mb-2">
                                <span className="font-semibold">Leave Type: </span>{selectedLeave.leaveTypeName}
                            </p>
                            <p className="text-sm text-gray-600 mb-2">
                                <span className="font-semibold">Duration: </span>{selectedLeave.totalDays} days
                            </p>
                            <p className="text-sm text-gray-600 mb-2">
                                <span className="font-semibold">Reason: </span>{selectedLeave.reason}
                            </p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Comment (Optional)
                            </label>
                            <textarea
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                rows="3"
                                className="border border-gray-300 w-full px-4 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                placeholder={modalType === 'approve' 
                                ? "Add a comment for the employee..." 
                                : "Provide a reason for rejection..."}
                            ></textarea>
                        </div>
                    </div>

                    <div className="p-6 border-t border-gray-200 flex gap-3">
                        <button
                            onClick={modalType === 'approve' ? handleApprove : handleReject}
                            disabled={actionLoading === selectedLeave.id}
                            className={`flex-1 py-2 px-4 rounded-lg font-medium transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                            modalType === 'approve'
                                ? 'bg-green-600 text-white hover:bg-green-700'
                                : 'bg-red-600 text-white hover:bg-red-700'
                            }`}
                        >
                            {actionLoading === selectedLeave.id 
                            ? 'Processing...' 
                            : `Confirm ${modalType === 'approve' ? 'Approval' : 'Rejection'}`}
                        </button>
                        <button
                            onClick={closeModal}
                            disabled={actionLoading === selectedLeave.id}
                            className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 transition duration-200 font-medium disabled:opacity-50"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        )}
        </>
    )
}

export default PendingLeaves;