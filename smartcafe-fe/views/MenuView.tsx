
import React, { useState, useEffect } from 'react';
import { useAppContext, useToast } from '../App';
import { CATEGORIES, DRINK_CATEGORIES, SUGAR_OPTIONS, ICE_OPTIONS, TOPPING_OPTIONS } from '../constants';
import { MenuItem, OrderItem, OrderType, OrderStatus, SugarLevel, IceLevel, Topping, ItemSize, PromotionStyle } from '../types';
import { calculateCartTotal } from '../promotionLogic';
import { api } from '../services/api';
import { Plus, Minus, ShoppingBag, X, CheckCircle, Search, Utensils, Coffee, Sparkles, Edit3, Tag, Gift, Loader2, Scale, Bell, MessageSquare, Star, Send, Ticket } from 'lucide-react';

export const MenuView: React.FC = () => {
    const { state, dispatch } = useAppContext();
    const { showToast } = useToast();

    // URL Params
    const params = new URLSearchParams(window.location.search);
    const tableIdFromUrl = params.get('tableId');
    const initialTable = tableIdFromUrl || '';

    const [activeTable, setActiveTable] = useState(initialTable);
    const [activeCategory, setActiveCategory] = useState('Tất cả');
    const [cart, setCart] = useState<OrderItem[]>([]);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [orderPlaced, setOrderPlaced] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Customization State
    const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
    const [tempSugar, setTempSugar] = useState<SugarLevel>('100%');
    const [tempIce, setTempIce] = useState<IceLevel>('100%');
    const [tempToppings, setTempToppings] = useState<Topping[]>([]);
    const [tempSize, setTempSize] = useState<ItemSize | undefined>(undefined);
    const [tempNote, setTempNote] = useState('');

    // Service & Feedback State
    const [isCallingStaff, setIsCallingStaff] = useState(false);
    const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
    const [feedbackRating, setFeedbackRating] = useState(5);
    const [feedbackText, setFeedbackText] = useState('');

    // Validate Table
    const tableInfo = state.tables.find(t => t.id === activeTable);

    const menuItems = state.menuItems;
    const promotions = state.promotions;

    const filteredItems = activeCategory === 'Tất cả'
        ? menuItems
        : menuItems.filter(item => item.category === activeCategory);

    const handleItemClick = (item: MenuItem) => {
        // If item is a drink or has sizes, open customization. Else add directly.
        if (DRINK_CATEGORIES.includes(item.category) || (item.sizes && item.sizes.length > 0)) {
            setCustomizingItem(item);
            setTempSugar('100%');
            setTempIce('100%');
            setTempToppings([]);
            setTempNote('');
            setTempSize(item.sizes && item.sizes.length > 0 ? item.sizes[0] : undefined);
        } else {
            addToCart(item);
        }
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
            note: tempNote,
            sugar: tempSugar,
            ice: tempIce,
            toppings: tempToppings,
            size: tempSize
        };

        setCart(prev => [...prev, newItem]);
        setCustomizingItem(null);
        showToast(`Đã thêm ${customizingItem.name}`, 'success');
    };

    const toggleTopping = (topping: Topping) => {
        setTempToppings(prev => {
            const exists = prev.find(t => t.id === topping.id);
            if (exists) return prev.filter(t => t.id !== topping.id);
            return [...prev, topping];
        });
    };

    const addToCart = (item: MenuItem) => {
        setCart(prev => {
            const existing = prev.find(i => i.itemId === item.id && !i.sugar && !i.ice && (!i.toppings || i.toppings.length === 0) && !i.size);
            if (existing) {
                return prev.map(i => i.itemId === item.id ? { ...i, quantity: i.quantity + 1 } : i);
            }
            return [...prev, { itemId: item.id, name: item.name, price: item.price, quantity: 1 }];
        });
        showToast(`Đã thêm ${item.name}`, 'success');
    };

    const updateQuantity = (index: number, delta: number) => {
        setCart(prev => prev.map((item, i) => {
            if (i === index) {
                return { ...item, quantity: Math.max(0, item.quantity + delta) };
            }
            return item;
        }).filter(i => i.quantity > 0));
    };

    const getItemQuantity = (itemId: string) => {
        // Simple quantity check for UI badge (counts all variations of that item)
        return cart.filter(i => i.itemId === itemId).reduce((sum, i) => sum + i.quantity, 0);
    };

    // Logic Calc
    const { subtotal, discount, finalTotal, appliedPromotions } = calculateCartTotal(cart, menuItems, promotions);
    const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

    const handleSubmitOrder = async () => {
        if (cart.length === 0) return;

        setIsSubmitting(true);
        try {
            const orderData = {
                tableId: activeTable || undefined,
                type: activeTable ? OrderType.DINE_IN : OrderType.TAKE_AWAY,
                items: cart.map(item => ({
                    menuItemId: item.itemId,
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity,
                    note: item.note,
                    sugar: item.sugar,
                    ice: item.ice,
                    size: item.size?.name,
                    toppings: item.toppings
                })),
                total: finalTotal,
                discount: discount
            };

            // Use createOrder API (works for guest too if backend allows)
            const createdOrder = await api.createOrder(orderData);

            dispatch({
                type: 'ADD_ORDER', payload: {
                    id: createdOrder.id,
                    tableId: activeTable || undefined,
                    type: activeTable ? OrderType.DINE_IN : OrderType.TAKE_AWAY,
                    status: OrderStatus.PENDING,
                    items: cart,
                    timestamp: Date.now(),
                    total: finalTotal,
                    discount: discount
                }
            });
            setOrderPlaced(true);
            setCart([]);
            setIsCartOpen(false);
        } catch (error) {
            console.error('Order submission error:', error);
            showToast("Có lỗi xảy ra, vui lòng thử lại.", "error");
        } finally {
            setIsSubmitting(false);
        }
    };

    // --- SERVICE HANDLERS ---
    const handleCallStaff = () => {
        setIsCallingStaff(true);
        // Simulate API call delay
        setTimeout(() => {
            setIsCallingStaff(false);
            showToast("Đã gửi yêu cầu! Nhân viên sẽ đến ngay.", "success");
        }, 1500);
    };

    const handleSubmitFeedback = () => {
        // Simulate submission
        if (!feedbackText.trim()) {
            showToast("Vui lòng nhập nội dung góp ý", "error");
            return;
        }
        setTimeout(() => {
            setIsFeedbackOpen(false);
            setFeedbackText('');
            setFeedbackRating(5);
            showToast("Cảm ơn bạn đã góp ý!", "success");
        }, 800);
    };

    if (orderPlaced) {
        return (
            <div className="h-full bg-white flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-500">
                <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center text-green-600 mb-6">
                    <CheckCircle size={48} />
                </div>
                <h1 className="text-3xl font-bold text-gray-800 mb-2">Đã gửi món!</h1>
                <p className="text-gray-500 mb-8">Bếp đang chuẩn bị món ăn cho bạn.</p>

                <div className="bg-gray-50 p-6 rounded-2xl w-full max-w-sm mb-8 border border-gray-100">
                    <p className="font-bold text-gray-700">Bàn: {tableInfo?.name || 'Mang về'}</p>
                    <p className="text-sm text-gray-500">Vui lòng đợi trong giây lát</p>
                </div>

                <button
                    onClick={() => setOrderPlaced(false)}
                    className="bg-primary-600 text-white px-8 py-3 rounded-full font-bold shadow-lg shadow-primary-200"
                >
                    Gọi thêm món
                </button>
            </div>
        );
    }

    return (
        <div className="h-full bg-gray-50 flex flex-col relative max-w-lg mx-auto shadow-2xl">
            {/* Header */}
            <header className="bg-white sticky top-0 z-20 shadow-sm px-4 py-4 max-h-[45vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-4">
                    <div>
                        <h1 className="text-xl font-bold text-primary-800">{state.config.appName}</h1>
                        <p className="text-sm text-gray-500 flex items-center gap-1">
                            <Utensils size={14} />
                            {tableInfo ? `Đang ngồi tại: ${tableInfo.name}` : 'Khách mang về'}
                        </p>
                    </div>
                    {!tableInfo && (
                        <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded font-bold">Take Away</span>
                    )}
                </div>

                {/* Service Buttons (Grid Layout) */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                    <button
                        onClick={handleCallStaff}
                        disabled={isCallingStaff}
                        className="bg-orange-50 text-orange-700 p-3 rounded-xl border border-orange-100 flex items-center justify-center gap-2 font-bold shadow-sm hover:bg-orange-100 transition active:scale-95"
                    >
                        {isCallingStaff ? <Loader2 size={20} className="animate-spin" /> : <Bell size={20} />}
                        <span>{isCallingStaff ? 'Đang gọi...' : 'Gọi nhân viên'}</span>
                    </button>

                    <button
                        onClick={() => setIsFeedbackOpen(true)}
                        className="bg-blue-50 text-blue-700 p-3 rounded-xl border border-blue-100 flex items-center justify-center gap-2 font-bold shadow-sm hover:bg-blue-100 transition active:scale-95"
                    >
                        <MessageSquare size={20} />
                        <span>Góp ý</span>
                    </button>
                </div>

                {/* Active Promotions Cards (Stacked Vertically - Full Width) */}
                {promotions.filter(p => p.isActive).length > 0 && (
                    <div className="mb-4 grid grid-cols-1 gap-3">
                        {promotions.filter(p => p.isActive).map(p => {
                            const baseColor = p.customColor || '#EC4899';
                            return (
                                <div
                                    key={p.id}
                                    className="w-full p-4 rounded-xl shadow-sm flex flex-col gap-1 relative overflow-hidden text-white border border-white/20"
                                    style={{ background: `linear-gradient(135deg, ${baseColor}, ${baseColor}dd)` }}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="bg-white/20 p-1.5 rounded-lg backdrop-blur-sm">
                                                <Ticket size={16} />
                                            </div>
                                            <span className="font-bold text-sm uppercase tracking-wide">{p.name}</span>
                                        </div>
                                        <span className="font-mono text-xs font-black bg-white text-gray-800 px-2 py-1 rounded shadow-sm">
                                            {p.code}
                                        </span>
                                    </div>
                                    <p className="text-xs opacity-90 pl-9 leading-relaxed font-medium mt-1">
                                        {p.description}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Category List - Wrapped (No scroll, wraps to new line) */}
                <div className="flex flex-wrap gap-2 pb-1">
                    {CATEGORIES.map(cat => (
                        <button
                            key={cat}
                            onClick={() => setActiveCategory(cat)}
                            className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-colors border
                        ${activeCategory === cat ? 'bg-primary-600 text-white border-primary-600' : 'bg-gray-50 text-gray-600 border-gray-100 hover:bg-gray-100'}
                    `}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            </header>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 pb-24">
                <div className="grid grid-cols-1 gap-4">
                    {filteredItems.map(item => {
                        const qty = getItemQuantity(item.id);
                        return (
                            <div key={item.id} className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 flex gap-4 relative overflow-hidden">
                                {item.category === 'Topping' && (
                                    <div className="absolute top-0 left-0 bg-yellow-400 text-yellow-900 text-[10px] font-bold px-2 py-0.5 rounded-br-lg">Bán lẻ</div>
                                )}
                                <img src={item.image} alt={item.name} className="w-24 h-24 object-cover rounded-xl bg-gray-100 shrink-0" />
                                <div className="flex flex-col flex-1">
                                    <h3 className="font-bold text-gray-800 text-lg leading-tight">{item.name}</h3>
                                    <p className="text-xs text-gray-500 line-clamp-2 mt-1 mb-2">{item.description}</p>
                                    <div className="mt-auto flex justify-between items-end">
                                        <span className="font-bold text-primary-700">{item.price.toLocaleString()}đ</span>

                                        {qty === 0 ? (
                                            <button
                                                onClick={() => handleItemClick(item)}
                                                className="w-8 h-8 rounded-full bg-secondary-100 flex items-center justify-center text-primary-600 hover:bg-primary-600 hover:text-white transition-colors"
                                            >
                                                <Plus size={18} />
                                            </button>
                                        ) : (
                                            // Simple visual indicator that item is in cart (edit in cart for details)
                                            <div className="flex items-center gap-2">
                                                <button onClick={() => handleItemClick(item)} className="px-3 py-1 bg-primary-50 text-primary-700 rounded-full text-xs font-bold border border-primary-200">
                                                    Thêm nữa
                                                </button>
                                                <span className="w-6 h-6 rounded-full bg-primary-600 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                                                    {qty}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Floating Cart Button */}
            {cartCount > 0 && (
                <div className="fixed bottom-6 left-0 right-0 px-4 z-30 max-w-lg mx-auto">
                    <button
                        onClick={() => setIsCartOpen(true)}
                        className="w-full bg-primary-800 text-white rounded-2xl p-4 shadow-xl shadow-primary-900/20 flex items-center justify-between"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center font-bold">
                                {cartCount}
                            </div>
                            <div className="text-left">
                                <p className="font-bold text-sm">Giỏ hàng</p>
                                <p className="text-xs text-white/80">{finalTotal.toLocaleString()}đ</p>
                            </div>
                        </div>
                        <span className="font-bold text-sm">Xem & Thanh toán</span>
                    </button>
                </div>
            )}

            {/* Cart Sheet (Modal) */}
            {isCartOpen && (
                <div className="fixed inset-0 z-50 flex flex-col justify-end">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsCartOpen(false)}></div>
                    <div className="bg-white rounded-t-[32px] p-6 relative z-10 animate-slide-up max-h-[85vh] flex flex-col">
                        <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6 shrink-0"></div>

                        <div className="flex justify-between items-center mb-6 shrink-0">
                            <h2 className="text-2xl font-bold text-gray-800">Món đã chọn</h2>
                            <button onClick={() => setIsCartOpen(false)} className="p-2 bg-gray-50 rounded-full text-gray-500"><X size={20} /></button>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-4 mb-6">
                            {cart.map((item, idx) => (
                                <div key={idx} className="flex justify-between items-start border-b border-gray-100 pb-3 last:border-0">
                                    <div className="flex-1">
                                        <p className="font-bold text-gray-800">{item.name}</p>
                                        <p className="text-sm text-gray-500">{item.price.toLocaleString()}đ</p>
                                        {(item.sugar || item.ice || (item.toppings && item.toppings.length > 0) || item.note || item.size) && (
                                            <div className="mt-1 text-xs text-gray-500 bg-gray-50 p-2 rounded-lg inline-block">
                                                {item.size && <div className="font-bold text-gray-700">Size: {item.size.name}</div>}
                                                {(item.sugar || item.ice) && <div className="font-medium text-primary-700">{item.sugar && `Đường ${item.sugar}`} {item.ice && `• Đá ${item.ice}`}</div>}
                                                {item.toppings && item.toppings.map(t => <div key={t.id}>+ {t.name}</div>)}
                                                {item.note && <div className="italic text-gray-400">Ghi chú: {item.note}</div>}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <button onClick={() => updateQuantity(idx, -1)} className="w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center text-gray-600"><Minus size={16} /></button>
                                        <span className="font-bold w-4 text-center">{item.quantity}</span>
                                        {/* Simple quantity update, no re-customize in cart for simplicity in this MVP */}
                                        <button onClick={() => updateQuantity(idx, 1)} className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700"><Plus size={16} /></button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Promotion Summary */}
                        {appliedPromotions.length > 0 && (
                            <div className="mb-4 bg-red-50 p-4 rounded-xl border border-red-100 shrink-0">
                                <div className="text-xs font-bold text-red-600 uppercase mb-2">Ưu đãi được áp dụng</div>
                                <div className="space-y-1">
                                    {appliedPromotions.map((p, i) => (
                                        <div key={i} className="flex justify-between text-sm">
                                            <span className="text-gray-700">{p}</span>
                                            <span className="text-green-600 font-bold">✓</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="pt-4 border-t border-gray-100 shrink-0">
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-gray-500">Tạm tính</span>
                                <span className="font-bold text-gray-700">{subtotal.toLocaleString()}đ</span>
                            </div>
                            {discount > 0 && (
                                <div className="flex justify-between items-center mb-3">
                                    <span className="text-red-600 font-bold">Giảm giá</span>
                                    <span className="font-bold text-red-600">-{discount.toLocaleString()}đ</span>
                                </div>
                            )}
                            <div className="flex justify-between items-center mb-6">
                                <span className="font-bold text-gray-800 text-xl">Tổng thanh toán</span>
                                <span className="text-3xl font-bold text-primary-800">{finalTotal.toLocaleString()}đ</span>
                            </div>
                            <button
                                onClick={handleSubmitOrder}
                                disabled={isSubmitting}
                                className="w-full bg-primary-600 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-primary-200 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? <><Loader2 className="animate-spin" size={24} /> Đang gửi...</> : 'Gửi gọi món'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* FEEDBACK MODAL */}
            {isFeedbackOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-white w-full max-w-sm rounded-[32px] p-6 animate-in zoom-in-95">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold text-gray-800">Góp ý cho quán</h3>
                            <button onClick={() => setIsFeedbackOpen(false)} className="p-2 bg-gray-50 rounded-full text-gray-500"><X size={20} /></button>
                        </div>

                        <div className="flex justify-center gap-2 mb-6">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    onClick={() => setFeedbackRating(star)}
                                    className="p-1 transition-transform hover:scale-110 focus:outline-none"
                                >
                                    <Star
                                        size={32}
                                        className={`${star <= feedbackRating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
                                    />
                                </button>
                            ))}
                        </div>

                        <div className="mb-6">
                            <textarea
                                value={feedbackText}
                                onChange={(e) => setFeedbackText(e.target.value)}
                                placeholder="Hãy chia sẻ trải nghiệm của bạn..."
                                className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-primary-300 outline-none resize-none"
                                rows={4}
                            />
                        </div>

                        <button
                            onClick={handleSubmitFeedback}
                            className="w-full bg-primary-600 text-white py-3 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-primary-700 transition"
                        >
                            <Send size={18} /> Gửi đánh giá
                        </button>
                    </div>
                </div>
            )}

            {/* CUSTOMIZATION MODAL */}
            {customizingItem && (
                <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 backdrop-blur-sm">
                    <div className="bg-white w-full max-w-lg rounded-t-[32px] overflow-hidden shadow-2xl animate-slide-up max-h-[90vh] flex flex-col">
                        {/* Header */}
                        <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <div>
                                <h3 className="text-xl font-bold text-gray-800">{customizingItem.name}</h3>
                                <p className="text-primary-700 font-bold">
                                    {(customizingItem.price + tempToppings.reduce((sum, t) => sum + t.price, 0) + (tempSize ? tempSize.priceAdjustment : 0)).toLocaleString()}đ
                                </p>
                            </div>
                            <button onClick={() => setCustomizingItem(null)} className="p-2 bg-white rounded-full text-gray-400"><X size={24} /></button>
                        </div>

                        {/* Content */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-6">
                            {/* Size Selector */}
                            {customizingItem.sizes && customizingItem.sizes.length > 0 && (
                                <div>
                                    <h4 className="font-bold text-gray-700 mb-3 flex items-center gap-2 text-sm uppercase tracking-wide">Chọn Size</h4>
                                    <div className="flex gap-3">
                                        {customizingItem.sizes.map((size) => (
                                            <button
                                                key={size.name}
                                                onClick={() => setTempSize(size)}
                                                className={`flex-1 py-3 rounded-xl border-2 transition-all text-center
                                            ${tempSize?.name === size.name ? 'border-primary-500 bg-primary-50 text-primary-800' : 'border-gray-100 hover:border-primary-200'}
                                        `}
                                            >
                                                <div className="font-bold text-lg">{size.name}</div>
                                                <div className="text-xs text-gray-500">+{size.priceAdjustment.toLocaleString()}đ</div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Sugar & Ice */}
                            {DRINK_CATEGORIES.includes(customizingItem.category) && (
                                <div>
                                    <h4 className="font-bold text-gray-700 mb-3 flex items-center gap-2 text-sm uppercase tracking-wide">Tùy chọn</h4>
                                    <div className="space-y-4">
                                        <div>
                                            <span className="text-xs font-bold text-gray-400 mb-2 block">Đường</span>
                                            <div className="flex overflow-x-auto gap-2 no-scrollbar">
                                                {SUGAR_OPTIONS.map(opt => (
                                                    <button
                                                        key={opt}
                                                        onClick={() => setTempSugar(opt)}
                                                        className={`px-4 py-2 rounded-lg text-sm font-medium border whitespace-nowrap
                                                    ${tempSugar === opt ? 'bg-primary-600 text-white border-primary-600' : 'bg-white border-gray-200 text-gray-600'}
                                                `}
                                                    >
                                                        {opt}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div>
                                            <span className="text-xs font-bold text-gray-400 mb-2 block">Đá</span>
                                            <div className="flex overflow-x-auto gap-2 no-scrollbar">
                                                {ICE_OPTIONS.map(opt => (
                                                    <button
                                                        key={opt}
                                                        onClick={() => setTempIce(opt)}
                                                        className={`px-4 py-2 rounded-lg text-sm font-medium border whitespace-nowrap
                                                    ${tempIce === opt ? 'bg-blue-500 text-white border-blue-500' : 'bg-white border-gray-200 text-gray-600'}
                                                `}
                                                    >
                                                        {opt}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Toppings */}
                            <div>
                                <h4 className="font-bold text-gray-700 mb-3 text-sm uppercase tracking-wide">Topping</h4>
                                <div className="space-y-2">
                                    {TOPPING_OPTIONS.map(topping => {
                                        const isSelected = tempToppings.some(t => t.id === topping.id);
                                        return (
                                            <button
                                                key={topping.id}
                                                onClick={() => toggleTopping(topping)}
                                                className={`w-full flex justify-between items-center p-3 rounded-xl border transition-all
                                            ${isSelected ? 'bg-green-50 border-green-500' : 'bg-white border-gray-200'}
                                        `}
                                            >
                                                <span className={`font-medium ${isSelected ? 'text-green-800' : 'text-gray-700'}`}>{topping.name}</span>
                                                <span className={`text-sm ${isSelected ? 'text-green-600 font-bold' : 'text-gray-500'}`}>+{topping.price.toLocaleString()}đ</span>
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>

                            {/* Note */}
                            <div>
                                <h4 className="font-bold text-gray-700 mb-2 text-sm uppercase tracking-wide">Ghi chú</h4>
                                <textarea
                                    value={tempNote}
                                    onChange={(e) => setTempNote(e.target.value)}
                                    placeholder="Ví dụ: Ít ngọt, nhiều sữa..."
                                    className="w-full p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-300 outline-none text-sm bg-gray-50"
                                    rows={2}
                                />
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-4 border-t border-gray-100 bg-white">
                            <button
                                onClick={confirmCustomization}
                                className="w-full bg-primary-600 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-primary-200"
                            >
                                Thêm vào giỏ - {(customizingItem.price + tempToppings.reduce((sum, t) => sum + t.price, 0) + (tempSize ? tempSize.priceAdjustment : 0)).toLocaleString()}đ
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
