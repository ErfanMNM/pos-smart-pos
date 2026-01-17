
import React, { useState, useMemo } from 'react';
import { useAppContext, useToast } from '../../App';
import { Expense, OrderStatus, Order, PaymentMethod } from '../../types';
import { api } from '../../services/api';
import { DollarSign, TrendingUp, TrendingDown, PieChart, Calendar, Download, Plus, Trash2, BrainCircuit, BarChart3, Clock, Wallet, ArrowUpRight, ArrowDownRight, Printer, FileText, LayoutDashboard, Landmark, Calculator } from 'lucide-react';

type TimeRange = 'TODAY' | 'YESTERDAY' | 'WEEK' | 'MONTH' | 'QUARTER' | 'YEAR';
type SubTab = 'OVERVIEW' | 'SALES' | 'PROFIT' | 'FORECAST' | 'TAX';

export const FinanceTab: React.FC = () => {
    const { state, dispatch } = useAppContext();
    const { showToast } = useToast();

    const [activeSubTab, setActiveSubTab] = useState<SubTab>('OVERVIEW');
    const [timeRange, setTimeRange] = useState<TimeRange>('MONTH');

    // Tax specific state
    const [taxRate, setTaxRate] = useState<number>(20); // Mặc định 20% thuế TNDN

    const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
    const [newExpense, setNewExpense] = useState<Partial<Expense>>({ name: '', amount: 0, category: 'VARIABLE', date: Date.now() });

    // --- 1. DATA FILTERING ENGINE ---
    const getDateRange = () => {
        const now = new Date();
        const start = new Date(now);
        const end = new Date(now);

        switch (timeRange) {
            case 'TODAY':
                start.setHours(0, 0, 0, 0);
                end.setHours(23, 59, 59, 999);
                break;
            case 'YESTERDAY':
                start.setDate(start.getDate() - 1);
                start.setHours(0, 0, 0, 0);
                end.setDate(end.getDate() - 1);
                end.setHours(23, 59, 59, 999);
                break;
            case 'WEEK':
                start.setDate(start.getDate() - 6);
                start.setHours(0, 0, 0, 0);
                break;
            case 'MONTH':
                start.setDate(1);
                start.setHours(0, 0, 0, 0);
                break;
            case 'QUARTER':
                start.setMonth(Math.floor(start.getMonth() / 3) * 3);
                start.setDate(1);
                start.setHours(0, 0, 0, 0);
                break;
            case 'YEAR':
                start.setMonth(0, 1);
                start.setHours(0, 0, 0, 0);
                break;
        }
        return { start: start.getTime(), end: end.getTime() };
    };

    const { start, end } = getDateRange();

    const ordersInPeriod = useMemo(() =>
        state.orders.filter(o =>
            o.status === OrderStatus.COMPLETED &&
            o.timestamp >= start &&
            o.timestamp <= end
        ),
        [state.orders, start, end]);

    const ordersPrevPeriod = useMemo(() => {
        const duration = end - start;
        const prevStart = start - duration;
        const prevEnd = start;
        return state.orders.filter(o =>
            o.status === OrderStatus.COMPLETED &&
            o.timestamp >= prevStart &&
            o.timestamp < prevEnd
        );
    }, [state.orders, start, end]);

    const expensesInPeriod = useMemo(() =>
        state.expenses.filter(e => e.date >= start && e.date <= end),
        [state.expenses, start, end]);

    // --- 2. CALCULATIONS ---
    const totalRevenue = ordersInPeriod.reduce((sum, o) => sum + o.total, 0);
    const prevRevenue = ordersPrevPeriod.reduce((sum, o) => sum + o.total, 0);
    const revenueGrowth = prevRevenue > 0 ? ((totalRevenue - prevRevenue) / prevRevenue) * 100 : 0;

    const calculateCOGS = (orders: Order[]) => {
        let cost = 0;
        orders.forEach(o => {
            o.items.forEach(item => {
                const menuItem = state.menuItems.find(m => m.id === item.itemId);
                if (menuItem?.recipe) {
                    const itemCost = menuItem.recipe.reduce((sum, rItem) => {
                        const ing = state.ingredients.find(i => i.id === rItem.ingredientId);
                        return sum + (rItem.quantity * (ing?.costPerUnit || 0));
                    }, 0);
                    cost += itemCost * item.quantity;
                }
            });
        });
        return cost;
    };

    const totalCOGS = calculateCOGS(ordersInPeriod);
    const totalOperatingExpenses = expensesInPeriod.reduce((sum, e) => sum + e.amount, 0);
    const grossProfit = totalRevenue - totalCOGS;
    const netProfit = grossProfit - totalOperatingExpenses; // Đây là thu nhập chịu thuế (Taxable Income)
    const netProfitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    // Tax Calculations
    const taxAmount = netProfit > 0 ? netProfit * (taxRate / 100) : 0;
    const profitAfterTax = netProfit - taxAmount;

    // --- 3. ANALYTICS DATA PREP ---
    const salesByCategory = useMemo(() => {
        const data: Record<string, number> = {};
        ordersInPeriod.forEach(o => {
            o.items.forEach(i => {
                const cat = state.menuItems.find(m => m.id === i.itemId)?.category || 'Khác';
                data[cat] = (data[cat] || 0) + (i.price * i.quantity);
            });
        });
        return Object.entries(data).sort((a, b) => b[1] - a[1]);
    }, [ordersInPeriod, state.menuItems]);

    const salesByHour = useMemo(() => {
        const hours = new Array(24).fill(0);
        ordersInPeriod.forEach(o => {
            const h = new Date(o.timestamp).getHours();
            hours[h] += o.total;
        });
        return hours;
    }, [ordersInPeriod]);

    const topProducts = useMemo(() => {
        const prods: Record<string, { name: string, qty: number, rev: number }> = {};
        ordersInPeriod.forEach(o => {
            o.items.forEach(i => {
                if (!prods[i.itemId]) prods[i.itemId] = { name: i.name, qty: 0, rev: 0 };
                prods[i.itemId].qty += i.quantity;
                prods[i.itemId].rev += i.price * i.quantity;
            });
        });
        return Object.values(prods).sort((a, b) => b.qty - a.qty).slice(0, 10);
    }, [ordersInPeriod]);

    // FIX: Dữ liệu đầy đủ cho biểu đồ doanh thu
    const chartData = useMemo(() => {
        const dailyMap: Record<string, number> = {};

        // Khởi tạo tất cả các ngày trong khoảng thời gian được chọn với giá trị 0
        const current = new Date(start);
        while (current.getTime() <= end) {
            const dateStr = current.getDate().toString();
            dailyMap[dateStr] = 0;
            current.setDate(current.getDate() + 1);
        }

        // Đổ dữ liệu thực tế vào map
        ordersInPeriod.forEach(o => {
            const d = new Date(o.timestamp).getDate().toString();
            if (dailyMap[d] !== undefined) {
                dailyMap[d] += o.total;
            }
        });

        // Chuyển sang array và đảm bảo thứ tự ngày (tránh bị nhảy số 10 lên đầu do chuỗi)
        const sortedKeys = Object.keys(dailyMap).sort((a, b) => Number(a) - Number(b));
        const finalData = sortedKeys.map(key => ({ day: key, val: dailyMap[key] }));

        const maxVal = Math.max(...finalData.map(d => d.val), 100000);

        return { data: finalData, maxVal };
    }, [ordersInPeriod, start, end]);

    const forecastData = useMemo(() => {
        const dailyRevenue: Record<string, number> = {};
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const historyOrders = state.orders.filter(o => o.status === OrderStatus.COMPLETED && o.timestamp >= thirtyDaysAgo.getTime());

        historyOrders.forEach(o => {
            const date = new Date(o.timestamp).toLocaleDateString();
            dailyRevenue[date] = (dailyRevenue[date] || 0) + o.total;
        });

        const revenues = Object.values(dailyRevenue);
        const avgDaily = revenues.length > 0 ? revenues.reduce((a, b) => a + b, 0) / revenues.length : 0;

        const forecast = [];
        for (let i = 1; i <= 7; i++) {
            const d = new Date();
            d.setDate(d.getDate() + i);
            const isWeekend = d.getDay() === 0 || d.getDay() === 6;
            const factor = isWeekend ? 1.2 : 0.95;
            const val = avgDaily * factor * (0.9 + Math.random() * 0.2);
            forecast.push({ date: d, value: val });
        }
        return { avgDaily, forecast };
    }, [state.orders]);

    const handleAddExpense = async () => {
        if (!newExpense.name || !newExpense.amount) return;
        try {
            const result = await api.addExpense(newExpense);
            dispatch({ type: 'ADD_EXPENSE', payload: result });
            setIsExpenseModalOpen(false);
            setNewExpense({ name: '', amount: 0, category: 'VARIABLE', date: Date.now() });
            showToast('Đã thêm chi phí', 'success');
        } catch (error: any) {
            showToast(error.message || 'Lỗi khi thêm chi phí', 'error');
        }
    };

    const handleExport = () => {
        let csvContent = "";
        if (activeSubTab === 'TAX') {
            // Export for Tax Reporting
            csvContent = "data:text/csv;charset=utf-8,"
                + "Bao cao thue TNDN\n"
                + `Ky bao cao, ${timeRange}\n`
                + `Ngay xuat, ${new Date().toLocaleDateString('vi-VN')}\n\n`
                + "HANG MUC, GIA TRI (VND)\n"
                + `1. Doanh thu ban hang, ${totalRevenue}\n`
                + `2. Gia von hang ban (COGS), ${totalCOGS}\n`
                + `3. Loi nhuan gop, ${grossProfit}\n`
                + `4. Chi phi hoat dong (Duoc tru), ${totalOperatingExpenses}\n`
                + `5. Thu nhap chiu thue, ${netProfit}\n`
                + `6. Thue suat, ${taxRate}%\n`
                + `7. Thue TNDN phai nop, ${taxAmount}\n`
                + `8. Loi nhuan sau thue, ${profitAfterTax}\n`;
        } else {
            // Standard Sales Export
            csvContent = "data:text/csv;charset=utf-8,"
                + "Date,OrderID,Total,Items\n"
                + ordersInPeriod.map(o => `${new Date(o.timestamp).toLocaleDateString()},${o.id},${o.total},"${o.items.map(i => i.name).join('|')}"`).join("\n");
        }

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `baocao_${activeSubTab.toLowerCase()}_${timeRange}.csv`);
        document.body.appendChild(link);
        link.click();
        showToast('Đã xuất file báo cáo thành công!', 'success');
    };

    const renderTrendIcon = (val: number) => {
        if (val > 0) return <div className="flex items-center text-green-600 text-xs font-bold bg-green-50 px-2 py-1 rounded-full"><TrendingUp size={12} className="mr-1" /> +{val.toFixed(1)}%</div>;
        if (val < 0) return <div className="flex items-center text-red-600 text-xs font-bold bg-red-50 px-2 py-1 rounded-full"><TrendingDown size={12} className="mr-1" /> {val.toFixed(1)}%</div>;
        return <div className="text-gray-400 text-xs">-</div>;
    };

    return (
        <div className="h-full flex flex-col p-6 animate-in fade-in bg-[#fdfcfb] overflow-y-auto">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <BarChart3 className="text-primary-600" /> Báo Cáo Kinh Doanh
                    </h1>
                    <p className="text-gray-500 text-sm">Phân tích hiệu quả hoạt động và tài chính</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <div className="bg-white border p-1 rounded-xl flex shadow-sm">
                        {['TODAY', 'WEEK', 'MONTH', 'YEAR'].map((r) => (
                            <button
                                key={r}
                                onClick={() => setTimeRange(r as TimeRange)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${timeRange === r ? 'bg-primary-100 text-primary-800' : 'text-gray-500 hover:bg-gray-50'}`}
                            >
                                {r === 'TODAY' ? 'Hôm nay' : r === 'WEEK' ? 'Tuần' : r === 'MONTH' ? 'Tháng' : 'Năm'}
                            </button>
                        ))}
                    </div>
                    <button onClick={handleExport} className="bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-gray-50 text-sm shadow-sm">
                        <Download size={16} /> Xuất File
                    </button>
                </div>
            </header>

            <div className="flex border-b border-gray-200 mb-6 space-x-6 overflow-x-auto">
                <button onClick={() => setActiveSubTab('OVERVIEW')} className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeSubTab === 'OVERVIEW' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                    <LayoutDashboard size={18} /> Tổng quan
                </button>
                <button onClick={() => setActiveSubTab('SALES')} className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeSubTab === 'SALES' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                    <Clock size={18} /> Bán hàng
                </button>
                <button onClick={() => setActiveSubTab('PROFIT')} className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeSubTab === 'PROFIT' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                    <Wallet size={18} /> Lợi nhuận
                </button>
                <button onClick={() => setActiveSubTab('TAX')} className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeSubTab === 'TAX' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                    <Landmark size={18} /> Báo cáo Thuế
                </button>
                <button onClick={() => setActiveSubTab('FORECAST')} className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeSubTab === 'FORECAST' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                    <BrainCircuit size={18} /> AI Dự báo
                </button>
            </div>

            {activeSubTab === 'OVERVIEW' && (
                <div className="space-y-6 animate-in slide-in-from-bottom-2 fade-in">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-2">
                                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><DollarSign size={20} /></div>
                                {renderTrendIcon(revenueGrowth)}
                            </div>
                            <p className="text-gray-500 text-xs font-bold uppercase tracking-wide">Tổng doanh thu</p>
                            <h3 className="text-2xl font-bold text-gray-800">{totalRevenue.toLocaleString()}đ</h3>
                        </div>
                        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-2">
                                <div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><FileText size={20} /></div>
                                <span className="text-xs font-bold text-gray-400">Đơn hàng</span>
                            </div>
                            <p className="text-gray-500 text-xs font-bold uppercase tracking-wide">Số lượng đơn</p>
                            <h3 className="text-2xl font-bold text-gray-800">{ordersInPeriod.length}</h3>
                        </div>
                        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-2">
                                <div className="p-2 bg-orange-50 text-orange-600 rounded-lg"><PieChart size={20} /></div>
                                <span className="text-xs font-bold text-gray-400">Trung bình</span>
                            </div>
                            <p className="text-gray-500 text-xs font-bold uppercase tracking-wide">Giá trị đơn TB</p>
                            <h3 className="text-2xl font-bold text-gray-800">{ordersInPeriod.length > 0 ? (totalRevenue / ordersInPeriod.length).toLocaleString() : 0}đ</h3>
                        </div>
                        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-2">
                                <div className="p-2 bg-green-50 text-green-600 rounded-lg"><Wallet size={20} /></div>
                                <span className="text-xs font-bold text-gray-400">Thực nhận</span>
                            </div>
                            <p className="text-gray-500 text-xs font-bold uppercase tracking-wide">Lợi nhuận ròng</p>
                            <h3 className={`text-2xl font-bold ${netProfit >= 0 ? 'text-green-600' : 'text-red-500'}`}>{netProfit.toLocaleString()}đ</h3>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2"><TrendingUp size={20} /> Xu hướng doanh thu (Theo ngày)</h3>
                            <div className="h-64 flex items-end gap-1 px-2">
                                {chartData.data.map((item) => (
                                    <div key={item.day} className="flex-1 flex flex-col justify-end items-center group relative h-full">
                                        <div
                                            className="w-full bg-blue-500 rounded-t-sm transition-all hover:bg-blue-600 min-h-[1px]"
                                            style={{ height: `${Math.max((item.val / chartData.maxVal) * 100, 1)}%`, minWidth: '4px' }}
                                        ></div>
                                        <span className={`text-[9px] text-gray-400 mt-2 ${chartData.data.length > 15 && Number(item.day) % 2 !== 0 ? 'hidden md:block' : ''}`}>{item.day}</span>
                                        <div className="absolute bottom-full mb-1 bg-gray-800 text-white text-[10px] p-2 rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-10 shadow-xl">
                                            Ngày {item.day}: <span className="font-bold">{item.val.toLocaleString()}đ</span>
                                        </div>
                                    </div>
                                ))}
                                {ordersInPeriod.length === 0 && <div className="w-full h-full flex items-center justify-center text-gray-300 italic">Không có dữ liệu trong khoảng thời gian này</div>}
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            <h3 className="font-bold text-gray-800 mb-4">Phương thức thanh toán</h3>
                            <div className="space-y-4">
                                {[PaymentMethod.CASH, PaymentMethod.TRANSFER, PaymentMethod.CARD].map(method => {
                                    const amount = ordersInPeriod.filter(o => o.paymentMethod === method).reduce((sum, o) => sum + o.total, 0);
                                    const percent = totalRevenue > 0 ? (amount / totalRevenue) * 100 : 0;
                                    return (
                                        <div key={method}>
                                            <div className="flex justify-between text-sm mb-1">
                                                <span className="font-medium text-gray-600">{method === 'CASH' ? 'Tiền mặt' : method === 'TRANSFER' ? 'Chuyển khoản' : 'Thẻ'}</span>
                                                <span className="font-bold text-gray-800">{amount.toLocaleString()}đ ({percent.toFixed(0)}%)</span>
                                            </div>
                                            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                                <div className={`h-full ${method === 'CASH' ? 'bg-green-500' : method === 'TRANSFER' ? 'bg-blue-500' : 'bg-purple-500'}`} style={{ width: `${percent}%` }}></div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeSubTab === 'SALES' && (
                <div className="space-y-6 animate-in slide-in-from-bottom-2 fade-in">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><ArrowUpRight className="text-green-600" /> Top 10 Món Bán Chạy</h3>
                            <div className="overflow-y-auto max-h-[300px]">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-gray-50 text-gray-500 sticky top-0">
                                        <tr><th className="p-3">Tên món</th><th className="p-3 text-right">SL</th><th className="p-3 text-right">Doanh thu</th></tr>
                                    </thead>
                                    <tbody>
                                        {topProducts.map((p, i) => (
                                            <tr key={i} className="border-b border-gray-50 hover:bg-gray-50">
                                                <td className="p-3 font-medium flex items-center gap-2">
                                                    <span className={`w-5 h-5 rounded flex items-center justify-center text-xs font-bold ${i < 3 ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'}`}>{i + 1}</span>
                                                    {p.name}
                                                </td>
                                                <td className="p-3 text-right">{p.qty}</td>
                                                <td className="p-3 text-right font-bold">{p.rev.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Clock className="text-orange-600" /> Khung Giờ Cao Điểm</h3>
                            <div className="h-64 flex items-end gap-1">
                                {salesByHour.map((val, h) => {
                                    const maxH = Math.max(...salesByHour, 1);
                                    return (
                                        <div key={h} className="flex-1 flex flex-col justify-end items-center group relative h-full">
                                            <div
                                                className={`w-full rounded-t-sm transition-all hover:opacity-80 min-w-[8px] ${val > maxH * 0.8 ? 'bg-red-500' : val > maxH * 0.5 ? 'bg-orange-400' : 'bg-blue-300'}`}
                                                style={{ height: `${(val / maxH) * 100}%` }}
                                            ></div>
                                            <span className="text-[9px] text-gray-400 mt-1 md:block hidden">{h}h</span>
                                            <div className="absolute bottom-full mb-1 bg-gray-800 text-white text-xs p-2 rounded opacity-0 group-hover:opacity-100 pointer-events-none z-10 whitespace-nowrap">
                                                {h}:00 - {val.toLocaleString()}đ
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeSubTab === 'PROFIT' && (
                <div className="space-y-6 animate-in slide-in-from-bottom-2 fade-in">
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                            <h3 className="font-bold text-xl text-gray-800">Báo cáo Kết quả Kinh doanh</h3>
                            <button onClick={() => setIsExpenseModalOpen(true)} className="bg-red-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-red-700 shadow-sm text-sm">
                                <Plus size={16} /> Thêm chi phí
                            </button>
                        </div>
                        <div className="p-6 space-y-2">
                            <div className="flex justify-between items-center py-2 border-b border-gray-50">
                                <span className="font-bold text-gray-700 text-lg">Doanh thu thuần</span>
                                <span className="font-bold text-blue-700 text-xl">{totalRevenue.toLocaleString()}đ</span>
                            </div>
                            <div className="flex justify-between items-center py-2 text-red-600 pl-4 border-l-4 border-red-100">
                                <span>(-) Giá vốn hàng bán (COGS)</span>
                                <span>-{totalCOGS.toLocaleString()}đ</span>
                            </div>
                            <div className="flex justify-between items-center py-2 bg-gray-50 px-4 rounded-lg font-bold">
                                <span>= Lợi nhuận gộp</span>
                                <span>{grossProfit.toLocaleString()}đ</span>
                            </div>
                            <div className="py-2 pl-4 border-l-4 border-orange-100 space-y-1">
                                <div className="flex justify-between items-center text-orange-700 font-medium">
                                    <span>(-) Chi phí vận hành</span>
                                    <span>-{totalOperatingExpenses.toLocaleString()}đ</span>
                                </div>
                            </div>
                            <div className={`flex justify-between items-center py-4 px-6 rounded-xl mt-4 text-white shadow-lg
                          ${netProfit >= 0 ? 'bg-gradient-to-r from-green-600 to-emerald-600' : 'bg-gradient-to-r from-red-600 to-rose-600'}
                      `}>
                                <div>
                                    <span className="block text-sm opacity-90 uppercase font-bold tracking-wider">Lợi nhuận ròng</span>
                                    <span className="text-3xl font-bold">{netProfit.toLocaleString()}đ</span>
                                </div>
                                <div className="text-right">
                                    <span className="block text-sm opacity-90">Tỷ suất lợi nhuận</span>
                                    <span className="text-2xl font-bold">{netProfitMargin.toFixed(1)}%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* --- NEW TAX TAB --- */}
            {activeSubTab === 'TAX' && (
                <div className="space-y-6 animate-in slide-in-from-bottom-2 fade-in">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Summary Cards */}
                        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                            <p className="text-gray-500 font-bold text-xs uppercase mb-1">Doanh thu chịu thuế</p>
                            <p className="text-2xl font-bold text-gray-800">{totalRevenue.toLocaleString()}đ</p>
                        </div>
                        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                            <p className="text-gray-500 font-bold text-xs uppercase mb-1">Chi phí được trừ</p>
                            <p className="text-2xl font-bold text-red-600">{(totalCOGS + totalOperatingExpenses).toLocaleString()}đ</p>
                            <p className="text-xs text-gray-400 mt-1">Bao gồm giá vốn & chi phí vận hành</p>
                        </div>
                        <div className="bg-blue-50 p-6 rounded-3xl border border-blue-100 shadow-sm">
                            <p className="text-blue-600 font-bold text-xs uppercase mb-1">Thu nhập tính thuế</p>
                            <p className="text-2xl font-bold text-blue-800">{netProfit.toLocaleString()}đ</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-[32px] border border-gray-100 shadow-lg overflow-hidden flex flex-col md:flex-row">
                        {/* Calculator Side */}
                        <div className="p-8 md:w-1/2 bg-gray-50 border-r border-gray-100 flex flex-col justify-center">
                            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                                <Calculator size={24} className="text-primary-600" /> Tính thuế TNDN
                            </h3>

                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-bold text-gray-600 mb-2">Thuế suất (%)</label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            value={taxRate}
                                            onChange={(e) => setTaxRate(Number(e.target.value))}
                                            className="w-full p-4 text-xl font-bold border-2 border-gray-200 rounded-2xl focus:border-primary-500 outline-none pr-12"
                                        />
                                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">%</span>
                                    </div>
                                    <p className="text-xs text-gray-400 mt-2 italic">Mức phổ thông hiện nay là 20%</p>
                                </div>

                                <div className="bg-white p-6 rounded-2xl border-2 border-primary-100">
                                    <p className="text-sm font-bold text-gray-500 uppercase mb-1">Tiền thuế phải nộp (Dự kiến)</p>
                                    <p className="text-4xl font-bold text-primary-700">{Math.max(0, taxAmount).toLocaleString()}đ</p>
                                </div>
                            </div>
                        </div>

                        {/* Result Side */}
                        <div className="p-8 md:w-1/2 flex flex-col justify-center bg-white relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-8 opacity-5">
                                <Landmark size={200} />
                            </div>

                            <div className="relative z-10">
                                <h3 className="text-lg font-bold text-gray-400 mb-2 uppercase tracking-widest">Lợi nhuận thực tế</h3>
                                <p className="text-5xl md:text-6xl font-black text-green-600 mb-4 tracking-tight">
                                    {profitAfterTax.toLocaleString()}đ
                                </p>
                                <p className="text-gray-500 font-medium">Sau khi trừ các khoản chi phí và nghĩa vụ thuế.</p>

                                <div className="mt-8 pt-8 border-t border-gray-100">
                                    <button
                                        onClick={handleExport}
                                        className="bg-gray-900 text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-3 hover:bg-gray-800 transition shadow-xl"
                                    >
                                        <Printer size={20} /> Xuất báo cáo Thuế
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Detailed Breakdown */}
                    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                        <h3 className="font-bold text-gray-800 mb-4">Chi tiết cấu thành</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
                                    <tr>
                                        <th className="p-3">Hạng mục</th>
                                        <th className="p-3 text-right">Giá trị</th>
                                        <th className="p-3 text-right">Tỷ trọng / Doanh thu</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    <tr>
                                        <td className="p-3 font-bold text-gray-700">1. Tổng doanh thu</td>
                                        <td className="p-3 text-right font-bold">{totalRevenue.toLocaleString()}đ</td>
                                        <td className="p-3 text-right">100%</td>
                                    </tr>
                                    <tr>
                                        <td className="p-3 pl-6 text-gray-600">(-) Giá vốn hàng bán</td>
                                        <td className="p-3 text-right text-red-500">-{totalCOGS.toLocaleString()}đ</td>
                                        <td className="p-3 text-right text-gray-500">{totalRevenue > 0 ? ((totalCOGS / totalRevenue) * 100).toFixed(1) : 0}%</td>
                                    </tr>
                                    <tr>
                                        <td className="p-3 pl-6 text-gray-600">(-) Chi phí vận hành</td>
                                        <td className="p-3 text-right text-red-500">-{totalOperatingExpenses.toLocaleString()}đ</td>
                                        <td className="p-3 text-right text-gray-500">{totalRevenue > 0 ? ((totalOperatingExpenses / totalRevenue) * 100).toFixed(1) : 0}%</td>
                                    </tr>
                                    <tr className="bg-blue-50/50">
                                        <td className="p-3 font-bold text-blue-800">2. Thu nhập chịu thuế</td>
                                        <td className="p-3 text-right font-bold text-blue-800">{netProfit.toLocaleString()}đ</td>
                                        <td className="p-3 text-right font-bold text-blue-800">{netProfitMargin.toFixed(1)}%</td>
                                    </tr>
                                    <tr>
                                        <td className="p-3 pl-6 text-gray-600">(-) Thuế TNDN ({taxRate}%)</td>
                                        <td className="p-3 text-right text-red-600 font-bold">-{Math.max(0, taxAmount).toLocaleString()}đ</td>
                                        <td className="p-3 text-right text-gray-500">-</td>
                                    </tr>
                                    <tr className="bg-green-50">
                                        <td className="p-3 font-bold text-green-800 text-lg">3. Lợi nhuận sau thuế</td>
                                        <td className="p-3 text-right font-bold text-green-800 text-lg">{profitAfterTax.toLocaleString()}đ</td>
                                        <td className="p-3 text-right font-bold text-green-800">
                                            {totalRevenue > 0 ? ((profitAfterTax / totalRevenue) * 100).toFixed(1) : 0}%
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {activeSubTab === 'FORECAST' && (
                <div className="space-y-6 animate-in slide-in-from-bottom-2 fade-in">
                    <div className="bg-gradient-to-br from-indigo-900 to-purple-900 p-8 rounded-3xl text-white shadow-2xl relative overflow-hidden">
                        <BrainCircuit className="absolute -right-10 -bottom-10 w-64 h-64 text-white opacity-10" />
                        <div className="relative z-10">
                            <h3 className="text-2xl font-bold mb-2 flex items-center gap-2"><BrainCircuit /> AI Dự Báo Doanh Thu</h3>
                            <p className="text-indigo-200 mb-8 max-w-lg">Dựa trên dữ liệu bán hàng 30 ngày qua, hệ thống dự báo xu hướng doanh thu trong 7 ngày tới.</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-end">
                                <div>
                                    <p className="text-sm font-bold text-indigo-300 uppercase mb-1">Doanh thu trung bình / ngày</p>
                                    <p className="text-4xl font-bold">{Math.round(forecastData.avgDaily).toLocaleString()}đ</p>
                                </div>
                                <div className="h-40 flex items-end gap-2">
                                    {forecastData.forecast.map((d, i) => (
                                        <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                                            <div
                                                className="w-full bg-indigo-400 rounded-t-md hover:bg-indigo-300 transition-all opacity-80 hover:opacity-100"
                                                style={{ height: `${(d.value / (forecastData.avgDaily * 2)) * 100}%` }}
                                            ></div>
                                            <span className="text-[10px] text-indigo-300">{d.date.getDate()}/{d.date.getMonth() + 1}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {isExpenseModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-sm p-6 animate-in zoom-in-95">
                        <h3 className="font-bold text-lg mb-4">Thêm khoản chi</h3>
                        <div className="space-y-3">
                            <input value={newExpense.name} onChange={e => setNewExpense({ ...newExpense, name: e.target.value })} className="w-full p-2 border rounded" placeholder="Tên khoản chi (VD: Tiền điện)" />
                            <input type="number" value={newExpense.amount} onChange={e => setNewExpense({ ...newExpense, amount: Number(e.target.value) })} className="w-full p-2 border rounded" placeholder="Số tiền" />
                            <select value={newExpense.category} onChange={e => setNewExpense({ ...newExpense, category: e.target.value as any })} className="w-full p-2 border rounded bg-white">
                                <option value="VARIABLE">Biến phí (Điện, nước...)</option>
                                <option value="FIXED">Định phí (Mặt bằng...)</option>
                                <option value="MARKETING">Marketing</option>
                            </select>
                            <input type="date" value={new Date(newExpense.date!).toISOString().split('T')[0]} onChange={e => setNewExpense({ ...newExpense, date: new Date(e.target.value).getTime() })} className="w-full p-2 border rounded" />
                        </div>
                        <div className="flex justify-end gap-2 mt-6">
                            <button onClick={() => setIsExpenseModalOpen(false)} className="px-4 py-2 text-gray-600">Hủy</button>
                            <button onClick={handleAddExpense} className="px-4 py-2 bg-red-600 text-white rounded font-bold">Thêm</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
