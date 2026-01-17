
import React, { useState, useMemo } from 'react';
import { useAppContext, useToast } from '../../App';
import { Staff, Role, PermissionKey, TimeLog } from '../../types';
import { SYSTEM_PERMISSIONS } from '../../constants';
import { api } from '../../services/api';
import { UserCog, Shield, Plus, Edit2, Trash2, CheckSquare, Square, X, Calendar, Clock, DollarSign, Award, ChevronRight, Save, History, Briefcase } from 'lucide-react';

export const StaffTab: React.FC<{ subTab: 'STAFF' | 'ROLES' }> = ({ subTab }) => {
    const { state, dispatch } = useAppContext();
    const { showToast } = useToast();

    // STATES
    const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
    const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
    const [staffDetailView, setStaffDetailView] = useState<'INFO' | 'HISTORY'>('INFO');
    const [isSaving, setIsSaving] = useState(false);

    const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<Partial<Role> | null>(null);

    // LOG EDITING STATE
    const [editingLog, setEditingLog] = useState<Partial<TimeLog> | null>(null);

    // --- HELPERS ---
    const currentMonthLogs = useMemo(() => {
        if (!selectedStaff) return [];
        const now = new Date();
        // Simple filter for current month/all time for demo
        return state.timeLogs
            .filter(l => l.staffId === selectedStaff.id)
            .sort((a, b) => b.date - a.date);
    }, [state.timeLogs, selectedStaff]);

    const staffStats = useMemo(() => {
        if (!selectedStaff) return { days: 0, hours: 0, salary: 0 };

        const distinctDays = new Set(currentMonthLogs.map(l => new Date(l.date).toDateString())).size;
        let totalHours = 0;
        let totalAdjustment = 0;

        currentMonthLogs.forEach(l => {
            if (l.checkOut) {
                totalHours += (l.checkOut - l.checkIn) / 3600000;
            }
            if (l.adjustment) totalAdjustment += l.adjustment;
        });

        const estimatedSalary = (totalHours * selectedStaff.hourlyRate) + totalAdjustment;

        return { days: distinctDays, hours: totalHours, salary: estimatedSalary };
    }, [currentMonthLogs, selectedStaff]);

    // --- HANDLERS: STAFF CRUD ---

    const handleOpenStaffModal = (staff?: Staff) => {
        if (staff) {
            setSelectedStaff(staff);
            setStaffDetailView('INFO');
        } else {
            // New Staff Mode
            setSelectedStaff({
                id: '',
                name: '',
                phone: '',
                pinCode: '',
                roleId: state.roles[0]?.id || '',
                hourlyRate: 20000,
                isActive: true
            } as Staff);
            setStaffDetailView('INFO');
        }
        setIsStaffModalOpen(true);
    };

    const handleSaveStaffInfo = async () => {
        if (!selectedStaff?.name || !selectedStaff?.pinCode) {
            showToast("Vui lòng điền tên và mã PIN", "error");
            return;
        }

        setIsSaving(true);
        try {
            if (selectedStaff.id) {
                await api.updateStaff(selectedStaff.id, selectedStaff);
                dispatch({ type: 'UPDATE_STAFF', payload: selectedStaff });
                showToast('Đã cập nhật thông tin nhân viên', 'success');
            } else {
                const result = await api.createStaff(selectedStaff);
                dispatch({ type: 'ADD_STAFF', payload: result });
                showToast('Đã thêm nhân viên mới', 'success');
                setIsStaffModalOpen(false);
            }
        } catch (error: any) {
            showToast(error.message || 'Lỗi khi lưu nhân viên', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteStaff = async (id: string) => {
        if (confirm('Xóa nhân viên này? Dữ liệu chấm công sẽ được giữ lại.')) {
            try {
                await api.deleteStaff(id);
                dispatch({ type: 'DELETE_STAFF', payload: id });
                setIsStaffModalOpen(false);
                showToast('Đã xóa nhân viên', 'success');
            } catch (error: any) {
                showToast(error.message || 'Lỗi khi xóa nhân viên', 'error');
            }
        }
    };

    // --- HANDLERS: LOG EDITING ---

    const handleEditLog = (log: TimeLog) => {
        setEditingLog({ ...log });
    };

    const handleSaveLog = () => {
        if (!editingLog || !editingLog.id) return;

        // Validation can go here
        dispatch({ type: 'UPDATE_TIME_LOG', payload: editingLog as TimeLog });
        showToast('Đã cập nhật giờ công', 'success');
        setEditingLog(null);
    };

    // --- HANDLERS: ROLE CRUD ---
    const handleSaveRole = async () => {
        if (!editingRole?.name) return;
        setIsSaving(true);
        try {
            if (editingRole.id) {
                // TODO: Add updateRole API when backend supports it
                dispatch({ type: 'UPDATE_ROLE', payload: editingRole as Role });
            } else {
                const result = await api.createRole(editingRole);
                dispatch({ type: 'ADD_ROLE', payload: result });
            }
            setIsRoleModalOpen(false);
            setEditingRole(null);
            showToast('Đã lưu vai trò', 'success');
        } catch (error: any) {
            showToast(error.message || 'Lỗi khi lưu vai trò', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const togglePermission = (key: PermissionKey) => {
        setEditingRole(prev => {
            if (!prev) return null;
            const current = prev.permissions || [];
            return { ...prev, permissions: current.includes(key) ? current.filter(k => k !== key) : [...current, key] };
        });
    };

    // --- RENDER: STAFF LIST ---
    if (subTab === 'STAFF') {
        return (
            <div className="h-full flex flex-col animate-in fade-in">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">Danh sách nhân viên</h2>
                    <button onClick={() => handleOpenStaffModal()} className="bg-primary-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-primary-700 transition shadow-lg shadow-primary-200">
                        <Plus size={20} /> Thêm nhân viên
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-10">
                    {state.staff.map(s => (
                        <div
                            key={s.id}
                            onClick={() => handleOpenStaffModal(s)}
                            className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer group relative overflow-hidden"
                        >
                            <div className="absolute top-0 left-0 w-1 h-full bg-primary-500"></div>
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 font-bold text-xl group-hover:bg-primary-100 group-hover:text-primary-600 transition-colors">
                                    {s.avatar ? <img src={s.avatar} className="w-full h-full object-cover rounded-full" /> : s.name.charAt(0)}
                                </div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-start">
                                        <h3 className="font-bold text-lg text-gray-800 group-hover:text-primary-700 transition-colors">{s.name}</h3>
                                        <span className="bg-gray-100 px-2 py-1 rounded text-[10px] font-bold uppercase text-gray-600 border border-gray-200">
                                            {state.roles.find(r => r.id === s.roleId)?.name}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-500 mt-1">{s.phone}</p>
                                    <div className="mt-3 flex items-center gap-4 text-sm font-medium text-gray-600">
                                        <span className="flex items-center gap-1"><DollarSign size={14} /> {s.hourlyRate.toLocaleString()}đ/h</span>
                                        {/* Mock status indicator */}
                                        <span className="flex items-center gap-1 text-green-600"><div className="w-2 h-2 bg-green-500 rounded-full"></div> Active</span>
                                    </div>
                                </div>
                                <ChevronRight className="text-gray-300 group-hover:text-primary-500 self-center" />
                            </div>
                        </div>
                    ))}
                </div>

                {/* STAFF DETAIL MODAL */}
                {isStaffModalOpen && selectedStaff && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                        <div className="bg-white rounded-[32px] w-full max-w-4xl h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95">
                            {/* Header */}
                            <div className="bg-gray-50 border-b border-gray-200 p-6 flex justify-between items-start shrink-0">
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-2xl font-bold text-primary-600 shadow-sm border border-gray-100">
                                        {selectedStaff.name.charAt(0)}
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                                            {selectedStaff.name || 'Nhân viên mới'}
                                            {selectedStaff.id && <span className="text-sm font-normal text-gray-400 bg-gray-200 px-2 py-0.5 rounded">ID: {selectedStaff.id}</span>}
                                        </h2>
                                        <p className="text-gray-500">{state.roles.find(r => r.id === selectedStaff.roleId)?.name || 'Chưa phân quyền'}</p>
                                    </div>
                                </div>
                                <button onClick={() => setIsStaffModalOpen(false)} className="p-2 bg-white rounded-full text-gray-500 hover:bg-gray-200 border border-gray-200"><X size={24} /></button>
                            </div>

                            {/* Stats Bar (Only for existing staff) */}
                            {selectedStaff.id && (
                                <div className="grid grid-cols-3 divide-x divide-gray-100 border-b border-gray-200 bg-white shrink-0">
                                    <div className="p-4 text-center">
                                        <p className="text-xs text-gray-500 font-bold uppercase mb-1">Số ngày làm (Tháng này)</p>
                                        <p className="text-2xl font-bold text-gray-800">{staffStats.days} ngày</p>
                                    </div>
                                    <div className="p-4 text-center">
                                        <p className="text-xs text-gray-500 font-bold uppercase mb-1">Tổng giờ công</p>
                                        <p className="text-2xl font-bold text-blue-600">{staffStats.hours.toFixed(1)}h</p>
                                    </div>
                                    <div className="p-4 text-center">
                                        <p className="text-xs text-gray-500 font-bold uppercase mb-1">Lương ước tính</p>
                                        <p className="text-2xl font-bold text-green-600">{staffStats.salary.toLocaleString()}đ</p>
                                    </div>
                                </div>
                            )}

                            {/* Tabs */}
                            <div className="flex border-b border-gray-200 px-6 shrink-0">
                                <button onClick={() => setStaffDetailView('INFO')} className={`py-4 px-2 mr-6 font-bold border-b-2 transition-colors flex items-center gap-2 ${staffDetailView === 'INFO' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}>
                                    <UserCog size={18} /> Thông tin cá nhân
                                </button>
                                {selectedStaff.id && (
                                    <button onClick={() => setStaffDetailView('HISTORY')} className={`py-4 px-2 font-bold border-b-2 transition-colors flex items-center gap-2 ${staffDetailView === 'HISTORY' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}>
                                        <History size={18} /> Lịch sử chấm công
                                    </button>
                                )}
                            </div>

                            {/* Content */}
                            <div className="flex-1 overflow-y-auto p-6 bg-gray-50/50">

                                {/* --- INFO TAB --- */}
                                {staffDetailView === 'INFO' && (
                                    <div className="space-y-6 max-w-2xl mx-auto">
                                        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                                            <h3 className="font-bold text-lg text-gray-800 mb-4">Thông tin cơ bản</h3>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">Họ và tên</label>
                                                    <input
                                                        value={selectedStaff.name}
                                                        onChange={e => setSelectedStaff({ ...selectedStaff, name: e.target.value })}
                                                        className="w-full p-2 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
                                                    <input
                                                        value={selectedStaff.phone}
                                                        onChange={e => setSelectedStaff({ ...selectedStaff, phone: e.target.value })}
                                                        className="w-full p-2 border rounded-lg"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                                            <h3 className="font-bold text-lg text-gray-800 mb-4">Công việc & Lương</h3>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">Vai trò</label>
                                                    <select
                                                        value={selectedStaff.roleId}
                                                        onChange={e => setSelectedStaff({ ...selectedStaff, roleId: e.target.value })}
                                                        className="w-full p-2 border rounded-lg bg-white"
                                                    >
                                                        {state.roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">Lương theo giờ</label>
                                                    <div className="relative">
                                                        <input
                                                            type="number"
                                                            value={selectedStaff.hourlyRate}
                                                            onChange={e => setSelectedStaff({ ...selectedStaff, hourlyRate: Number(e.target.value) })}
                                                            className="w-full p-2 pr-8 border rounded-lg"
                                                        />
                                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">đ</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                                            <h3 className="font-bold text-lg text-gray-800 mb-4">Bảo mật</h3>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Mã PIN đăng nhập (4 số)</label>
                                                <input
                                                    value={selectedStaff.pinCode}
                                                    onChange={e => setSelectedStaff({ ...selectedStaff, pinCode: e.target.value })}
                                                    className="w-full p-2 border rounded-lg tracking-widest font-mono"
                                                    maxLength={4}
                                                />
                                            </div>
                                        </div>

                                        <div className="flex gap-4 pt-4">
                                            {selectedStaff.id && (
                                                <button
                                                    onClick={() => handleDeleteStaff(selectedStaff.id)}
                                                    className="px-6 py-3 border border-red-200 text-red-600 font-bold rounded-xl hover:bg-red-50"
                                                >
                                                    Xóa nhân viên
                                                </button>
                                            )}
                                            <button
                                                onClick={handleSaveStaffInfo}
                                                className="flex-1 bg-primary-600 text-white font-bold py-3 rounded-xl hover:bg-primary-700 shadow-lg shadow-primary-200"
                                            >
                                                <Save size={18} className="inline mr-2" /> Lưu thay đổi
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* --- HISTORY TAB --- */}
                                {staffDetailView === 'HISTORY' && (
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center mb-2">
                                            <h3 className="font-bold text-gray-700">Nhật ký hoạt động</h3>
                                            <div className="text-sm text-gray-500">Hiển thị tháng hiện tại</div>
                                        </div>

                                        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
                                            <table className="w-full text-left">
                                                <thead className="bg-gray-50 text-gray-500 text-sm border-b border-gray-200">
                                                    <tr>
                                                        <th className="p-4 font-medium">Ngày</th>
                                                        <th className="p-4 font-medium">Ca làm việc</th>
                                                        <th className="p-4 font-medium">Giờ công</th>
                                                        <th className="p-4 font-medium">Thưởng/Phạt</th>
                                                        <th className="p-4 font-medium text-right">Tác vụ</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-100">
                                                    {currentMonthLogs.length === 0 ? (
                                                        <tr><td colSpan={5} className="p-8 text-center text-gray-400">Chưa có dữ liệu chấm công</td></tr>
                                                    ) : (
                                                        currentMonthLogs.map(log => {
                                                            const hours = log.checkOut ? (log.checkOut - log.checkIn) / 3600000 : 0;
                                                            return (
                                                                <tr key={log.id} className="hover:bg-gray-50">
                                                                    <td className="p-4 font-bold text-gray-800">
                                                                        {new Date(log.date).toLocaleDateString('vi-VN')}
                                                                    </td>
                                                                    <td className="p-4">
                                                                        <div className="text-sm">
                                                                            <span className="text-green-700 font-mono">{new Date(log.checkIn).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                                                                            <span className="mx-1">-</span>
                                                                            <span className="text-red-600 font-mono">{log.checkOut ? new Date(log.checkOut).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '...'}</span>
                                                                        </div>
                                                                    </td>
                                                                    <td className="p-4">
                                                                        <span className={`font-bold ${hours >= 8 ? 'text-purple-600' : 'text-gray-700'}`}>{hours.toFixed(1)}h</span>
                                                                    </td>
                                                                    <td className="p-4">
                                                                        {log.adjustment ? (
                                                                            <span className={`text-sm font-bold ${log.adjustment > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                                                {log.adjustment > 0 ? '+' : ''}{log.adjustment.toLocaleString()}
                                                                            </span>
                                                                        ) : <span className="text-gray-300">-</span>}
                                                                        {log.note && <div className="text-xs text-gray-400 italic mt-1 max-w-[150px] truncate">{log.note}</div>}
                                                                    </td>
                                                                    <td className="p-4 text-right">
                                                                        <button onClick={() => handleEditLog(log)} className="p-2 text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100">
                                                                            <Edit2 size={16} />
                                                                        </button>
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* LOG EDIT MODAL */}
                {editingLog && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
                        <div className="bg-white rounded-2xl w-full max-w-sm p-6 animate-in zoom-in-95">
                            <h3 className="font-bold text-lg mb-4 text-gray-800">Sửa giờ công / Thưởng phạt</h3>
                            <p className="text-sm text-gray-500 mb-4">Ngày: {new Date(editingLog.date!).toLocaleDateString('vi-VN')}</p>

                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-600 mb-1">Giờ vào</label>
                                        <input
                                            type="time"
                                            value={new Date(editingLog.checkIn!).toTimeString().slice(0, 5)}
                                            onChange={(e) => {
                                                const [h, m] = e.target.value.split(':').map(Number);
                                                const newTime = new Date(editingLog.date!);
                                                newTime.setHours(h, m);
                                                setEditingLog({ ...editingLog, checkIn: newTime.getTime() });
                                            }}
                                            className="w-full p-2 border rounded-lg bg-gray-50"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-600 mb-1">Giờ ra</label>
                                        <input
                                            type="time"
                                            value={editingLog.checkOut ? new Date(editingLog.checkOut).toTimeString().slice(0, 5) : ''}
                                            onChange={(e) => {
                                                const [h, m] = e.target.value.split(':').map(Number);
                                                const newTime = new Date(editingLog.date!);
                                                newTime.setHours(h, m);
                                                setEditingLog({ ...editingLog, checkOut: newTime.getTime() });
                                            }}
                                            className="w-full p-2 border rounded-lg bg-gray-50"
                                        />
                                    </div>
                                </div>

                                <div className="border-t border-gray-100 pt-4">
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Điều chỉnh lương (Thưởng/Phạt)</label>
                                    <div className="flex items-center gap-2 mb-2">
                                        <button
                                            onClick={() => setEditingLog({ ...editingLog, adjustment: (editingLog.adjustment || 0) + 50000 })}
                                            className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold hover:bg-green-200"
                                        >
                                            + Thưởng
                                        </button>
                                        <button
                                            onClick={() => setEditingLog({ ...editingLog, adjustment: (editingLog.adjustment || 0) - 50000 })}
                                            className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold hover:bg-red-200"
                                        >
                                            - Phạt
                                        </button>
                                    </div>
                                    <input
                                        type="number"
                                        value={editingLog.adjustment || 0}
                                        onChange={(e) => setEditingLog({ ...editingLog, adjustment: Number(e.target.value) })}
                                        className={`w-full p-2 border rounded-lg font-bold ${(editingLog.adjustment || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Ghi chú</label>
                                    <textarea
                                        value={editingLog.note || ''}
                                        onChange={(e) => setEditingLog({ ...editingLog, note: e.target.value })}
                                        className="w-full p-2 border rounded-lg text-sm"
                                        rows={2}
                                        placeholder="Lý do điều chỉnh..."
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-6">
                                <button onClick={() => setEditingLog(null)} className="px-4 py-2 text-gray-500 font-medium">Hủy</button>
                                <button onClick={handleSaveLog} className="px-6 py-2 bg-primary-600 text-white rounded-xl font-bold shadow-lg shadow-primary-200 hover:bg-primary-700">Lưu</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // ROLES VIEW (Kept largely the same but simplified for brevity in this context)
    return (
        <div className="h-full flex flex-col animate-in fade-in">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Phân quyền vai trò</h2>
                <button onClick={() => { setEditingRole({ permissions: [], color: 'bg-gray-100 text-gray-800' }); setIsRoleModalOpen(true); }} className="bg-purple-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2">
                    <Shield size={20} /> Thêm vai trò
                </button>
            </div>
            <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-2 gap-4">
                {state.roles.map(role => (
                    <div key={role.id} className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                        <div className="flex justify-between items-start mb-3">
                            <h3 className="font-bold text-lg flex items-center gap-2"><div className={`w-3 h-3 rounded-full ${role.color?.split(' ')[0].replace('text-', 'bg-') || 'bg-gray-400'}`}></div> {role.name}</h3>
                            <div className="flex gap-2">
                                <button onClick={() => { setEditingRole(role); setIsRoleModalOpen(true); }} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={16} /></button>
                                {!role.isSystem && <button onClick={() => { if (confirm('Xóa?')) dispatch({ type: 'DELETE_ROLE', payload: role.id }); }} className="p-1 text-red-600 hover:bg-red-50 rounded"><Trash2 size={16} /></button>}
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {role.permissions.map(p => <span key={p} className="px-2 py-1 bg-gray-50 border rounded text-xs text-gray-600">{p}</span>)}
                        </div>
                    </div>
                ))}
            </div>

            {isRoleModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
                        <h3 className="text-xl font-bold mb-4">{editingRole?.id ? 'Sửa vai trò' : 'Thêm vai trò'}</h3>
                        <div className="space-y-4">
                            <input value={editingRole?.name} onChange={e => setEditingRole({ ...editingRole, name: e.target.value })} placeholder="Tên vai trò" className="w-full p-2 border rounded" />
                            <input value={editingRole?.description} onChange={e => setEditingRole({ ...editingRole, description: e.target.value })} placeholder="Mô tả" className="w-full p-2 border rounded" />
                            <div className="border-t pt-4">
                                <p className="font-bold mb-2">Quyền hạn</p>
                                <div className="grid grid-cols-1 gap-2">
                                    {SYSTEM_PERMISSIONS.map(perm => (
                                        <div key={perm.key} onClick={() => togglePermission(perm.key)} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                                            {editingRole?.permissions?.includes(perm.key) ? <CheckSquare size={18} className="text-purple-600" /> : <Square size={18} className="text-gray-400" />}
                                            <div><div className="font-bold text-sm">{perm.label}</div><div className="text-xs text-gray-500">{perm.description}</div></div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 mt-6">
                            <button onClick={() => setIsRoleModalOpen(false)} className="px-4 py-2 text-gray-600">Hủy</button>
                            <button onClick={handleSaveRole} className="px-4 py-2 bg-purple-600 text-white rounded">Lưu</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
