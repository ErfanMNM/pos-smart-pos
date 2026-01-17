
import React, { useState, useMemo } from 'react';
import { useAppContext, useToast } from '../../App';
import { Table, Customer, ShiftReport, TableStatus, OrderStatus, OrderType } from '../../types';
import { api } from '../../services/api';
import { LayoutDashboard, Users, Grid, ClipboardList, Plus, Edit2, Trash2, X, Clock, ShoppingBag, Utensils, ReceiptText, ChevronRight, Calendar, Search, Filter, ArrowLeft, Download, Ban, Info, Eye } from 'lucide-react';

export const BusinessTab: React.FC<{ subTab: 'DASHBOARD' | 'CUSTOMERS' | 'TABLES' | 'SHIFTS' }> = ({ subTab }) => {
    const { state, dispatch } = useAppContext();
    const { showToast } = useToast();

    // Internal views for Dashboard subTab
    const [dashboardMode, setDashboardMode] = useState<'SUMMARY' | 'ALL_ORDERS'>('SUMMARY');

    // Filter States for ALL_ORDERS
    const [filterDateStart, setFilterDateStart] = useState<string>(new Date().toISOString().split('T')[0]);
    const [filterDateEnd, setFilterDateEnd] = useState<string>(new Date().toISOString().split('T')[0]);
    const [filterStatus, setFilterStatus] = useState<string>('ALL');
    const [filterShiftId, setFilterShiftId] = useState<string>('ALL'); // New Shift Filter
    const [searchQuery, setSearchQuery] = useState<string>('');

    const [newFloorName, setNewFloorName] = useState('');
    const [newTableName, setNewTableName] = useState('');
    const [selectedFloor, setSelectedFloor] = useState(state.floors[0] || '');
    const [editingCustomer, setEditingCustomer] = useState<Partial<Customer> | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    // HANDLERS
    const handleAddFloor = async () => {
        if (!newFloorName) return;
        try {
            const result = await api.createFloor(newFloorName);
            dispatch({ type: 'ADD_FLOOR', payload: result.name || newFloorName });
            setNewFloorName('');
            showToast('Đã thêm tầng', 'success');
        } catch (error: any) {
            showToast(error.message || 'Lỗi khi thêm tầng', 'error');
        }
    };

    const handleAddTable = async () => {
        if (!newTableName) return;
        try {
            const result = await api.createTable({ name: newTableName, floorId: selectedFloor, status: 'AVAILABLE' });
            dispatch({ type: 'ADD_TABLE', payload: result });
            setNewTableName('');
            showToast('Đã thêm bàn', 'success');
        } catch (error: any) {
            showToast(error.message || 'Lỗi khi thêm bàn', 'error');
        }
    };

    const handleDeleteTable = async (id: string) => {
        if (confirm('Xóa bàn?')) {
            try {
                await api.deleteTable(id);
                dispatch({ type: 'DELETE_TABLE', payload: id });
                showToast('Đã xóa bàn', 'success');
            } catch (error: any) {
                showToast(error.message || 'Lỗi khi xóa bàn', 'error');
            }
        }
    };

    const handleSaveCustomer = async () => {
        if (!editingCustomer?.name) return;
        setIsSaving(true);
        try {
            if (editingCustomer.id) {
                await api.updateCustomer(editingCustomer.id, editingCustomer);
                dispatch({ type: 'UPDATE_CUSTOMER', payload: editingCustomer as Customer });
            } else {
                const result = await api.createCustomer({ ...editingCustomer, points: 0 });
                dispatch({ type: 'ADD_CUSTOMER', payload: result });
            }
            setEditingCustomer(null);
            showToast('Đã lưu khách hàng', 'success');
        } catch (error: any) {
            showToast(error.message || 'Lỗi khi lưu khách hàng', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const getStatusStyle = (status: OrderStatus) => {
        switch (status) {
            case OrderStatus.COMPLETED: return 'bg-green-100 text-green-700 border-green-200';
            case OrderStatus.PENDING: return 'bg-yellow-100 text-yellow-700 border-yellow-200';
            case OrderStatus.READY: return 'bg-blue-100 text-blue-700 border-blue-200';
            case OrderStatus.CANCELLED: return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-gray-100 text-gray-700 border-gray-200';
        }
    };

    // Logic lọc đơn hàng
    const filteredOrders = useMemo(() => {
        const start = new Date(filterDateStart).setHours(0, 0, 0, 0);
        const end = new Date(filterDateEnd).setHours(23, 59, 59, 999);

        return state.orders.filter(order => {
            // If a shift filter is applied, ignore date range logic and filter strictly by shift ID
            if (filterShiftId !== 'ALL') {
                const matchesShift = order.shiftId === filterShiftId;
                const matchesStatus = filterStatus === 'ALL' || order.status === filterStatus;
                const matchesSearch = order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    order.items.some(i => i.name.toLowerCase().includes(searchQuery.toLowerCase()));
                return matchesShift && matchesStatus && matchesSearch;
            }

            // Otherwise use Date Range logic
            const matchesDate = order.timestamp >= start && order.timestamp <= end;
            const matchesStatus = filterStatus === 'ALL' || order.status === filterStatus;
            const matchesSearch = order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                order.items.some(i => i.name.toLowerCase().includes(searchQuery.toLowerCase()));
            return matchesDate && matchesStatus && matchesSearch;
        }).sort((a, b) => b.timestamp - a.timestamp);
    }, [state.orders, filterDateStart, filterDateEnd, filterStatus, searchQuery, filterShiftId]);

    // Handle viewing specific shift orders
    const handleViewShiftOrders = (shiftId: string) => {
        setDashboardMode('ALL_ORDERS');
        setFilterShiftId(shiftId);
    };

    if (subTab === 'DASHBOARD') {
        if (dashboardMode === 'ALL_ORDERS') {
            return (
                <div className="flex flex-col h-full gap-4 animate-in fade-in slide-in-from-right-4 p-2">
                    {/* Header Filters */}
                    <div className="bg-white p-6 rounded-[32px] shadow-sm border border-gray-100">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => { setDashboardMode('SUMMARY'); setFilterShiftId('ALL'); }}
                                    className="p-2 hover:bg-gray-100 rounded-full transition text-gray-500"
                                >
                                    <ArrowLeft size={24} />
                                </button>
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-800">Lịch sử đơn hàng</h2>
                                    <p className="text-sm text-gray-500">
                                        {filterShiftId !== 'ALL' ? 'Đang xem đơn hàng theo Ca cụ thể' : 'Quản lý và tra cứu toàn bộ hóa đơn'}
                                    </p>
                                </div>
                            </div>
                            <button className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-gray-50 text-sm shadow-sm transition-all">
                                <Download size={18} /> Xuất Excel
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                            {filterShiftId === 'ALL' && (
                                <>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Từ ngày</label>
                                        <div className="relative">
                                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                            <input
                                                type="date"
                                                value={filterDateStart}
                                                onChange={(e) => setFilterDateStart(e.target.value)}
                                                className="w-full pl-10 p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary-500"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Đến ngày</label>
                                        <div className="relative">
                                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                            <input
                                                type="date"
                                                value={filterDateEnd}
                                                onChange={(e) => setFilterDateEnd(e.target.value)}
                                                className="w-full pl-10 p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary-500"
                                            />
                                        </div>
                                    </div>
                                </>
                            )}

                            <div className={`space-y-1 ${filterShiftId !== 'ALL' ? 'md:col-span-2' : ''}`}>
                                <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Lọc theo Ca</label>
                                <div className="relative">
                                    <ClipboardList className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                    <select
                                        value={filterShiftId}
                                        onChange={(e) => setFilterShiftId(e.target.value)}
                                        className="w-full pl-10 p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-primary-500 appearance-none cursor-pointer"
                                    >
                                        <option value="ALL">-- Tất cả thời gian --</option>
                                        {state.shiftHistory.slice().reverse().map(shift => (
                                            <option key={shift.id} value={shift.id}>
                                                {new Date(shift.endTime).toLocaleString('vi-VN')} - {shift.staffName}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Trạng thái</label>
                                <div className="relative">
                                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                    <select
                                        value={filterStatus}
                                        onChange={(e) => setFilterStatus(e.target.value)}
                                        className="w-full pl-10 p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-primary-500 appearance-none cursor-pointer"
                                    >
                                        <option value="ALL">Tất cả trạng thái</option>
                                        <option value={OrderStatus.COMPLETED}>Đã hoàn tất</option>
                                        <option value={OrderStatus.CANCELLED}>Đã hủy</option>
                                        <option value={OrderStatus.PENDING}>Đang chờ</option>
                                        <option value={OrderStatus.READY}>Sẵn sàng</option>
                                    </select>
                                </div>
                            </div>

                            <div className={`space-y-1 ${filterShiftId !== 'ALL' ? 'md:col-span-2' : ''}`}>
                                <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Tìm kiếm</label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                    <input
                                        placeholder="Mã đơn, tên món..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full pl-10 p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-primary-500"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Orders Table */}
                    <div className="flex-1 bg-white rounded-[32px] shadow-sm border border-gray-100 flex flex-col overflow-hidden">
                        <div className="flex-1 overflow-y-auto">
                            <table className="w-full text-left">
                                <thead className="bg-gray-50/50 sticky top-0 z-10">
                                    <tr className="text-gray-400 text-[10px] uppercase font-bold tracking-wider border-b border-gray-100">
                                        <th className="px-6 py-4 text-center w-16">STT</th>
                                        <th className="px-6 py-4">Hóa đơn</th>
                                        <th className="px-6 py-4">Thời gian</th>
                                        <th className="px-6 py-4">Vị trí</th>
                                        <th className="px-6 py-4">Sản phẩm</th>
                                        <th className="px-6 py-4 text-right">Tổng thanh toán</th>
                                        <th className="px-6 py-4 text-center">Trạng thái</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {filteredOrders.length > 0 ? (
                                        filteredOrders.map((order, idx) => (
                                            <tr key={order.id} className={`hover:bg-gray-50/50 transition-colors group ${order.status === OrderStatus.CANCELLED ? 'bg-red-50/20' : ''}`}>
                                                <td className="px-6 py-4 text-center text-xs font-bold text-gray-400">{idx + 1}</td>
                                                <td className="px-6 py-4 font-mono text-xs font-bold text-gray-400 group-hover:text-primary-600 uppercase">
                                                    #{order.id.slice(-6)}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-sm font-medium text-gray-800">
                                                        {new Date(order.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                                    </div>
                                                    <div className="text-[10px] text-gray-400">
                                                        {new Date(order.timestamp).toLocaleDateString('vi-VN')}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <div className={`p-1.5 rounded-lg ${order.type === OrderType.DINE_IN ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                                                            {order.type === OrderType.DINE_IN ? <Utensils size={14} /> : <ShoppingBag size={14} />}
                                                        </div>
                                                        <span className="text-sm font-bold text-gray-700">
                                                            {order.tableId ? state.tables.find(t => t.id === order.tableId)?.name : 'Mang về'}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-sm text-gray-600 line-clamp-1 max-w-[250px]">
                                                        {order.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                                                    </div>
                                                    {order.status === OrderStatus.CANCELLED && order.cancelReason && (
                                                        <div className="text-[10px] text-red-500 font-medium italic mt-1 flex items-center gap-1">
                                                            <Ban size={10} /> Lý do: {order.cancelReason}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <div className={`text-sm font-bold ${order.status === OrderStatus.CANCELLED ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                                                        {order.total.toLocaleString()}đ
                                                    </div>
                                                    <div className="text-[10px] text-gray-400">
                                                        {order.status === OrderStatus.CANCELLED ? 'Đơn đã hủy' : (order.paymentMethod ? 'Thanh toán qua ' + order.paymentMethod : 'Chưa thanh toán')}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${getStatusStyle(order.status)}`}>
                                                        {order.status === OrderStatus.COMPLETED ? 'Đã xong' :
                                                            order.status === OrderStatus.PENDING ? 'Chờ nhận' :
                                                                order.status === OrderStatus.CANCELLED ? 'Đã hủy' :
                                                                    order.status === OrderStatus.READY ? 'Sẵn sàng' : order.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={7} className="px-6 py-24 text-center text-gray-400">
                                                <ReceiptText size={64} className="mx-auto mb-4 opacity-10" />
                                                <p className="font-bold text-lg">Không tìm thấy đơn hàng nào</p>
                                                <p className="text-sm mt-1">Vui lòng điều chỉnh lại bộ lọc</p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-between items-center px-8">
                            <p className="text-sm text-gray-500 font-medium">Tìm thấy <span className="font-bold text-gray-800">{filteredOrders.length}</span> đơn hàng phù hợp</p>
                            <p className="text-sm font-bold text-primary-700">Doanh thu thuần kỳ: {filteredOrders.filter(o => o.status === OrderStatus.COMPLETED).reduce((sum, o) => sum + o.total, 0).toLocaleString()}đ</p>
                        </div>
                    </div>
                </div>
            );
        }

        // SUMMARY MODE (Default Dashboard)
        const totalRevenue = state.orders.filter(o => o.status === OrderStatus.COMPLETED).reduce((sum, o) => sum + o.total, 0);
        const recentOrders = [...state.orders].sort((a, b) => b.timestamp - a.timestamp).slice(0, 10);

        return (
            <div className="flex flex-col h-full gap-6 animate-in fade-in p-2">
                {/* Stat Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
                        <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center text-primary-700">
                            <ReceiptText size={28} />
                        </div>
                        <div>
                            <p className="text-gray-500 font-medium text-sm">Doanh thu thực</p>
                            <p className="text-3xl font-bold text-gray-800">{totalRevenue.toLocaleString()}đ</p>
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
                        <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-700">
                            <ShoppingBag size={28} />
                        </div>
                        <div>
                            <p className="text-gray-500 font-medium text-sm">Tổng đơn hàng</p>
                            <p className="text-3xl font-bold text-gray-800">{state.orders.length}</p>
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
                        <div className="w-14 h-14 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-700">
                            <Users size={28} />
                        </div>
                        <div>
                            <p className="text-gray-500 font-medium text-sm">Khách hàng</p>
                            <p className="text-3xl font-bold text-gray-800">{state.customers.length}</p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[400px]">
                    {/* Recent Orders */}
                    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
                        <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
                            <div>
                                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                    <Clock size={20} className="text-primary-600" /> Hoạt động gần đây
                                </h3>
                            </div>
                            <button
                                onClick={() => setDashboardMode('ALL_ORDERS')}
                                className="text-primary-600 font-bold text-sm hover:underline flex items-center gap-1 bg-primary-50 px-4 py-2 rounded-xl transition-all"
                            >
                                Xem tất cả <ChevronRight size={16} />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto">
                            <table className="w-full text-left">
                                <tbody className="divide-y divide-gray-50">
                                    {recentOrders.length > 0 ? (
                                        recentOrders.map(order => (
                                            <tr key={order.id} className={`hover:bg-gray-50/50 transition-colors`}>
                                                <td className="px-6 py-4">
                                                    <div className="text-sm font-bold text-gray-800">#{order.id.slice(-4)}</div>
                                                    <div className="text-[10px] text-gray-400">{new Date(order.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-sm text-gray-600 line-clamp-1">
                                                        {order.items.length} món - {order.items.map(i => i.name).join(', ')}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <span className={`px-2 py-1 rounded text-[10px] font-bold border ${getStatusStyle(order.status)}`}>
                                                        {order.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr><td className="p-8 text-center text-gray-400">Chưa có dữ liệu</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Shift History Shortcut */}
                    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
                        <div className="p-6 border-b border-gray-50 bg-gray-50/50">
                            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                <ClipboardList size={20} className="text-purple-600" /> Lịch sử Ca làm việc
                            </h3>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
                            {state.shiftHistory.slice().reverse().map(s => (
                                <div key={s.id} className="flex items-center justify-between p-4 rounded-2xl border border-gray-100 hover:border-purple-200 hover:shadow-sm transition-all bg-white group">
                                    <div>
                                        <p className="font-bold text-gray-800 text-sm">{new Date(s.endTime).toLocaleString('vi-VN')}</p>
                                        <p className="text-xs text-gray-500">NV: {s.staffName} • {s.totalOrders} đơn</p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <p className="font-mono font-bold text-primary-700">{s.totalRevenue.toLocaleString()}đ</p>
                                            {s.variance !== 0 && <p className="text-[10px] text-red-500 font-bold">Lệch: {s.variance.toLocaleString()}đ</p>}
                                        </div>
                                        <button
                                            onClick={() => handleViewShiftOrders(s.id)}
                                            className="p-2 bg-purple-50 text-purple-600 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                            title="Xem chi tiết đơn hàng của ca này"
                                        >
                                            <Eye size={18} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {state.shiftHistory.length === 0 && (
                                <div className="text-center py-10 text-gray-400 italic">Chưa có lịch sử kết ca</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (subTab === 'TABLES') {
        return (
            <div className="h-full grid grid-cols-3 gap-6 animate-in fade-in">
                <div className="bg-white p-6 rounded-2xl border border-gray-100 flex flex-col">
                    <h3 className="font-bold text-lg mb-4">Khu vực / Tầng</h3>
                    <div className="flex gap-2 mb-4">
                        <input value={newFloorName} onChange={e => setNewFloorName(e.target.value)} placeholder="Tên tầng..." className="flex-1 p-2 border rounded" />
                        <button onClick={handleAddFloor} className="bg-primary-600 text-white p-2 rounded"><Plus size={20} /></button>
                    </div>
                    <div className="space-y-2 overflow-y-auto flex-1">
                        {state.floors.map(f => (
                            <div key={f} onClick={() => setSelectedFloor(f)} className={`p-3 rounded-xl border cursor-pointer font-bold ${selectedFloor === f ? 'bg-primary-50 border-primary-500 text-primary-800' : 'bg-gray-50'}`}>
                                {f}
                            </div>
                        ))}
                    </div>
                </div>
                <div className="col-span-2 bg-white p-6 rounded-2xl border border-gray-100 flex flex-col">
                    <div className="flex justify-between mb-4">
                        <h3 className="font-bold text-lg">Danh sách bàn ({selectedFloor})</h3>
                        <div className="flex gap-2">
                            <input value={newTableName} onChange={e => setNewTableName(e.target.value)} placeholder="Tên bàn..." className="p-2 border rounded" />
                            <button onClick={handleAddTable} className="bg-primary-600 text-white px-4 py-2 rounded font-bold"><Plus size={18} /></button>
                        </div>
                    </div>
                    <div className="grid grid-cols-4 gap-4 overflow-y-auto">
                        {state.tables.filter(t => t.floor === selectedFloor).map(t => (
                            <div key={t.id} className="aspect-square bg-gray-50 border-2 rounded-xl flex flex-col items-center justify-center relative group">
                                <span className="font-bold text-gray-700">{t.name}</span>
                                <button onClick={() => handleDeleteTable(t.id)} className="absolute top-1 right-1 text-red-300 hover:text-red-600 opacity-0 group-hover:opacity-100"><X size={16} /></button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (subTab === 'CUSTOMERS') {
        return (
            <div className="h-full flex flex-col animate-in fade-in bg-white rounded-3xl border border-gray-100">
                <div className="p-6 border-b border-gray-100 flex justify-between">
                    <h3 className="font-bold text-xl">Khách hàng thân thiết</h3>
                    <button onClick={() => setEditingCustomer({ name: '', phone: '', points: 0 })} className="bg-primary-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2"><Plus size={18} /> Thêm khách</button>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-100"><tr><th className="p-3">Tên</th><th className="p-3">SĐT</th><th className="p-3">Điểm</th><th className="p-3">Thao tác</th></tr></thead>
                        <tbody>
                            {state.customers.map(c => (
                                <tr key={c.id} className="border-b border-gray-50">
                                    <td className="p-3 font-bold">{c.name}</td>
                                    <td className="p-3">{c.phone}</td>
                                    <td className="p-3"><span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded font-bold">{c.points}</span></td>
                                    <td className="p-3"><button onClick={() => setEditingCustomer(c)} className="text-blue-600 p-2"><Edit2 size={16} /></button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {editingCustomer && (
                    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4">
                            <h3 className="font-bold text-lg">Thông tin khách hàng</h3>
                            <input value={editingCustomer.name} onChange={e => setEditingCustomer({ ...editingCustomer, name: e.target.value })} className="w-full p-2 border rounded" placeholder="Tên" />
                            <input value={editingCustomer.phone} onChange={e => setEditingCustomer({ ...editingCustomer, phone: e.target.value })} className="w-full p-2 border rounded" placeholder="SĐT" />
                            <div className="flex justify-end gap-2">
                                <button onClick={() => setEditingCustomer(null)} className="px-4 py-2 text-gray-600">Hủy</button>
                                <button onClick={handleSaveCustomer} className="px-4 py-2 bg-primary-600 text-white rounded">Lưu</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // SHIFTS REPORT (Fallback view if specific shift logic needed here, mostly handled in Dashboard now)
    return (
        <div className="h-full flex flex-col animate-in fade-in bg-white rounded-3xl border border-gray-100">
            <div className="p-6 border-b border-gray-100"><h3 className="font-bold text-xl">Lịch sử Kết Ca</h3></div>
            <div className="flex-1 overflow-y-auto p-4">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 border-b border-gray-100"><tr><th className="p-3">Thời gian</th><th className="p-3">Nhân viên</th><th className="p-3 text-right">Tổng thu</th><th className="p-3 text-right">Chênh lệch</th></tr></thead>
                    <tbody>
                        {state.shiftHistory.slice().reverse().map(s => (
                            <tr key={s.id} className="border-b border-gray-50">
                                <td className="p-3">{new Date(s.endTime).toLocaleString()}</td>
                                <td className="p-3 font-bold">{s.staffName}</td>
                                <td className="p-3 text-right font-mono">{s.totalRevenue.toLocaleString()}đ</td>
                                <td className={`p-3 text-right font-bold ${s.variance !== 0 ? 'text-red-500' : 'text-green-500'}`}>{s.variance.toLocaleString()}đ</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
