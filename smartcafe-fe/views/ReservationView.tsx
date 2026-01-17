import React, { useState } from 'react';
import { useAppContext, useToast } from '../App';
import { Reservation, ReservationStatus } from '../types';
import { api } from '../services/api';
import { Calendar, Plus, Phone, Clock, Grid, User, Save, X, Search, CheckCircle, XCircle, PlayCircle, Filter } from 'lucide-react';

export const ReservationView: React.FC = () => {
    const { state, dispatch } = useAppContext();
    const { showToast } = useToast();

    const [isResModalOpen, setIsResModalOpen] = useState(false);
    const [filterStatus, setFilterStatus] = useState<ReservationStatus | 'ALL'>('ALL');
    const [newReservation, setNewReservation] = useState<Partial<Reservation>>({
        customerName: '', phone: '', peopleCount: 2, time: Date.now()
    });

    const handleAddReservation = async () => {
        if (!newReservation.customerName || !newReservation.phone) {
            showToast('Vui lòng nhập tên và SĐT', 'error');
            return;
        }
        const res: Reservation = {
            id: `res_${Date.now()}`,
            customerName: newReservation.customerName!,
            phone: newReservation.phone!,
            time: newReservation.time || Date.now(),
            peopleCount: newReservation.peopleCount || 2,
            tableId: newReservation.tableId,
            status: ReservationStatus.PENDING,
            note: newReservation.note
        };
        try {
            const result = await api.createReservation(res);
            dispatch({ type: 'ADD_RESERVATION', payload: result });
            showToast('Đã tạo lịch đặt bàn', 'success');
            setIsResModalOpen(false);
            setNewReservation({ customerName: '', phone: '', peopleCount: 2, time: Date.now() });
        } catch (error: any) {
            showToast(error.message || 'Lỗi khi tạo đặt bàn', 'error');
        }
    };

    const updateResStatus = async (id: string, status: ReservationStatus) => {
        try {
            await api.updateReservation(id, { status });
            dispatch({ type: 'UPDATE_RESERVATION_STATUS', payload: { id, status } });
            showToast(`Đã cập nhật trạng thái: ${status}`, 'success');
        } catch (error: any) {
            showToast(error.message || 'Lỗi khi cập nhật', 'error');
        }
    };

    const filteredReservations = state.reservations
        .filter(r => filterStatus === 'ALL' || r.status === filterStatus)
        .sort((a, b) => b.time - a.time);

    return (
        <div className="h-full bg-[#fdfcfb] p-8 flex flex-col font-sans">
            <header className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                        <div className="p-2 bg-purple-100 rounded-xl">
                            <Calendar className="text-purple-600" size={32} />
                        </div>
                        Quản Lý Đặt Bàn
                    </h1>
                    <p className="text-gray-500 mt-1 ml-14">Theo dõi và sắp xếp lịch hẹn của khách hàng</p>
                </div>
                <button
                    onClick={() => setIsResModalOpen(true)}
                    className="bg-purple-600 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-purple-200 flex items-center gap-2 hover:bg-purple-700 transition active:scale-95"
                >
                    <Plus size={20} /> Đặt bàn mới
                </button>
            </header>

            {/* Filter Tabs */}
            <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
                {['ALL', 'PENDING', 'CONFIRMED', 'ARRIVED', 'CANCELLED'].map((status) => (
                    <button
                        key={status}
                        onClick={() => setFilterStatus(status as any)}
                        className={`px-4 py-2 rounded-xl font-medium text-sm transition-all border
                    ${filterStatus === status
                                ? 'bg-gray-800 text-white border-gray-800'
                                : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}
                `}
                    >
                        {status === 'ALL' ? 'Tất cả' : status}
                    </button>
                ))}
            </div>

            {/* Content */}
            <div className="flex-1 bg-white rounded-[32px] shadow-sm border border-gray-100 overflow-hidden flex flex-col">
                {filteredReservations.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                        <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                            <Calendar size={40} className="opacity-30" />
                        </div>
                        <p className="text-lg font-medium">Không tìm thấy lịch đặt nào</p>
                        <p className="text-sm">Hãy thử thay đổi bộ lọc hoặc tạo lịch mới</p>
                    </div>
                ) : (
                    <div className="overflow-y-auto p-6">
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                            {filteredReservations.map(res => (
                                <div key={res.id} className="group relative bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-md transition-all hover:border-purple-100">
                                    <div className="absolute top-5 right-5">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider
                                      ${res.status === ReservationStatus.PENDING ? 'bg-yellow-100 text-yellow-800' : ''}
                                      ${res.status === ReservationStatus.CONFIRMED ? 'bg-blue-100 text-blue-800' : ''}
                                      ${res.status === ReservationStatus.ARRIVED ? 'bg-green-100 text-green-800' : ''}
                                      ${res.status === ReservationStatus.CANCELLED ? 'bg-red-100 text-red-800' : ''}
                                  `}>
                                            {res.status}
                                        </span>
                                    </div>

                                    <div className="flex items-start gap-5">
                                        <div className="flex flex-col items-center gap-1 bg-gray-50 p-3 rounded-xl min-w-[80px]">
                                            <span className="text-2xl font-bold text-gray-800">{new Date(res.time).getDate()}</span>
                                            <span className="text-xs font-bold text-gray-500 uppercase">Thg {new Date(res.time).getMonth() + 1}</span>
                                            <div className="w-full h-[1px] bg-gray-200 my-1"></div>
                                            <span className="text-sm font-mono font-bold text-purple-600">
                                                {new Date(res.time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>

                                        <div className="flex-1">
                                            <h3 className="text-xl font-bold text-gray-800 mb-1">{res.customerName}</h3>
                                            <div className="flex flex-wrap gap-4 text-sm text-gray-500 mb-3">
                                                <div className="flex items-center gap-1.5">
                                                    <Phone size={14} /> {res.phone}
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <User size={14} /> {res.peopleCount} Khách
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <Grid size={14} />
                                                    {res.tableId
                                                        ? <span className="font-bold text-gray-700">{state.tables.find(t => t.id === res.tableId)?.name}</span>
                                                        : <span className="italic text-orange-500">Chưa xếp bàn</span>}
                                                </div>
                                            </div>
                                            {res.note && (
                                                <div className="bg-orange-50 text-orange-800 p-2 rounded-lg text-sm italic mb-4 border border-orange-100">
                                                    Note: "{res.note}"
                                                </div>
                                            )}

                                            {/* Actions */}
                                            <div className="flex gap-2 pt-2 border-t border-gray-50">
                                                {res.status === ReservationStatus.PENDING && (
                                                    <button onClick={() => updateResStatus(res.id, ReservationStatus.CONFIRMED)} className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-sm font-bold hover:bg-blue-100 transition">
                                                        <CheckCircle size={14} /> Xác nhận
                                                    </button>
                                                )}
                                                {res.status === ReservationStatus.CONFIRMED && (
                                                    <button onClick={() => updateResStatus(res.id, ReservationStatus.ARRIVED)} className="flex items-center gap-1 px-3 py-1.5 bg-green-50 text-green-600 rounded-lg text-sm font-bold hover:bg-green-100 transition">
                                                        <PlayCircle size={14} /> Đã đến
                                                    </button>
                                                )}
                                                {(res.status === ReservationStatus.PENDING || res.status === ReservationStatus.CONFIRMED) && (
                                                    <button onClick={() => updateResStatus(res.id, ReservationStatus.CANCELLED)} className="flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-sm font-bold hover:bg-red-100 transition ml-auto">
                                                        <XCircle size={14} /> Hủy
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Reservation Modal */}
            {isResModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-[32px] w-full max-w-lg p-8 shadow-2xl animate-in zoom-in-95">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h3 className="text-2xl font-bold text-gray-800">Đặt bàn mới</h3>
                                <p className="text-sm text-gray-500">Nhập thông tin khách hàng</p>
                            </div>
                            <button onClick={() => setIsResModalOpen(false)} className="p-2 bg-gray-50 rounded-full hover:bg-gray-100 transition"><X size={24} /></button>
                        </div>

                        <div className="space-y-5">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1.5 ml-1">Tên khách hàng</label>
                                <div className="relative">
                                    <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input
                                        value={newReservation.customerName}
                                        onChange={(e) => setNewReservation(prev => ({ ...prev, customerName: e.target.value }))}
                                        className="w-full p-3 pl-11 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 transition"
                                        placeholder="VD: Anh Nam"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5 ml-1">Số điện thoại</label>
                                    <div className="relative">
                                        <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                        <input
                                            value={newReservation.phone}
                                            onChange={(e) => setNewReservation(prev => ({ ...prev, phone: e.target.value }))}
                                            className="w-full p-3 pl-11 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 transition"
                                            placeholder="09..."
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5 ml-1">Số người</label>
                                    <input
                                        type="number"
                                        value={newReservation.peopleCount}
                                        onChange={(e) => setNewReservation(prev => ({ ...prev, peopleCount: Number(e.target.value) }))}
                                        className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 transition text-center font-bold"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1.5 ml-1">Thời gian</label>
                                <input
                                    type="datetime-local"
                                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 transition"
                                    onChange={(e) => setNewReservation(prev => ({ ...prev, time: new Date(e.target.value).getTime() }))}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1.5 ml-1">Chọn bàn (Tùy chọn)</label>
                                <div className="relative">
                                    <Grid size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <select
                                        value={newReservation.tableId || ''}
                                        onChange={(e) => setNewReservation(prev => ({ ...prev, tableId: e.target.value }))}
                                        className="w-full p-3 pl-11 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 transition appearance-none"
                                    >
                                        <option value="">-- Sắp xếp sau --</option>
                                        {state.tables.map(t => (
                                            <option key={t.id} value={t.id}>{t.name} ({t.floor})</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1.5 ml-1">Ghi chú</label>
                                <textarea
                                    value={newReservation.note || ''}
                                    onChange={(e) => setNewReservation(prev => ({ ...prev, note: e.target.value }))}
                                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 transition"
                                    rows={3}
                                    placeholder="Khách muốn ngồi gần cửa sổ..."
                                />
                            </div>
                        </div>

                        <button
                            onClick={handleAddReservation}
                            className="w-full mt-8 bg-purple-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-purple-700 shadow-lg shadow-purple-200 flex items-center justify-center gap-2 transition active:scale-95"
                        >
                            <Save size={20} /> Lưu lịch đặt
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
