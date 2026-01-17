
import React, { useState, useMemo } from 'react';
import { useAppContext, useToast } from '../../App';
import { Ingredient, InventoryTransaction, OrderStatus } from '../../types';
import { api } from '../../services/api';
import { Archive, Plus, Minus, FileText, Search, AlertTriangle, ArrowUpRight, ArrowDownLeft, RefreshCcw, Save, History, Scale, Filter } from 'lucide-react';

export const InventoryTab: React.FC = () => {
    const { state, dispatch } = useAppContext();
    const { showToast } = useToast();

    const [activeView, setActiveView] = useState<'STOCK' | 'HISTORY' | 'USAGE'>('STOCK');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedIngredient, setSelectedIngredient] = useState<Ingredient | null>(null);

    // Action Modal State
    const [actionType, setActionType] = useState<'IMPORT' | 'EXPORT' | 'ADJUSTMENT' | null>(null);
    const [inputQty, setInputQty] = useState<number>(0);
    const [inputCost, setInputCost] = useState<number>(0);
    const [inputReason, setInputReason] = useState('');

    // --- FILTERED DATA ---
    const filteredIngredients = state.ingredients.filter(i =>
        i.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const lowStockItems = state.ingredients.filter(i => i.currentStock <= i.minStock);

    // --- CALCULATE USAGE (THEORETICAL) ---
    const usageReport = useMemo(() => {
        // 1. Get all completed orders (In a real app, filter by date range)
        const completedOrders = state.orders.filter(o => o.status === OrderStatus.COMPLETED);

        const usageMap: Record<string, number> = {}; // ingredientId -> totalQuantity

        completedOrders.forEach(order => {
            order.items.forEach(orderItem => {
                // Find the menu item definition to get the recipe
                const menuItem = state.menuItems.find(m => m.id === orderItem.itemId);

                if (menuItem && menuItem.recipe) {
                    menuItem.recipe.forEach(recipeItem => {
                        const totalNeeded = recipeItem.quantity * orderItem.quantity;
                        usageMap[recipeItem.ingredientId] = (usageMap[recipeItem.ingredientId] || 0) + totalNeeded;
                    });
                }
            });
        });

        // Map back to ingredient details
        return Object.entries(usageMap).map(([ingId, qty]) => {
            const ing = state.ingredients.find(i => i.id === ingId);
            return {
                id: ingId,
                name: ing?.name || 'Unknown',
                unit: ing?.unit || '',
                expectedUsage: qty,
                currentStock: ing?.currentStock || 0,
                costPerUnit: ing?.costPerUnit || 0
            };
        }).sort((a, b) => b.expectedUsage - a.expectedUsage);

    }, [state.orders, state.menuItems, state.ingredients]);

    // --- ACTIONS ---
    const handleOpenAction = (ingredient: Ingredient, type: 'IMPORT' | 'EXPORT' | 'ADJUSTMENT') => {
        setSelectedIngredient(ingredient);
        setActionType(type);
        setInputQty(0);
        setInputCost(ingredient.costPerUnit || 0);
        setInputReason('');
    };

    const handleSubmitAction = async () => {
        if (!selectedIngredient || !actionType || inputQty <= 0) {
            if (actionType === 'ADJUSTMENT' && inputQty >= 0) { /* Allow 0 for adjustment */ }
            else { showToast('Vui lòng nhập số lượng hợp lệ', 'error'); return; }
        }

        const tx: InventoryTransaction = {
            id: `tx_${Date.now()}`,
            ingredientId: selectedIngredient.id,
            type: actionType,
            quantity: inputQty,
            cost: actionType === 'IMPORT' ? inputCost : undefined,
            date: Date.now(),
            reason: inputReason,
            staffId: 'current_user' // In real app, get from auth
        };

        try {
            const result = await api.addInventoryTransaction(tx);
            dispatch({ type: 'ADD_INVENTORY_TX', payload: result });
            showToast('Giao dịch thành công', 'success');
            setActionType(null);
        } catch (error: any) {
            showToast(error.message || 'Lỗi khi thực hiện giao dịch', 'error');
        }
    };

    // --- RENDER HELPERS ---
    const renderStockList = () => (
        <div className="flex-1 overflow-hidden flex flex-col">
            {lowStockItems.length > 0 && (
                <div className="mb-6 bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-start gap-3">
                    <AlertTriangle className="text-orange-600 shrink-0" />
                    <div>
                        <h4 className="font-bold text-orange-800">Cảnh báo tồn kho thấp</h4>
                        <p className="text-sm text-orange-700 mt-1">
                            Các nguyên liệu sau cần nhập thêm: {lowStockItems.map(i => i.name).join(', ')}
                        </p>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex-1 flex flex-col">
                <div className="p-4 border-b border-gray-100 flex gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            className="w-full pl-10 p-2 border rounded-xl bg-gray-50"
                            placeholder="Tìm kiếm nguyên liệu..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button onClick={() => {/* Add New Item Logic */ }} className="px-4 py-2 bg-primary-600 text-white rounded-xl font-bold flex items-center gap-2">
                        <Plus size={18} /> Thêm mới
                    </button>
                </div>

                <div className="overflow-y-auto flex-1">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 text-gray-500 text-sm border-b border-gray-100 sticky top-0">
                            <tr>
                                <th className="p-4">Tên nguyên liệu</th>
                                <th className="p-4 text-center">Đơn vị</th>
                                <th className="p-4 text-right">Giá vốn TB</th>
                                <th className="p-4 text-center">Tồn kho</th>
                                <th className="p-4 text-center">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredIngredients.map(item => (
                                <tr key={item.id} className="hover:bg-gray-50 group">
                                    <td className="p-4 font-bold text-gray-800">{item.name}</td>
                                    <td className="p-4 text-center text-gray-500">{item.unit}</td>
                                    <td className="p-4 text-right font-mono">{item.costPerUnit.toLocaleString()}đ</td>
                                    <td className="p-4 text-center">
                                        <span className={`px-3 py-1 rounded-full text-sm font-bold 
                                          ${item.currentStock <= item.minStock ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}
                                      `}>
                                            {item.currentStock.toLocaleString()}
                                        </span>
                                    </td>
                                    <td className="p-4 flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => handleOpenAction(item, 'IMPORT')} className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100" title="Nhập hàng">
                                            <ArrowDownLeft size={18} />
                                        </button>
                                        <button onClick={() => handleOpenAction(item, 'EXPORT')} className="p-2 bg-orange-50 text-orange-600 rounded-lg hover:bg-orange-100" title="Xuất hủy/Dùng">
                                            <ArrowUpRight size={18} />
                                        </button>
                                        <button onClick={() => handleOpenAction(item, 'ADJUSTMENT')} className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200" title="Kiểm kê">
                                            <RefreshCcw size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );

    const renderHistory = () => (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex-1">
            <table className="w-full text-left">
                <thead className="bg-gray-50 text-gray-500 text-sm border-b border-gray-100">
                    <tr>
                        <th className="p-4">Thời gian</th>
                        <th className="p-4">Nguyên liệu</th>
                        <th className="p-4 text-center">Loại GD</th>
                        <th className="p-4 text-right">Số lượng</th>
                        <th className="p-4">Lý do</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {state.inventoryHistory.slice().reverse().map(tx => {
                        const item = state.ingredients.find(i => i.id === tx.ingredientId);
                        return (
                            <tr key={tx.id} className="hover:bg-gray-50">
                                <td className="p-4 text-sm text-gray-500">{new Date(tx.date).toLocaleString()}</td>
                                <td className="p-4 font-medium">{item?.name || 'Unknown'}</td>
                                <td className="p-4 text-center">
                                    <span className={`px-2 py-1 rounded text-xs font-bold
                                      ${tx.type === 'IMPORT' ? 'bg-blue-100 text-blue-700' : ''}
                                      ${tx.type === 'EXPORT' ? 'bg-orange-100 text-orange-700' : ''}
                                      ${tx.type === 'ADJUSTMENT' ? 'bg-purple-100 text-purple-700' : ''}
                                  `}>
                                        {tx.type === 'IMPORT' ? 'NHẬP' : tx.type === 'EXPORT' ? 'XUẤT' : 'KIỂM KÊ'}
                                    </span>
                                </td>
                                <td className="p-4 text-right font-bold">
                                    {tx.type === 'EXPORT' ? '-' : ''}{tx.quantity} {item?.unit}
                                </td>
                                <td className="p-4 text-sm text-gray-500 italic">{tx.reason || '-'}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );

    const renderUsageReport = () => (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex-1 flex flex-col">
            <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                <div>
                    <h3 className="font-bold text-gray-800">Báo cáo tiêu hao nguyên liệu</h3>
                    <p className="text-xs text-gray-500">Dựa trên công thức (Recipe) của các món đã bán</p>
                </div>
                <div className="text-xs font-medium bg-white px-3 py-1 rounded-lg border border-gray-200">
                    Phạm vi: Toàn thời gian (Demo)
                </div>
            </div>
            <div className="flex-1 overflow-y-auto">
                <table className="w-full text-left">
                    <thead className="bg-white text-gray-500 text-sm border-b border-gray-100 sticky top-0">
                        <tr>
                            <th className="p-4">Nguyên liệu</th>
                            <th className="p-4 text-center">Đơn vị</th>
                            <th className="p-4 text-right">Lý thuyết (Đã bán)</th>
                            <th className="p-4 text-right">Chi phí dự kiến</th>
                            <th className="p-4 text-center">Tồn thực tế</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {usageReport.length === 0 ? (
                            <tr><td colSpan={5} className="p-8 text-center text-gray-400">Chưa có dữ liệu bán hàng có công thức</td></tr>
                        ) : (
                            usageReport.map(item => (
                                <tr key={item.id} className="hover:bg-gray-50">
                                    <td className="p-4 font-bold text-gray-800">{item.name}</td>
                                    <td className="p-4 text-center text-gray-500">{item.unit}</td>
                                    <td className="p-4 text-right font-bold text-blue-700">
                                        {item.expectedUsage.toLocaleString(undefined, { maximumFractionDigits: 3 })}
                                    </td>
                                    <td className="p-4 text-right text-gray-600 font-mono">
                                        {(item.expectedUsage * item.costPerUnit).toLocaleString()}đ
                                    </td>
                                    <td className="p-4 text-center">
                                        <span className={`px-2 py-1 rounded text-xs font-bold ${item.currentStock < item.expectedUsage ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
                                            {item.currentStock.toLocaleString()}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );

    return (
        <div className="h-full flex flex-col p-6 animate-in fade-in bg-[#fdfcfb]">
            <header className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <Archive className="text-primary-600" /> Quản lý Kho & Nguyên liệu
                    </h1>
                    <p className="text-gray-500">Theo dõi tồn kho, nhập xuất và kiểm kê</p>
                </div>
                <div className="flex bg-white p-1 rounded-xl border border-gray-200 shadow-sm">
                    <button onClick={() => setActiveView('STOCK')} className={`px-4 py-2 rounded-lg font-bold text-sm transition ${activeView === 'STOCK' ? 'bg-primary-100 text-primary-700' : 'text-gray-500 hover:bg-gray-50'}`}>Tồn kho</button>
                    <button onClick={() => setActiveView('USAGE')} className={`px-4 py-2 rounded-lg font-bold text-sm transition ${activeView === 'USAGE' ? 'bg-primary-100 text-primary-700' : 'text-gray-500 hover:bg-gray-50'}`}>Tiêu hao</button>
                    <button onClick={() => setActiveView('HISTORY')} className={`px-4 py-2 rounded-lg font-bold text-sm transition ${activeView === 'HISTORY' ? 'bg-primary-100 text-primary-700' : 'text-gray-500 hover:bg-gray-50'}`}>Lịch sử</button>
                </div>
            </header>

            {activeView === 'STOCK' && renderStockList()}
            {activeView === 'HISTORY' && renderHistory()}
            {activeView === 'USAGE' && renderUsageReport()}

            {/* Action Modal */}
            {actionType && selectedIngredient && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-md p-6 animate-in zoom-in-95 shadow-2xl">
                        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                            {actionType === 'IMPORT' && <ArrowDownLeft className="text-blue-600" />}
                            {actionType === 'EXPORT' && <ArrowUpRight className="text-orange-600" />}
                            {actionType === 'ADJUSTMENT' && <RefreshCcw className="text-purple-600" />}
                            {actionType === 'IMPORT' ? 'Nhập kho' : actionType === 'EXPORT' ? 'Xuất kho / Hủy' : 'Kiểm kê (Điều chỉnh)'}
                            : {selectedIngredient.name}
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1">
                                    {actionType === 'ADJUSTMENT' ? 'Số lượng thực tế' : 'Số lượng'} ({selectedIngredient.unit})
                                </label>
                                <input
                                    type="number"
                                    className="w-full p-3 border rounded-xl font-bold text-lg"
                                    value={inputQty}
                                    onChange={e => setInputQty(Number(e.target.value))}
                                    autoFocus
                                />
                            </div>

                            {actionType === 'IMPORT' && (
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Giá nhập đơn vị (VNĐ)</label>
                                    <input
                                        type="number"
                                        className="w-full p-3 border rounded-xl"
                                        value={inputCost}
                                        onChange={e => setInputCost(Number(e.target.value))}
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1">Lý do / Ghi chú</label>
                                <textarea
                                    className="w-full p-3 border rounded-xl"
                                    placeholder={actionType === 'IMPORT' ? 'Nhập từ NCC...' : 'Hư hỏng, hết hạn...'}
                                    value={inputReason}
                                    onChange={e => setInputReason(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setActionType(null)} className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold">Hủy</button>
                            <button onClick={handleSubmitAction} className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-bold shadow-lg shadow-primary-200">Xác nhận</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
