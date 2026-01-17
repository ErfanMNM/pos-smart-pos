/**
 * QuickOrderModal - Used by POSView for cashiers to quickly add orders to tables
 */

import React, { useState } from 'react';
import { useAppContext, useToast } from '../App';
import { OrderItem, OrderType, OrderStatus, Table, MenuItem, Topping, ItemSize, SugarLevel, IceLevel } from '../types';
import { api, getCurrentBranchId } from '../services/api';
import { CATEGORIES, SUGAR_OPTIONS, ICE_OPTIONS, TOPPING_OPTIONS, DRINK_CATEGORIES } from '../constants';
import { calculateCartTotal } from '../promotionLogic';
import { X, Plus, Minus, Trash2, Send, Coffee, Search, Loader2, Check } from 'lucide-react';

interface QuickOrderModalProps {
    table: Table;
    existingOrderId?: string;
    existingItems?: OrderItem[];
    onClose: () => void;
    onOrderCreated: () => void;
}

export const QuickOrderModal: React.FC<QuickOrderModalProps> = ({
    table,
    existingOrderId,
    existingItems = [],
    onClose,
    onOrderCreated
}) => {
    const { state, dispatch } = useAppContext();
    const { showToast } = useToast();

    const [selectedCategory, setSelectedCategory] = useState('Tất cả');
    const [cart, setCart] = useState<OrderItem[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Customization state
    const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
    const [tempSugar, setTempSugar] = useState<SugarLevel>('100%');
    const [tempIce, setTempIce] = useState<IceLevel>('100%');
    const [tempToppings, setTempToppings] = useState<Topping[]>([]);
    const [tempSize, setTempSize] = useState<ItemSize | undefined>(undefined);
    const [tempNote, setTempNote] = useState('');

    const menuItems = state.menuItems;
    const promotions = state.promotions;

    // Filter menu items
    let filteredItems = selectedCategory === 'Tất cả'
        ? menuItems
        : menuItems.filter(item => item.category === selectedCategory);

    if (searchQuery.trim()) {
        filteredItems = filteredItems.filter(item =>
            item.name.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }

    const handleItemClick = (item: MenuItem) => {
        if (DRINK_CATEGORIES.includes(item.category) || (item.sizes && item.sizes.length > 0)) {
            setCustomizingItem(item);
            setTempSugar('100%');
            setTempIce('100%');
            setTempToppings([]);
            setTempNote('');
            setTempSize(item.sizes && item.sizes.length > 0 ? item.sizes[0] : undefined);
        } else {
            addToCartDirect(item);
        }
    };

    const addToCartDirect = (item: MenuItem) => {
        const existing = cart.find(c => c.itemId === item.id && !c.sugar && !c.ice && !c.toppings?.length && !c.size);
        if (existing) {
            setCart(prev => prev.map(c => c === existing ? { ...c, quantity: c.quantity + 1 } : c));
        } else {
            setCart(prev => [...prev, { itemId: item.id, name: item.name, price: item.price, quantity: 1 }]);
        }
        showToast(`+1 ${item.name}`, 'success');
    };

    const toggleTopping = (topping: Topping) => {
        setTempToppings(prev =>
            prev.find(t => t.id === topping.id)
                ? prev.filter(t => t.id !== topping.id)
                : [...prev, topping]
        );
    };

    const confirmCustomization = () => {
        if (!customizingItem) return;
        const toppingPrice = tempToppings.reduce((sum, t) => sum + t.price, 0);
        const sizePrice = tempSize ? tempSize.priceAdjustment : 0;
        const finalPrice = customizingItem.price + toppingPrice + sizePrice;

        const newItem: OrderItem = {
            itemId: customizingItem.id,
            name: customizingItem.name,
            price: finalPrice,
            quantity: 1,
            note: tempNote || undefined,
            sugar: DRINK_CATEGORIES.includes(customizingItem.category) ? tempSugar : undefined,
            ice: DRINK_CATEGORIES.includes(customizingItem.category) ? tempIce : undefined,
            toppings: tempToppings.length > 0 ? tempToppings : undefined,
            size: tempSize
        };

        setCart(prev => [...prev, newItem]);
        setCustomizingItem(null);
        showToast(`Đã thêm ${customizingItem.name}`, 'success');
    };

    const removeFromCart = (index: number) => {
        setCart(prev => prev.filter((_, i) => i !== index));
    };

    const updateQuantity = (index: number, delta: number) => {
        setCart(prev => prev.map((item, i) => {
            if (i !== index) return item;
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : item;
        }).filter(item => item.quantity > 0));
    };

    const combinedItems = [...existingItems, ...cart];
    const { subtotal, discount, finalTotal } = calculateCartTotal(combinedItems, menuItems, promotions);

    const handleSubmit = async () => {
        if (cart.length === 0) return;
        setIsSubmitting(true);

        // Determine if this is a take-away order (table.id is empty)
        const isTakeAway = !table.id;

        try {
            if (existingOrderId) {
                // Update existing order
                const calc = calculateCartTotal(combinedItems, menuItems, promotions);
                await api.updateOrderItems(existingOrderId, combinedItems, calc.finalTotal, calc.discount);
                dispatch({
                    type: 'UPDATE_ORDER_ITEMS',
                    payload: { orderId: existingOrderId, items: combinedItems, total: calc.finalTotal, discount: calc.discount }
                });
                showToast('Đã thêm món vào đơn!', 'success');
            } else {
                // Create new order
                const calc = calculateCartTotal(cart, menuItems, promotions);
                const newOrder = {
                    id: `dh-${Date.now()}`,
                    tableId: isTakeAway ? undefined : table.id,
                    branchId: getCurrentBranchId() || undefined,
                    type: isTakeAway ? OrderType.TAKE_AWAY : OrderType.DINE_IN,
                    status: OrderStatus.PENDING,
                    items: cart,
                    timestamp: Date.now(),
                    total: calc.finalTotal,
                    discount: calc.discount
                };
                await api.createOrder(newOrder);
                dispatch({ type: 'ADD_ORDER', payload: newOrder });
                showToast(isTakeAway ? 'Đã tạo đơn mang về!' : 'Đã tạo đơn và gửi bếp!', 'success');
            }
            onOrderCreated();
            onClose();
        } catch (error) {
            showToast('Lỗi kết nối!', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="bg-white rounded-[32px] w-full max-w-5xl h-[90vh] flex overflow-hidden shadow-2xl animate-in zoom-in-95">
                {/* LEFT: Menu */}
                <div className="flex-1 flex flex-col border-r border-gray-100">
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-800">Gọi món - {table.name}</h2>
                            <p className="text-gray-500 text-sm">Chọn món để thêm vào đơn</p>
                        </div>
                        <button onClick={onClose} className="p-3 bg-gray-100 rounded-full hover:bg-gray-200 transition">
                            <X size={20} />
                        </button>
                    </div>

                    {/* Search */}
                    <div className="px-6 py-3 border-b border-gray-50">
                        <div className="relative">
                            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Tìm món..."
                                className="w-full pl-12 pr-4 py-3 bg-gray-50 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-primary-200"
                            />
                        </div>
                    </div>

                    {/* Categories */}
                    <div className="px-6 py-3 flex flex-wrap gap-2 border-b border-gray-50">
                        {CATEGORIES.map(cat => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-4 py-2 rounded-full text-sm font-bold transition border
                                    ${selectedCategory === cat
                                        ? 'bg-primary-600 text-white border-primary-600'
                                        : 'bg-white border-gray-200 text-gray-600 hover:border-primary-300'}`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    {/* Menu Grid */}
                    <div className="flex-1 overflow-y-auto p-6">
                        <div className="grid grid-cols-3 gap-4">
                            {filteredItems.map(item => (
                                <button
                                    key={item.id}
                                    onClick={() => handleItemClick(item)}
                                    className="bg-white rounded-2xl p-3 border border-gray-100 hover:border-primary-200 hover:shadow-md transition text-left group"
                                >
                                    <div className="aspect-square rounded-xl overflow-hidden bg-gray-50 mb-3">
                                        <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition" />
                                    </div>
                                    <h3 className="font-bold text-gray-800 text-sm line-clamp-1">{item.name}</h3>
                                    <p className="text-primary-700 font-bold text-sm mt-1">{item.price.toLocaleString()}đ</p>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* RIGHT: Cart */}
                <div className="w-[360px] flex flex-col bg-gray-50">
                    <div className="p-6 border-b border-gray-200 bg-white">
                        <h3 className="text-lg font-bold text-gray-800">
                            {existingOrderId ? 'Thêm món' : 'Đơn mới'}
                        </h3>
                        <p className="text-sm text-gray-500">{cart.length} món đã chọn</p>
                    </div>

                    {/* Existing items */}
                    {existingItems.length > 0 && (
                        <div className="px-6 py-3 bg-gray-100 border-b">
                            <p className="text-xs font-bold text-gray-500 uppercase">Đã có trong đơn</p>
                            {existingItems.map((item, idx) => (
                                <div key={idx} className="flex justify-between text-sm text-gray-600 mt-1">
                                    <span>{item.quantity}x {item.name}</span>
                                    <span>{(item.price * item.quantity).toLocaleString()}đ</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* New items */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-3">
                        {cart.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-gray-400">
                                <Coffee size={48} className="mb-3 opacity-30" />
                                <p className="font-medium">Chưa có món nào</p>
                            </div>
                        ) : (
                            cart.map((item, idx) => (
                                <div key={idx} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                                    <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                            <h4 className="font-bold text-gray-800 text-sm">{item.name}</h4>
                                            <div className="flex flex-wrap gap-1 mt-1">
                                                {item.size && <span className="text-[9px] bg-gray-100 px-1.5 py-0.5 rounded font-bold">{item.size.name}</span>}
                                                {item.sugar && <span className="text-[9px] bg-blue-50 px-1.5 py-0.5 rounded font-bold text-blue-600">Đường {item.sugar}</span>}
                                                {item.ice && <span className="text-[9px] bg-blue-50 px-1.5 py-0.5 rounded font-bold text-blue-600">Đá {item.ice}</span>}
                                            </div>
                                            <p className="text-primary-700 font-bold text-sm mt-2">{(item.price * item.quantity).toLocaleString()}đ</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button onClick={() => updateQuantity(idx, -1)} className="w-7 h-7 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200">
                                                <Minus size={14} />
                                            </button>
                                            <span className="font-bold text-gray-800 w-6 text-center">{item.quantity}</span>
                                            <button onClick={() => updateQuantity(idx, 1)} className="w-7 h-7 bg-primary-100 rounded-full flex items-center justify-center hover:bg-primary-200 text-primary-700">
                                                <Plus size={14} />
                                            </button>
                                            <button onClick={() => removeFromCart(idx)} className="w-7 h-7 text-red-400 hover:text-red-600 ml-1">
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    <div className="p-6 bg-white border-t border-gray-200">
                        {discount > 0 && (
                            <div className="flex justify-between text-sm text-red-600 mb-2">
                                <span>Giảm giá</span>
                                <span>-{discount.toLocaleString()}đ</span>
                            </div>
                        )}
                        <div className="flex justify-between items-center mb-4">
                            <span className="text-gray-600 font-medium">Tổng cộng</span>
                            <span className="text-2xl font-bold text-primary-800">{finalTotal.toLocaleString()}đ</span>
                        </div>
                        <button
                            onClick={handleSubmit}
                            disabled={cart.length === 0 || isSubmitting}
                            className="w-full bg-primary-600 text-white py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 hover:bg-primary-700 disabled:opacity-50 shadow-lg shadow-primary-200 transition"
                        >
                            {isSubmitting ? <Loader2 size={24} className="animate-spin" /> : <Send size={24} />}
                            {existingOrderId ? 'Cập nhật đơn' : 'Gửi đơn bếp'}
                        </button>
                    </div>
                </div>
            </div>

            {/* CUSTOMIZATION MODAL */}
            {customizingItem && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-white w-full max-w-md rounded-[32px] overflow-hidden shadow-2xl animate-in zoom-in-95 max-h-[85vh] flex flex-col">
                        <div className="p-6 border-b flex justify-between items-center bg-gray-50 shrink-0">
                            <div>
                                <h3 className="text-xl font-bold text-gray-800">{customizingItem.name}</h3>
                                <p className="text-primary-700 font-bold">{customizingItem.price.toLocaleString()}đ</p>
                            </div>
                            <button onClick={() => setCustomizingItem(null)} className="p-2 bg-white rounded-full hover:bg-gray-100">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            {/* Size */}
                            {customizingItem.sizes && customizingItem.sizes.length > 0 && (
                                <div>
                                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">Kích cỡ</h4>
                                    <div className="grid grid-cols-3 gap-2">
                                        {customizingItem.sizes.map(s => (
                                            <button
                                                key={s.name}
                                                onClick={() => setTempSize(s)}
                                                className={`py-3 rounded-xl border-2 font-bold text-center
                                                    ${tempSize?.name === s.name ? 'border-primary-500 bg-primary-50 text-primary-800' : 'border-gray-100 text-gray-400'}`}
                                            >
                                                {s.name}
                                                <span className="block text-[10px]">+{s.priceAdjustment.toLocaleString()}đ</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Sugar & Ice */}
                            {DRINK_CATEGORIES.includes(customizingItem.category) && (
                                <>
                                    <div>
                                        <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">Mức đường</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {SUGAR_OPTIONS.map(opt => (
                                                <button
                                                    key={opt}
                                                    onClick={() => setTempSugar(opt)}
                                                    className={`px-4 py-2 rounded-xl border-2 font-bold text-sm
                                                        ${tempSugar === opt ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-100 text-gray-500'}`}
                                                >
                                                    {opt}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">Mức đá</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {ICE_OPTIONS.map(opt => (
                                                <button
                                                    key={opt}
                                                    onClick={() => setTempIce(opt)}
                                                    className={`px-4 py-2 rounded-xl border-2 font-bold text-sm
                                                        ${tempIce === opt ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-100 text-gray-500'}`}
                                                >
                                                    {opt}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}

                            {/* Toppings */}
                            <div>
                                <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">Topping</h4>
                                <div className="grid grid-cols-2 gap-2">
                                    {TOPPING_OPTIONS.map(tp => {
                                        const isSelected = tempToppings.find(t => t.id === tp.id);
                                        return (
                                            <button
                                                key={tp.id}
                                                onClick={() => toggleTopping(tp)}
                                                className={`flex justify-between items-center p-3 rounded-xl border-2
                                                    ${isSelected ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-100 text-gray-600'}`}
                                            >
                                                <div className="text-left">
                                                    <span className="font-bold text-sm block">{tp.name}</span>
                                                    <span className="text-[10px]">+{tp.price.toLocaleString()}đ</span>
                                                </div>
                                                {isSelected && <Check size={16} />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Note */}
                            <div>
                                <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">Ghi chú</h4>
                                <input
                                    type="text"
                                    value={tempNote}
                                    onChange={(e) => setTempNote(e.target.value)}
                                    placeholder="Ít đá, nhiều sữa..."
                                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-primary-200"
                                />
                            </div>
                        </div>

                        <div className="p-6 bg-white border-t shrink-0">
                            <button
                                onClick={confirmCustomization}
                                className="w-full bg-primary-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-primary-700 transition"
                            >
                                Thêm - {(customizingItem.price + tempToppings.reduce((s, t) => s + t.price, 0) + (tempSize?.priceAdjustment || 0)).toLocaleString()}đ
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
