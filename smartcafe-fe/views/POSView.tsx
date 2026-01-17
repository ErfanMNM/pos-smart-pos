
import React, { useState, useEffect } from 'react';
import { useAppContext, useToast } from '../App';
import { OrderStatus, TableStatus, OrderType, PaymentMethod, ReservationStatus, ShiftReport, Table } from '../types';
import { LayoutGrid, ShoppingBag, DollarSign, Clock, CheckCircle, ArrowLeft, Coffee, Banknote, QrCode, CreditCard, Receipt, CalendarClock, Lock, Printer, LogOut, X, Calculator, AlertTriangle, Coins, Check, ScrollText, Star, Ban, AlertCircle, Plus } from 'lucide-react';
import { QuickOrderModal } from './QuickOrderModal';

export const POSView: React.FC = () => {
    const { state, dispatch } = useAppContext();
    const { showToast } = useToast();

    // View State
    const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

    // Payment Modal State
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);

    // Cash Payment State
    const [cashGiven, setCashGiven] = useState<string>('');
    const [tipAmount, setTipAmount] = useState<string>('');

    // Shift Modal State
    const [showShiftModal, setShowShiftModal] = useState(false);

    // Cancel Order State
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [cancelReason, setCancelReason] = useState('');

    // Quick Order State
    const [quickOrderTable, setQuickOrderTable] = useState<Table | null>(null);
    const [quickOrderExistingId, setQuickOrderExistingId] = useState<string | undefined>(undefined);

    // Shift Cash State
    const [startCash, setStartCash] = useState<number>(1000000);
    const [actualCash, setActualCash] = useState<number>(0);

    const activeOrders = state.orders.filter(o => o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.CANCELLED);
    const selectedOrder = state.orders.find(o => o.id === selectedOrderId);

    // Stats for Header (Current Revenue - only orders NOT in a closed shift)
    const completedOrdersCurrentShift = state.orders.filter(o => o.status === OrderStatus.COMPLETED && !o.shiftId);
    const revenue = completedOrdersCurrentShift.reduce((sum, o) => sum + o.total, 0);

    // Reset inputs when modal opens
    useEffect(() => {
        if (showShiftModal) {
            setActualCash(0);
        }
        if (showPaymentModal) {
            setCashGiven('');
            setTipAmount('');
        }
    }, [showShiftModal, showPaymentModal]);

    // --- Calculations for Payment ---
    const calculateChange = () => {
        if (!selectedOrder) return 0;
        const given = Number(cashGiven) || 0;
        const tip = Number(tipAmount) || 0;
        const totalToPay = selectedOrder.total + tip;
        return Math.max(0, given - totalToPay);
    };

    // --- Shift Calculation ---
    const calculateShiftStats = (): ShiftReport => {
        const now = Date.now();
        const lastShift = state.shiftHistory[state.shiftHistory.length - 1];
        const startTime = lastShift ? lastShift.endTime : 0;

        const totalRevenue = completedOrdersCurrentShift.reduce((sum, o) => sum + o.total, 0);

        const revenueByMethod = {
            [PaymentMethod.CASH]: completedOrdersCurrentShift.filter(o => o.paymentMethod === PaymentMethod.CASH).reduce((sum, o) => sum + o.total, 0),
            [PaymentMethod.TRANSFER]: completedOrdersCurrentShift.filter(o => o.paymentMethod === PaymentMethod.TRANSFER).reduce((sum, o) => sum + o.total, 0),
            [PaymentMethod.CARD]: completedOrdersCurrentShift.filter(o => o.paymentMethod === PaymentMethod.CARD).reduce((sum, o) => sum + o.total, 0),
        };

        const cashSales = revenueByMethod[PaymentMethod.CASH];
        const expectedCash = startCash + cashSales;
        const variance = actualCash - expectedCash;

        return {
            id: `shift_${now}`,
            startTime: startTime,
            endTime: now,
            totalOrders: completedOrdersCurrentShift.length,
            totalRevenue: totalRevenue,
            revenueByMethod: revenueByMethod,
            staffName: 'Thu ngân 1',

            startCash: startCash,
            cashSales: cashSales,
            expectedCash: expectedCash,
            actualCash: actualCash,
            variance: variance
        };
    };

    const handleCloseShift = () => {
        const report = calculateShiftStats();

        if (report.variance !== 0) {
            if (!confirm(`Cảnh báo: Tiền két đang lệch ${report.variance.toLocaleString()}đ. Bạn có chắc muốn chốt ca không?`)) {
                return;
            }
        }

        dispatch({ type: 'CLOSE_SHIFT', payload: report });
        setShowShiftModal(false);
        showToast("Đã chốt ca thành công!", "success");
    };

    // --- Handlers ---

    const handleActionClick = () => {
        if (!selectedOrder) return;

        if (selectedOrder.paymentMethod) {
            dispatch({
                type: 'UPDATE_ORDER_STATUS',
                payload: { orderId: selectedOrder.id, status: OrderStatus.COMPLETED }
            });

            if (selectedOrder.tableId) {
                dispatch({
                    type: 'UPDATE_TABLE_STATUS',
                    payload: { tableId: selectedOrder.tableId, status: TableStatus.AVAILABLE }
                });
            }

            setSelectedOrderId(null);
            showToast("Đã hoàn tất đơn hàng!", "success");
            return;
        }

        setShowPaymentModal(true);
        setPaymentMethod(PaymentMethod.CASH);
    };

    const handleCancelOrder = () => {
        if (!selectedOrderId || !cancelReason.trim()) {
            showToast("Vui lòng nhập lý do hủy", "error");
            return;
        }
        dispatch({ type: 'CANCEL_ORDER', payload: { orderId: selectedOrderId, reason: cancelReason } });
        setShowCancelModal(false);
        setCancelReason('');
        setSelectedOrderId(null);
        showToast("Đã hủy đơn hàng và ghi vào lịch sử", "info");
    };

    const confirmPayment = () => {
        if (selectedOrderId && selectedOrder) {
            if (paymentMethod === PaymentMethod.CASH) {
                const given = Number(cashGiven) || 0;
                const tip = Number(tipAmount) || 0;
                if (given < (selectedOrder.total + tip) && given !== 0) {
                    showToast("Số tiền khách đưa chưa đủ!", "error");
                    return;
                }
            }

            dispatch({
                type: 'CHECKOUT_ORDER',
                payload: {
                    orderId: selectedOrderId,
                    paymentMethod: paymentMethod,
                    amountGiven: Number(cashGiven) || undefined,
                    change: calculateChange(),
                    tip: Number(tipAmount) || undefined
                }
            });
            setSelectedOrderId(null);
            setShowPaymentModal(false);
            showToast("Thanh toán thành công!", "success");
        }
    };

    const handlePrintBill = () => {
        showToast("Đang gửi lệnh in...", "info");
        setTimeout(() => {
            showToast("In hóa đơn thành công!", "success");
        }, 1000);
    };

    const getStatusColor = (status: OrderStatus) => {
        switch (status) {
            case OrderStatus.PENDING: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case OrderStatus.PREPARING: return 'bg-blue-100 text-blue-800 border-blue-200';
            case OrderStatus.READY: return 'bg-green-100 text-green-800 border-green-200';
            case OrderStatus.SERVED: return 'bg-purple-100 text-purple-800 border-purple-200';
            default: return 'bg-gray-100 text-gray-600 border-gray-200';
        }
    };

    const getStatusLabel = (status: OrderStatus) => {
        switch (status) {
            case OrderStatus.PENDING: return 'Chờ bếp';
            case OrderStatus.PREPARING: return 'Đang làm';
            case OrderStatus.READY: return 'Sẵn sàng';
            case OrderStatus.SERVED: return 'Đã phục vụ';
            default: return status;
        }
    };

    const getPaymentMethodLabel = (method: PaymentMethod) => {
        switch (method) {
            case PaymentMethod.CASH: return 'Tiền mặt';
            case PaymentMethod.TRANSFER: return 'Chuyển khoản';
            case PaymentMethod.CARD: return 'Thẻ';
            default: return method;
        }
    };

    const shiftStats = calculateShiftStats();

    return (
        <div className="flex h-full bg-[#fdfcfb]">
            {/* LEFT PANEL */}
            <div className="flex-1 p-4 md:p-6 overflow-y-auto flex flex-col">
                <header className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 tracking-tight">Thu Ngân</h1>
                        <p className="text-gray-500 text-xs md:text-sm mt-1">Quản lý thanh toán và trạng thái bàn</p>
                    </div>
                    <div className="flex gap-2 md:gap-3">
                        {/* Take-away order button */}
                        <button
                            onClick={() => {
                                setQuickOrderTable({ id: '', name: 'Mang về', floor: '', status: 'AVAILABLE' } as Table);
                                setQuickOrderExistingId(undefined);
                            }}
                            className="bg-orange-500 text-white px-4 py-2.5 md:px-5 md:py-3 rounded-2xl shadow-sm border border-orange-400 hover:bg-orange-600 transition-colors flex items-center gap-2 font-bold text-sm"
                        >
                            <ShoppingBag size={16} /> <span className="hidden md:inline">Mang về</span>
                        </button>
                        <button
                            onClick={() => setShowShiftModal(true)}
                            className="bg-primary-600 text-white px-4 py-2.5 md:px-5 md:py-3 rounded-2xl shadow-sm border border-primary-500 hover:bg-primary-700 transition-colors flex items-center gap-2 font-bold text-sm"
                        >
                            <Lock size={16} /> <span className="hidden md:inline">Chốt Ca</span>
                        </button>
                        <div className="bg-white px-4 py-2.5 md:px-5 md:py-3 rounded-2xl shadow-sm border border-gray-100 min-w-[140px] md:min-w-[180px]">
                            <span className="text-[10px] md:text-xs text-gray-400 uppercase font-bold tracking-wider">Doanh thu ca</span>
                            <div className="text-lg md:text-xl font-bold text-green-600 mt-0.5">{revenue.toLocaleString()}đ</div>
                        </div>
                    </div>
                </header>

                <section className="mb-6 space-y-4 md:space-y-6">
                    <div className="flex items-center gap-2 text-gray-700">
                        <div className="bg-primary-100 p-1.5 rounded-full">
                            <LayoutGrid size={16} className="text-primary-700" />
                        </div>
                        <h2 className="text-lg md:text-xl font-bold">Sơ đồ Bàn</h2>
                    </div>

                    {state.floors.map(floor => {
                        const tablesInFloor = state.tables.filter(t => t.floor === floor);
                        if (tablesInFloor.length === 0) return null;

                        return (
                            <div key={floor} className="bg-white p-4 md:p-5 rounded-2xl border border-gray-100 shadow-sm">
                                <h3 className="text-gray-500 font-bold mb-3 uppercase text-[10px] md:text-xs tracking-wider">{floor}</h3>
                                <div className="grid grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3 md:gap-4">
                                    {tablesInFloor.map(table => {
                                        const activeOrder = activeOrders.find(o => o.tableId === table.id);
                                        const isOccupied = table.status === TableStatus.OCCUPIED;
                                        const reservation = state.reservations.find(r =>
                                            r.tableId === table.id &&
                                            (r.status === ReservationStatus.CONFIRMED || r.status === ReservationStatus.PENDING) &&
                                            new Date(r.time).toDateString() === new Date().toDateString()
                                        );

                                        return (
                                            <button
                                                key={table.id}
                                                onClick={() => {
                                                    if (activeOrder) {
                                                        setSelectedOrderId(activeOrder.id);
                                                    } else {
                                                        // Open quick order for empty table or reserved table
                                                        setQuickOrderTable(table);
                                                        setQuickOrderExistingId(undefined);
                                                    }
                                                }}
                                                className={`relative p-2.5 md:p-3 rounded-xl transition-all duration-300 flex flex-col items-center justify-center aspect-square group overflow-hidden cursor-pointer
                                        ${isOccupied
                                                        ? activeOrder?.status === OrderStatus.READY
                                                            ? 'bg-green-50 shadow-md hover:shadow-lg hover:-translate-y-0.5 border-2 border-green-400'
                                                            : activeOrder?.status === OrderStatus.SERVED
                                                                ? 'bg-blue-50 shadow-md hover:shadow-lg hover:-translate-y-0.5 border-2 border-blue-400'
                                                                : activeOrder?.status === OrderStatus.PREPARING
                                                                    ? 'bg-yellow-50 shadow-md hover:shadow-lg hover:-translate-y-0.5 border-2 border-yellow-400'
                                                                    : 'bg-orange-50 shadow-md hover:shadow-lg hover:-translate-y-0.5 border-2 border-orange-400'
                                                        : 'bg-secondary-100 border-2 border-dashed border-gray-200 text-gray-400 hover:border-primary-300 hover:bg-primary-50'
                                                    }
                                        ${selectedOrderId === activeOrder?.id && isOccupied ? 'ring-2 ring-primary-500 ring-offset-2' : ''}
                                        ${reservation && !isOccupied ? 'bg-purple-50 border-purple-200 text-purple-600 hover:border-purple-400' : ''}
                                    `}
                                            >
                                                {/* Status indicator dot */}
                                                {isOccupied && activeOrder && (
                                                    <span className={`absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full animate-pulse
                                                        ${activeOrder.status === OrderStatus.READY ? 'bg-green-500'
                                                            : activeOrder.status === OrderStatus.SERVED ? 'bg-blue-500'
                                                                : activeOrder.status === OrderStatus.PREPARING ? 'bg-yellow-500'
                                                                    : 'bg-orange-500'}`}
                                                    ></span>
                                                )}

                                                <span className={`text-sm md:text-base font-bold
                                                    ${isOccupied
                                                        ? activeOrder?.status === OrderStatus.READY ? 'text-green-800'
                                                            : activeOrder?.status === OrderStatus.SERVED ? 'text-blue-800'
                                                                : activeOrder?.status === OrderStatus.PREPARING ? 'text-yellow-800'
                                                                    : 'text-orange-800'
                                                        : (reservation ? 'text-purple-700' : 'text-gray-400 group-hover:text-primary-600')}`}
                                                >{table.name}</span>

                                                {isOccupied ? (
                                                    <>
                                                        {activeOrder ? (
                                                            <>
                                                                {/* Status label */}
                                                                <span className={`mt-1 text-[8px] md:text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide
                                                                    ${activeOrder.status === OrderStatus.READY ? 'bg-green-500 text-white'
                                                                        : activeOrder.status === OrderStatus.SERVED ? 'bg-blue-500 text-white'
                                                                            : activeOrder.status === OrderStatus.PREPARING ? 'bg-yellow-500 text-white'
                                                                                : 'bg-orange-500 text-white'}`}
                                                                >
                                                                    {activeOrder.status === OrderStatus.READY ? 'Sẵn sàng'
                                                                        : activeOrder.status === OrderStatus.SERVED ? 'Đã phục vụ'
                                                                            : activeOrder.status === OrderStatus.PREPARING ? 'Đang làm'
                                                                                : 'Chờ bếp'}
                                                                </span>
                                                                <span className="text-[10px] md:text-xs font-bold text-gray-700 mt-0.5">
                                                                    {activeOrder.total > 0 ? activeOrder.total.toLocaleString() : '0'}đ
                                                                </span>
                                                                <span className="text-[8px] md:text-[9px] text-gray-400 flex items-center gap-0.5">
                                                                    <Clock size={8} />
                                                                    {(() => {
                                                                        const mins = Math.floor((Date.now() - activeOrder.timestamp) / 60000);
                                                                        return mins < 60 ? `${mins}p` : `${Math.floor(mins / 60)}h${mins % 60}p`;
                                                                    })()}
                                                                </span>
                                                            </>
                                                        ) : (
                                                            <span className="mt-1 text-[9px] md:text-[10px] font-medium text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full">
                                                                Chưa có đơn
                                                            </span>
                                                        )}
                                                    </>
                                                ) : reservation ? (
                                                    <>
                                                        <CalendarClock size={12} className="absolute top-1.5 right-1.5 text-yellow-500" />
                                                        <span className="mt-1 text-[9px] md:text-[10px] font-bold bg-yellow-100 px-1.5 py-0.5 rounded text-yellow-800">
                                                            {new Date(reservation.time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Plus size={14} className="mt-1 opacity-0 group-hover:opacity-100 text-primary-500 transition" />
                                                        <span className="mt-0.5 text-[9px] md:text-[10px] font-medium opacity-50 group-hover:opacity-100 group-hover:text-primary-600 transition">Gọi món</span>
                                                    </>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </section>

                <section>
                    <div className="flex items-center gap-2 mb-4 text-gray-700">
                        <div className="bg-primary-100 p-1.5 rounded-full">
                            <ShoppingBag size={16} className="text-primary-700" />
                        </div>
                        <h2 className="text-lg md:text-xl font-bold">Đơn Mang Về</h2>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
                        {activeOrders.filter(o => o.type === OrderType.TAKE_AWAY).map(order => (
                            <button
                                key={order.id}
                                onClick={() => setSelectedOrderId(order.id)}
                                className={`bg-white p-3 md:p-4 rounded-xl shadow-sm border border-gray-100 text-left hover:shadow-md transition-all duration-300 group relative overflow-hidden
                        ${selectedOrderId === order.id ? 'ring-2 ring-primary-500' : ''}
                    `}
                            >
                                {order.paymentMethod && (
                                    <div className="absolute top-0 right-0 bg-green-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-bl-lg shadow-sm z-10 flex items-center gap-0.5">
                                        <Check size={8} /> <span className="hidden md:inline">ĐÃ THANH TOÁN</span><span className="md:hidden">ĐÃ TT</span>
                                    </div>
                                )}

                                <div className="flex justify-between items-start mb-2">
                                    <span className="font-mono text-[10px] md:text-xs text-gray-400 font-bold">#{order.id.slice(-4)}</span>
                                    <span className={`text-[9px] md:text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${getStatusColor(order.status)}`}>
                                        {getStatusLabel(order.status)}
                                    </span>
                                </div>
                                <div className="font-bold text-gray-800 text-sm md:text-base mb-0.5 group-hover:text-primary-700 transition-colors">{order.items.length} Món</div>
                                <div className={`text-sm md:text-base font-medium ${order.paymentMethod ? 'text-green-600' : 'text-gray-600'}`}>{order.total.toLocaleString()}đ</div>
                                <div className="text-[10px] md:text-xs text-gray-400 mt-2 flex items-center gap-1">
                                    <Clock size={12} />
                                    {new Date(order.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                </div>
                            </button>
                        ))}
                        {activeOrders.filter(o => o.type === OrderType.TAKE_AWAY).length === 0 && (
                            <div className="col-span-full py-8 bg-secondary-50 rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400">
                                <ShoppingBag className="w-8 h-8 mb-2 opacity-20" />
                                <p className="font-medium text-sm">Không có đơn mang về nào</p>
                            </div>
                        )}
                    </div>
                </section>
            </div>

            {/* RIGHT PANEL: Selected Order Detail */}
            <div className="w-[380px] md:w-[420px] bg-white border-l border-gray-100 flex flex-col z-10 shadow-2xl rounded-l-[32px] md:rounded-l-[40px] overflow-hidden">
                {selectedOrder ? (
                    <>
                        <div className="p-5 md:p-6 pb-4 border-b border-gray-50 bg-white">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h2 className="text-2xl md:text-3xl font-bold text-gray-800">
                                        {selectedOrder.tableId
                                            ? state.tables.find(t => t.id === selectedOrder.tableId)?.name
                                            : 'Mang về'
                                        }
                                    </h2>
                                    <p className="text-xs text-gray-400 font-mono mt-0.5">
                                        ID: {selectedOrder.id}
                                    </p>
                                </div>
                                <div className={`px-3 py-1 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-wide border ${getStatusColor(selectedOrder.status)}`}>
                                    {getStatusLabel(selectedOrder.status)}
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 md:p-6">
                            <ul className="space-y-4 mb-4">
                                {selectedOrder.items.map((item, idx) => (
                                    <li key={idx} className="flex justify-between items-start">
                                        <div className="flex gap-3">
                                            <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600 shrink-0">
                                                {item.quantity}x
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="font-bold text-gray-700 text-sm md:text-base leading-tight">{item.name}</p>
                                                <div className="text-[10px] md:text-xs text-gray-500 mt-0.5 space-y-0.5">
                                                    <p>{item.price.toLocaleString()}đ</p>
                                                    {item.size && <p className="font-bold">Size {item.size.name}</p>}
                                                    {(item.sugar || item.ice) && <p>{item.sugar && `Đường ${item.sugar}`} {item.ice && `• Đá ${item.ice}`}</p>}
                                                    {item.toppings?.map(t => <p key={t.id}>+ {t.name}</p>)}
                                                    {item.note && <p className="italic">"{item.note}"</p>}
                                                </div>
                                            </div>
                                        </div>
                                        <p className="font-bold text-gray-600 text-sm md:text-base shrink-0 ml-2">{(item.price * item.quantity).toLocaleString()}đ</p>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="p-5 md:p-6 bg-secondary-50 rounded-t-[32px] md:rounded-t-[40px]">
                            {selectedOrder.discount > 0 && (
                                <div className="flex justify-between items-end mb-1.5">
                                    <span className="text-gray-500 font-medium text-sm">Tạm tính</span>
                                    <span className="text-base md:text-lg font-bold text-gray-700">{(selectedOrder.total + selectedOrder.discount).toLocaleString()}đ</span>
                                </div>
                            )}

                            {selectedOrder.discount > 0 && (
                                <div className="flex justify-between items-end mb-1.5 text-red-600">
                                    <span className="font-medium text-sm">Giảm giá</span>
                                    <span className="text-base md:text-lg font-bold">-{selectedOrder.discount.toLocaleString()}đ</span>
                                </div>
                            )}

                            <div className="border-t border-dashed border-gray-300 my-2.5"></div>

                            <div className="flex justify-between items-center mb-5 md:mb-6">
                                <span className="text-base md:text-lg text-gray-600 font-medium">Tổng thanh toán</span>
                                <div className="text-right">
                                    <span className="text-2xl md:text-3xl font-bold text-primary-800">
                                        {selectedOrder.total.toLocaleString()}đ
                                    </span>
                                </div>
                            </div>

                            {selectedOrder.paymentMethod && (
                                <div className="mb-4 bg-green-50 border border-green-200 p-3 rounded-xl">
                                    <div className="flex items-center gap-2 mb-1.5">
                                        <CheckCircle size={18} className="text-green-600" />
                                        <span className="font-bold text-green-800 uppercase text-xs md:text-sm">Đã thanh toán</span>
                                    </div>
                                    <div className="space-y-1 text-xs md:text-sm text-green-700">
                                        <div className="flex justify-between">
                                            <span>Hình thức:</span>
                                            <span className="font-bold">{getPaymentMethodLabel(selectedOrder.paymentMethod)}</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-2 md:space-y-3">
                                {/* Add more items button */}
                                {!selectedOrder.paymentMethod && (
                                    <button
                                        onClick={() => {
                                            const table = state.tables.find(t => t.id === selectedOrder.tableId);
                                            if (table) {
                                                setQuickOrderTable(table);
                                                setQuickOrderExistingId(selectedOrder.id);
                                            }
                                        }}
                                        className="w-full bg-orange-100 text-orange-800 py-3 rounded-xl font-bold hover:bg-orange-200 transition flex items-center justify-center gap-2 text-sm"
                                    >
                                        <Plus size={18} /> Thêm món
                                    </button>
                                )}

                                {selectedOrder.status === OrderStatus.READY && (
                                    <button
                                        onClick={() => dispatch({ type: 'UPDATE_ORDER_STATUS', payload: { orderId: selectedOrder.id, status: OrderStatus.SERVED } })}
                                        className="w-full bg-blue-100 text-blue-800 py-3 rounded-xl font-bold hover:bg-blue-200 transition flex items-center justify-center gap-2 text-sm"
                                    >
                                        <CheckCircle size={18} /> Đánh dấu Đã phục vụ
                                    </button>
                                )}

                                <button
                                    onClick={handleActionClick}
                                    className={`w-full text-white py-3 md:py-4 rounded-xl font-bold text-base md:text-lg transition flex items-center justify-center gap-2 shadow-lg
                            ${selectedOrder.paymentMethod
                                            ? 'bg-green-600 hover:bg-green-700 shadow-green-200'
                                            : 'bg-primary-600 hover:bg-primary-700 shadow-primary-200'}
                        `}
                                >
                                    {selectedOrder.paymentMethod ? (
                                        <><CheckCircle size={18} /> Hoàn tất & Đóng</>
                                    ) : (
                                        <><DollarSign size={18} /> Thanh toán & Đóng</>
                                    )}
                                </button>

                                <button
                                    onClick={() => setShowCancelModal(true)}
                                    className="w-full bg-red-50 text-red-600 py-2.5 rounded-xl font-bold text-xs md:text-sm flex items-center justify-center gap-2 hover:bg-red-100 transition"
                                >
                                    <Ban size={16} /> Hủy đơn hàng này
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-gray-400 px-6 text-center bg-secondary-50">
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 shadow-sm">
                            <Receipt size={28} className="text-gray-300" />
                        </div>
                        <p className="text-lg md:text-xl font-medium text-gray-600">Chọn bàn hoặc đơn hàng</p>
                        <p className="text-xs md:text-sm mt-2 px-4">Vui lòng chọn đơn từ danh sách bên trái để xem chi tiết và thanh toán</p>
                    </div>
                )}
            </div>

            {/* CANCEL MODAL */}
            {showCancelModal && selectedOrder && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
                    <div className="bg-white rounded-[40px] w-full max-w-sm p-8 shadow-2xl relative text-center">
                        <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                            <AlertCircle size={40} />
                        </div>
                        <h3 className="text-2xl font-black text-gray-800 mb-2">Hủy đơn hàng?</h3>
                        <p className="text-gray-500 text-sm mb-6 leading-relaxed">Hành động này sẽ giải phóng bàn và lưu lại lịch sử hủy.</p>

                        <textarea
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Nhập lý do hủy (bắt buộc)..."
                            className="w-full p-4 bg-gray-50 border border-gray-200 rounded-[20px] outline-none focus:ring-2 focus:ring-red-400 font-medium text-sm mb-6"
                            rows={2}
                        />

                        <div className="flex gap-3">
                            <button onClick={() => setShowCancelModal(false)} className="flex-1 py-4 bg-gray-100 text-gray-600 rounded-[20px] font-bold">Bỏ qua</button>
                            <button
                                onClick={handleCancelOrder}
                                disabled={!cancelReason.trim()}
                                className="flex-1 py-4 bg-red-600 text-white rounded-[20px] font-bold shadow-lg shadow-red-100 disabled:opacity-50"
                            >
                                Đồng ý hủy
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* SHIFT REPORT MODAL */}
            {showShiftModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-[32px] w-full max-w-lg shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 border-t-8 border-primary-600 max-h-[90vh] overflow-y-auto">
                        <div className="p-8 pb-4">
                            <div className="flex justify-between items-start mb-6">
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-800 uppercase tracking-tight">Chốt Ca & Kiểm Tiền</h2>
                                </div>
                                <button onClick={() => setShowShiftModal(false)} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200"><X size={20} /></button>
                            </div>

                            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200 mb-6 flex justify-between">
                                <div>
                                    <span className="text-gray-500 text-xs uppercase font-bold block mb-1">Nhân viên</span>
                                    <span className="font-bold text-gray-800">{shiftStats.staffName}</span>
                                </div>
                                <div className="text-right">
                                    <span className="text-gray-500 text-xs uppercase font-bold block mb-1">Thời gian chốt</span>
                                    <span className="font-bold text-gray-800">{new Date().toLocaleString('vi-VN')}</span>
                                </div>
                            </div>

                            <div className="mb-6">
                                <h3 className="text-sm font-bold text-gray-500 uppercase mb-3 flex items-center gap-2"><DollarSign size={16} /> Doanh thu hệ thống</h3>
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center bg-blue-50 p-3 rounded-xl border border-blue-100">
                                        <span className="text-blue-800 font-medium text-sm">Chuyển khoản / QR</span>
                                        <span className="text-lg font-bold text-blue-700">{shiftStats.revenueByMethod[PaymentMethod.TRANSFER].toLocaleString()}đ</span>
                                    </div>
                                    <div className="flex justify-between items-center bg-purple-50 p-3 rounded-xl border border-purple-100">
                                        <span className="text-purple-800 font-medium text-sm">Thẻ / POS</span>
                                        <span className="text-lg font-bold text-purple-700">{shiftStats.revenueByMethod[PaymentMethod.CARD].toLocaleString()}đ</span>
                                    </div>
                                </div>
                            </div>

                            <div className="border-t border-dashed border-gray-200 my-6"></div>

                            <div className="mb-6">
                                <h3 className="text-sm font-bold text-gray-500 uppercase mb-3 flex items-center gap-2"><Banknote size={16} /> Kiểm két tiền mặt</h3>

                                <div className="space-y-4">
                                    <div className="flex justify-between items-center">
                                        <label className="text-gray-600 font-medium">Tiền mặt đầu ca</label>
                                        <div className="w-40 relative">
                                            <input
                                                type="number"
                                                value={startCash}
                                                onChange={(e) => setStartCash(Number(e.target.value))}
                                                className="w-full text-right p-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 font-bold outline-none"
                                            />
                                            <span className="absolute right-8 top-1/2 -translate-y-1/2 text-gray-400 text-xs">VNĐ</span>
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-center">
                                        <label className="text-gray-600 font-medium">Doanh thu tiền mặt</label>
                                        <span className="font-bold text-green-600">+ {shiftStats.cashSales.toLocaleString()}đ</span>
                                    </div>

                                    <div className="flex justify-between items-center bg-gray-100 p-3 rounded-lg">
                                        <label className="text-gray-700 font-bold">Tổng lý thuyết trong két</label>
                                        <span className="font-bold text-gray-900">{shiftStats.expectedCash.toLocaleString()}đ</span>
                                    </div>

                                    <div className="bg-primary-50 p-4 rounded-xl border border-primary-100">
                                        <label className="block text-primary-800 font-bold text-sm mb-2 flex items-center gap-2">
                                            <Calculator size={16} /> Tiền thực tế đếm được
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                value={actualCash}
                                                onChange={(e) => setActualCash(Number(e.target.value))}
                                                className="w-full text-right p-4 rounded-xl border-2 border-primary-200 focus:border-primary-500 focus:ring-4 focus:ring-primary-100 font-bold text-2xl text-primary-900 outline-none"
                                                placeholder="0"
                                            />
                                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">VNĐ</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className={`p-4 rounded-xl flex justify-between items-center border
                         ${shiftStats.variance === 0 ? 'bg-green-100 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}
                     `}>
                                <div className="flex items-center gap-2">
                                    {shiftStats.variance === 0 ? <CheckCircle size={24} /> : <AlertTriangle size={24} />}
                                    <span className="font-bold uppercase text-sm">Chênh lệch</span>
                                </div>
                                <span className="text-2xl font-bold">
                                    {shiftStats.variance > 0 ? '+' : ''}{shiftStats.variance.toLocaleString()}đ
                                </span>
                            </div>
                        </div>

                        <div className="p-8 pt-0 flex gap-3">
                            <button className="flex-1 bg-gray-100 text-gray-700 py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-gray-200 transition">
                                <Printer size={20} /> In báo cáo
                            </button>
                            <button
                                onClick={handleCloseShift}
                                className="flex-1 bg-primary-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary-700 shadow-lg shadow-primary-200 transition"
                            >
                                <LogOut size={20} /> Xác nhận & Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* PAYMENT MODAL */}
            {showPaymentModal && selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-[32px] w-full max-w-4xl shadow-2xl flex overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="w-1/3 bg-gray-100 p-4 border-r border-gray-200 flex flex-col items-center justify-center relative overflow-hidden group">
                            <div className="bg-white w-full h-full max-h-[680px] shadow-sm flex flex-col text-gray-800 font-mono text-sm relative rounded-sm">
                                <div className="p-6 pb-2 text-center border-b-2 border-dashed border-gray-200">
                                    <h3 className="font-bold text-xl uppercase tracking-wider mb-1 font-sans">{state.config.appName}</h3>
                                    <p className="text-xs text-gray-500 mb-2">Hóa đơn thanh toán</p>
                                    <div className="mt-2 text-xs flex justify-between">
                                        <span className="text-gray-500">Ngày:</span>
                                        <span>{new Date().toLocaleDateString('vi-VN')}</span>
                                    </div>
                                    <div className="flex justify-between text-xs">
                                        <span className="text-gray-500">Bàn:</span>
                                        <span className="font-bold">{selectedOrder.tableId ? state.tables.find(t => t.id === selectedOrder.tableId)?.name : 'Mang về'}</span>
                                    </div>
                                </div>

                                <div className="flex-1 overflow-y-auto p-6 py-4 space-y-3">
                                    {selectedOrder.items.map((item, idx) => (
                                        <div key={idx} className="flex justify-between items-start">
                                            <div className="flex gap-2">
                                                <span className="font-bold w-4 text-center">{item.quantity}</span>
                                                <div>
                                                    <div className="font-medium leading-tight">{item.name}</div>
                                                </div>
                                            </div>
                                            <span className="font-medium">{(item.price * item.quantity).toLocaleString()}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="p-6 pt-2 border-t-2 border-dashed border-gray-200 bg-gray-50">
                                    <div className="flex justify-between items-end text-lg font-bold text-gray-900 border-t border-gray-200 pt-2 font-sans">
                                        <span>Thành tiền</span>
                                        <span>{selectedOrder.total.toLocaleString()}đ</span>
                                    </div>
                                    <div className="mt-4 flex flex-col items-center justify-center border-t border-dashed border-gray-300 pt-4">
                                        <img
                                            src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=PAY|${selectedOrder.total}|${selectedOrder.id}`}
                                            alt="Payment QR"
                                            className="w-24 h-24 mix-blend-multiply mb-1"
                                        />
                                    </div>
                                </div>
                            </div>
                            <button onClick={() => setShowPaymentModal(false)} className="absolute top-2 left-2 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-200/50 rounded-full transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="w-2/3 p-8 flex flex-col">
                            <h3 className="text-xl font-bold text-gray-800 mb-6">Chọn hình thức</h3>

                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <button
                                    onClick={() => setPaymentMethod(PaymentMethod.CASH)}
                                    className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all
                                ${paymentMethod === PaymentMethod.CASH ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-100 hover:border-green-200 text-gray-600'}
                            `}
                                >
                                    <Banknote size={32} />
                                    <span className="font-bold">Tiền mặt</span>
                                </button>

                                <button
                                    onClick={() => setPaymentMethod(PaymentMethod.TRANSFER)}
                                    className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all
                                ${paymentMethod === PaymentMethod.TRANSFER ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-100 hover:border-blue-200 text-gray-600'}
                            `}
                                >
                                    <QrCode size={32} />
                                    <span className="font-bold">Chuyển khoản / QR</span>
                                </button>
                            </div>

                            <div className="flex-1 bg-gray-50 rounded-2xl p-6 flex flex-col">
                                {paymentMethod === PaymentMethod.CASH && (
                                    <div className="animate-in fade-in flex flex-col gap-4">
                                        <div>
                                            <label className="block text-gray-600 font-bold mb-1 text-sm">Tiền khách đưa</label>
                                            <input
                                                type="number"
                                                value={cashGiven}
                                                onChange={(e) => setCashGiven(e.target.value)}
                                                className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-green-500 font-bold text-xl outline-none"
                                            />
                                        </div>
                                        <div className="mt-2 bg-white p-4 rounded-xl border border-gray-200 flex justify-between items-center">
                                            <span className="font-bold text-gray-600">Tiền thừa trả khách:</span>
                                            <span className={`text-2xl font-bold ${calculateChange() < 0 ? 'text-red-500' : 'text-primary-700'}`}>
                                                {calculateChange().toLocaleString()}đ
                                            </span>
                                        </div>
                                    </div>
                                )}

                                {paymentMethod === PaymentMethod.TRANSFER && (
                                    <div className="animate-in fade-in flex flex-col items-center justify-center flex-1 text-center">
                                        <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-200">
                                            <img
                                                src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=PAY|${selectedOrder.total}|${selectedOrder.id}`}
                                                alt="QR"
                                                className="rounded-lg"
                                            />
                                        </div>
                                        <p className="mt-4 text-gray-500">Khách hàng quét mã QR để chuyển khoản</p>
                                    </div>
                                )}
                            </div>

                            <div className="flex gap-3 mt-6">
                                <button
                                    onClick={handlePrintBill}
                                    className="flex-1 bg-gray-100 text-gray-700 py-4 rounded-xl font-bold text-lg hover:bg-gray-200 transition flex items-center justify-center gap-2"
                                >
                                    <Printer size={20} /> In Bill
                                </button>
                                <button
                                    onClick={confirmPayment}
                                    className="flex-[2] bg-primary-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-primary-700 shadow-lg shadow-primary-200 transition"
                                >
                                    Xác nhận Đã thanh toán
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* QUICK ORDER MODAL */}
            {quickOrderTable && (
                <QuickOrderModal
                    table={quickOrderTable}
                    existingOrderId={quickOrderExistingId}
                    existingItems={quickOrderExistingId ? state.orders.find(o => o.id === quickOrderExistingId)?.items : []}
                    onClose={() => {
                        setQuickOrderTable(null);
                        setQuickOrderExistingId(undefined);
                    }}
                    onOrderCreated={() => {
                        // Refresh will happen via polling
                    }}
                />
            )}
        </div>
    );
};
