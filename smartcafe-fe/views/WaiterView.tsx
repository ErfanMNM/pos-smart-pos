
import React, { useState, useEffect } from 'react';
import { useAppContext, useToast } from '../App';
import { CATEGORIES, SUGAR_OPTIONS, ICE_OPTIONS, TOPPING_OPTIONS, DRINK_CATEGORIES } from '../constants';
import { MenuItem, OrderItem, OrderType, OrderStatus, SugarLevel, IceLevel, Topping, ItemSize, PromotionStyle, PaymentMethod } from '../types';
import { askChefAI } from '../services/geminiService';
import { calculateCartTotal } from '../promotionLogic';
import { api, getCurrentBranchId } from '../services/api';
import { Search, Plus, Minus, Trash2, QrCode, Sparkles, Coffee, Save, Receipt, ShoppingBag, X, UtensilsCrossed, Package, Gift, Loader2, Ticket, CreditCard, CheckCircle2, Ban, AlertCircle, Check } from 'lucide-react';

export const WaiterView: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const { showToast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');

  const [cart, setCart] = useState<OrderItem[]>([]);
  const [existingItems, setExistingItems] = useState<OrderItem[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>('');
  const [orderType, setOrderType] = useState<OrderType>(OrderType.DINE_IN);
  const [showPaymentQR, setShowPaymentQR] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showAI, setShowAI] = useState(false);
  const [aiQuery, setAiQuery] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [existingOrderId, setExistingOrderId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);

  // --- Customization State ---
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [tempSugar, setTempSugar] = useState<SugarLevel>('100%');
  const [tempIce, setTempIce] = useState<IceLevel>('100%');
  const [tempToppings, setTempToppings] = useState<Topping[]>([]);
  const [tempSize, setTempSize] = useState<ItemSize | undefined>(undefined);
  const [tempNote, setTempNote] = useState('');

  const menuItems = state.menuItems;
  const promotions = state.promotions;

  const filteredItems = selectedCategory === 'Tất cả'
    ? menuItems
    : menuItems.filter(item => item.category === selectedCategory);

  const isTakeAway = orderType === OrderType.TAKE_AWAY;

  useEffect(() => {
    if (orderType === OrderType.DINE_IN && selectedTable) {
      const activeOrder = state.orders.find(o =>
        o.tableId === selectedTable &&
        o.status !== OrderStatus.COMPLETED &&
        o.status !== OrderStatus.CANCELLED
      );

      if (activeOrder) {
        setExistingItems(activeOrder.items);
        setCart([]);
        setExistingOrderId(activeOrder.id);
      } else {
        setExistingItems([]);
        setCart([]);
        setExistingOrderId(null);
      }
    } else if (orderType === OrderType.TAKE_AWAY) {
      setExistingItems([]);
      setCart([]);
      setExistingOrderId(null);
    }
  }, [selectedTable, orderType, state.orders]);

  const handleItemClick = (item: MenuItem) => {
    if (orderType === OrderType.DINE_IN && !selectedTable) {
      showToast("Vui lòng chọn bàn trước!", "error");
      setIsMobileCartOpen(true);
      return;
    }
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
      note: tempNote,
      sugar: DRINK_CATEGORIES.includes(customizingItem.category) ? tempSugar : undefined,
      ice: DRINK_CATEGORIES.includes(customizingItem.category) ? tempIce : undefined,
      toppings: tempToppings.length > 0 ? tempToppings : undefined,
      size: tempSize
    };

    setCart(prev => [...prev, newItem]);
    setCustomizingItem(null);
    showToast(`Đã thêm ${customizingItem.name}`, 'success');
  };

  const addToCartDirect = (item: MenuItem) => {
    setCart(prev => [...prev, { itemId: item.id, name: item.name, price: item.price, quantity: 1 }]);
    showToast(`Đã thêm ${item.name}`, 'success');
  };

  const removeFromCart = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const combinedItemsForCalc = [...existingItems, ...cart];
  const { subtotal, discount, finalTotal, appliedPromotions } = calculateCartTotal(combinedItemsForCalc, menuItems, promotions);
  const totalItemsCount = combinedItemsForCalc.reduce((sum, i) => sum + i.quantity, 0);

  const handlePlaceOrder = async () => {
    if (cart.length === 0 && !existingOrderId) return;
    setIsSubmitting(true);
    try {
      if (existingOrderId) {
        const combinedItems = [...existingItems, ...cart];
        const calc = calculateCartTotal(combinedItems, menuItems, promotions);
        await api.updateOrderItems(existingOrderId, combinedItems, calc.finalTotal, calc.discount);
        dispatch({
          type: 'UPDATE_ORDER_ITEMS',
          payload: { orderId: existingOrderId, items: combinedItems, total: calc.finalTotal, discount: calc.discount }
        });
        showToast("Đã cập nhật đơn hàng!", "success");
        setCart([]);
      } else {
        const calc = calculateCartTotal(cart, menuItems, promotions);
        const newOrder = {
          id: `dh-${Date.now()}`,
          tableId: orderType === OrderType.DINE_IN ? selectedTable : undefined,
          branchId: getCurrentBranchId() || undefined,
          type: orderType,
          status: OrderStatus.PENDING,
          items: cart,
          timestamp: Date.now(),
          total: calc.finalTotal,
          discount: calc.discount
        };
        await api.createOrder(newOrder);
        dispatch({ type: 'ADD_ORDER', payload: newOrder });
        setCart([]);
        setSelectedTable('');
        setExistingOrderId(null);
        setExistingItems([]);
        showToast("Đã gửi đơn bếp!", "success");
      }
      setIsMobileCartOpen(false);
    } catch (error) {
      showToast("Lỗi kết nối!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!existingOrderId || !cancelReason.trim()) return;
    try {
      await api.cancelOrder(existingOrderId, cancelReason);
      dispatch({ type: 'CANCEL_ORDER', payload: { orderId: existingOrderId, reason: cancelReason } });
      setShowCancelModal(false);
      setCancelReason('');
      setExistingOrderId(null);
      setExistingItems([]);
      setCart([]);
      setSelectedTable('');
      setIsMobileCartOpen(false);
      showToast("Đã hủy đơn hàng", "info");
    } catch (error) {
      showToast("Lỗi khi hủy đơn hàng!", "error");
    }
  };

  const handleConfirmQRPaid = async () => {
    if (!existingOrderId) {
      await handlePlaceOrder();
      return;
    }
    try {
      await api.checkoutOrder(existingOrderId, PaymentMethod.TRANSFER);
      dispatch({ type: 'CHECKOUT_ORDER', payload: { orderId: existingOrderId, paymentMethod: PaymentMethod.TRANSFER } });
      setShowPaymentQR(false);
      setExistingOrderId(null);
      setExistingItems([]);
      setCart([]);
      setSelectedTable('');
      setIsMobileCartOpen(false);
      showToast("Thanh toán thành công!", "success");
    } catch (error) {
      showToast("Lỗi thanh toán!", "error");
    }
  };

  const handleAskAI = async () => {
    if (!aiQuery.trim()) return;
    setIsAiLoading(true);
    const response = await askChefAI(aiQuery);
    setAiResponse(response);
    setIsAiLoading(false);
  };

  return (
    <div className="flex flex-col md:flex-row h-full bg-[#fdfcfb] relative overflow-hidden">

      {/* LEFT: Menu Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden w-full">
        <header className="px-4 md:px-8 py-4 md:py-6 flex justify-between items-center z-10 shrink-0">
          <div>
            <h1 className="text-2xl md:text-3xl font-medium text-gray-800 tracking-tight">{state.config.appName}</h1>
            <p className="text-gray-500 text-sm mt-1">Phục vụ: {state.staff[0]?.name || 'Nhân viên 1'}</p>
          </div>
          <button onClick={() => setShowAI(!showAI)} className="flex items-center gap-2 bg-primary-100 text-primary-900 px-4 py-2 md:px-6 md:py-3 rounded-full hover:bg-primary-200 transition-colors font-medium text-sm">
            <Sparkles size={18} className="text-primary-700" />
            <span>Trợ lý AI</span>
          </button>
        </header>

        {/* Promotions Horizontal */}
        <div className="px-4 md:px-8 mb-2 shrink-0 flex flex-wrap gap-2">
          {promotions.filter(p => p.isActive).map(promo => {
            // Adjust brightness slightly for gradient
            const baseColor = promo.customColor || '#EC4899';
            const darkColor = promo.customColor ? `${promo.customColor}CC` : '#BE185D'; // Simple Fallback logic or use a lib for color manipulation if needed. Here I just append CC for alpha or rely on fallback.
            // Better: just use linear gradient with same color to transparent or black

            return (
              <div
                key={promo.id}
                className="p-2.5 rounded-xl flex-1 min-w-[200px] max-w-full flex items-center gap-2.5 shadow-md text-white relative overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, ${baseColor}, ${baseColor}dd)`
                }}
              >
                <div className="absolute right-[-8px] top-[-8px] opacity-10">
                  <Ticket size={60} />
                </div>

                <div className="bg-white/20 p-2 rounded-lg shrink-0 backdrop-blur-sm flex flex-col items-center justify-center w-10 h-10">
                  <span className="font-black text-[10px] uppercase tracking-widest">{promo.code || 'KM'}</span>
                </div>

                <div className="relative z-10 flex-1 min-w-0">
                  <p className="font-bold text-xs leading-tight">{promo.name}</p>
                  <p className="text-[9px] opacity-90 line-clamp-1 mt-0.5 font-medium">{promo.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Categories */}
        <div className="px-4 md:px-8 pb-2 shrink-0 flex flex-wrap gap-1.5">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-1.5 rounded-full whitespace-nowrap text-[11px] font-bold transition-all border
                  ${selectedCategory === cat ? 'bg-primary-600 text-white border-primary-600 shadow-sm' : 'bg-white border-gray-200 text-gray-600'}`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Menu Grid */}
        <div className="flex-1 overflow-y-auto px-4 md:px-8 pb-24 md:pb-8">
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredItems.map(item => (
              <div key={item.id} onClick={() => handleItemClick(item)} className="bg-white rounded-[32px] p-2 shadow-sm border border-gray-100 flex flex-col group cursor-pointer hover:shadow-md transition-all">
                <div className="aspect-square overflow-hidden rounded-[26px] relative bg-gray-50">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-all" />
                </div>
                <div className="px-3 pt-3 pb-2">
                  <h3 className="font-bold text-gray-800 text-sm line-clamp-1">{item.name}</h3>
                  <div className="mt-2 flex justify-between items-center">
                    <span className="font-bold text-primary-700 text-sm">{item.price.toLocaleString()}đ</span>
                    <div className="w-8 h-8 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center"><Plus size={16} /></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* MOBILE STICKY FOOTER */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t p-4 pb-6 z-30 flex items-center justify-between shadow-2xl">
        <div className="flex flex-col">
          <span className="text-xs text-gray-500">{totalItemsCount} món</span>
          <span className="text-xl font-bold text-primary-800">{finalTotal.toLocaleString()}đ</span>
        </div>
        <button onClick={() => setIsMobileCartOpen(true)} className="bg-primary-600 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg">
          <ShoppingBag size={20} /> Giỏ hàng
        </button>
      </div>

      {isMobileCartOpen && <div className="md:hidden fixed inset-0 bg-black/40 z-40 backdrop-blur-sm" onClick={() => setIsMobileCartOpen(false)} />}

      {/* RIGHT: Order Panel */}
      <div className={`
        shadow-2xl z-50 flex flex-col transition-all duration-300
        md:w-[400px] md:relative md:rounded-l-[40px] md:border-l md:h-full md:translate-y-0
        fixed bottom-0 left-0 right-0 h-[90vh] rounded-t-[40px] bg-white
        ${isMobileCartOpen ? 'translate-y-0' : 'translate-y-full md:translate-y-0'}
      `}>
        <div className="p-6 md:p-8 pb-2 shrink-0">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Đơn hàng</h2>
            <button onClick={() => setIsMobileCartOpen(false)} className="md:hidden p-2 bg-gray-50 rounded-full"><X size={20} /></button>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-6">
            <button onClick={() => { setOrderType(OrderType.DINE_IN); setSelectedTable(''); }} className={`p-3 rounded-2xl flex flex-col items-center gap-2 border-2 transition-all ${!isTakeAway ? 'bg-primary-50 border-primary-500 text-primary-800' : 'bg-white border-gray-100 text-gray-400'}`}>
              <UtensilsCrossed size={20} /> <span className="font-bold text-xs">Tại Bàn</span>
            </button>
            <button onClick={() => { setOrderType(OrderType.TAKE_AWAY); setSelectedTable(''); }} className={`p-3 rounded-2xl flex flex-col items-center gap-2 border-2 transition-all ${isTakeAway ? 'bg-orange-50 border-orange-500 text-orange-800' : 'bg-white border-gray-100 text-gray-400'}`}>
              <Package size={20} /> <span className="font-bold text-xs">Mang Về</span>
            </button>
          </div>

          {!isTakeAway && (
            <div className="mb-4">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-2 mb-1 block">Vị trí bàn</label>
              <select value={selectedTable} onChange={(e) => setSelectedTable(e.target.value)} className="w-full p-4 rounded-2xl bg-gray-50 border border-gray-200 text-gray-800 font-bold outline-none focus:ring-2 focus:ring-primary-100">
                <option value="">-- Chọn Bàn --</option>
                {state.tables.map(t => <option key={t.id} value={t.id}>{t.name} {t.status === 'OCCUPIED' ? '●' : ''}</option>)}
              </select>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-6 md:px-8 space-y-4">
          {combinedItemsForCalc.map((item, idx) => (
            <div key={idx} className="flex justify-between items-start py-3 border-b border-gray-50 last:border-0 group">
              <div className="flex-1">
                <h4 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                  {item.quantity}x {item.name}
                </h4>
                <div className="flex flex-wrap gap-1 mt-1">
                  {item.size && <span className="text-[9px] bg-gray-100 px-1.5 py-0.5 rounded font-bold text-gray-500">Size {item.size.name}</span>}
                  {item.sugar && <span className="text-[9px] bg-blue-50 px-1.5 py-0.5 rounded font-bold text-blue-600">Đường {item.sugar}</span>}
                  {item.ice && <span className="text-[9px] bg-blue-50 px-1.5 py-0.5 rounded font-bold text-blue-600">Đá {item.ice}</span>}
                  {item.toppings?.map(t => <span key={t.id} className="text-[9px] bg-green-50 px-1.5 py-0.5 rounded font-bold text-green-600">+{t.name}</span>)}
                </div>
                {item.note && <p className="text-[10px] text-orange-500 italic mt-1 font-medium">"{item.note}"</p>}
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="font-bold text-gray-800 text-sm">{(item.price * item.quantity).toLocaleString()}đ</span>
                {/* Only allow removing items added in this session */}
                {idx >= existingItems.length && (
                  <button onClick={() => removeFromCart(idx - existingItems.length)} className="text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                )}
              </div>
            </div>
          ))}
          {combinedItemsForCalc.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-gray-300 py-20">
              <Coffee size={48} className="mb-2 opacity-20" />
              <p className="font-medium text-sm">Chưa có món nào</p>
            </div>
          )}
        </div>

        <div className="p-6 md:p-8 bg-gray-50 border-t">
          <div className="space-y-2 mb-4">
            {discount > 0 && (
              <>
                <div className="flex justify-between items-center text-gray-500 text-sm">
                  <span>Tạm tính</span>
                  <span className="font-medium">{subtotal.toLocaleString()}đ</span>
                </div>
                {appliedPromotions.map((promoName, idx) => (
                  <div key={idx} className="flex justify-between items-center text-green-600 text-xs">
                    <span className="flex items-center gap-1"><Ticket size={12} /> {promoName}</span>
                  </div>
                ))}
                <div className="flex justify-between items-center text-red-500 text-sm font-bold">
                  <span>Giảm giá</span>
                  <span>-{discount.toLocaleString()}đ</span>
                </div>
                <div className="border-t border-dashed border-gray-300 my-2"></div>
              </>
            )}
            <div className="flex justify-between items-center">
              <span className="text-gray-500 text-sm font-bold uppercase tracking-wider">Tổng thanh toán</span>
              <span className="font-black text-2xl text-primary-800">{finalTotal.toLocaleString()}đ</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <button
                onClick={() => setShowPaymentQR(true)}
                disabled={combinedItemsForCalc.length === 0}
                className="flex-1 bg-white border-2 border-primary-600 text-primary-700 py-4 rounded-2xl font-bold flex flex-col items-center justify-center gap-1 hover:bg-primary-50 transition active:scale-95 disabled:opacity-50"
              >
                <QrCode size={20} />
                <span className="text-[10px] uppercase">Quét trả ngay</span>
              </button>
              <button
                onClick={handlePlaceOrder}
                disabled={cart.length === 0 || isSubmitting}
                className="flex-[2] bg-primary-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary-200 active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 size={24} className="animate-spin" /> : (existingOrderId ? <Save size={24} /> : <Receipt size={24} />)}
                <span className="text-lg">{existingOrderId ? 'Cập nhật' : 'Gửi đơn bếp'}</span>
              </button>
            </div>

            {existingOrderId && (
              <button
                onClick={() => setShowCancelModal(true)}
                className="w-full bg-red-50 text-red-600 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-red-100 transition"
              >
                <Ban size={16} /> Hủy đơn sai sót
              </button>
            )}
          </div>
        </div>
      </div>

      {/* CUSTOMIZATION MODAL */}
      {customizingItem && (
        <div className="fixed inset-0 z-[70] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-lg rounded-[40px] overflow-hidden shadow-2xl animate-in slide-in-from-bottom-10 flex flex-col max-h-[90vh]">
            <div className="p-6 border-b flex justify-between items-center bg-gray-50 shrink-0">
              <div>
                <h3 className="text-2xl font-black text-gray-800">{customizingItem.name}</h3>
                <p className="text-primary-700 font-bold">Giá: {customizingItem.price.toLocaleString()}đ</p>
              </div>
              <button onClick={() => setCustomizingItem(null)} className="p-3 bg-white rounded-full text-gray-400 hover:text-red-500 shadow-sm transition-colors"><X size={24} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              {/* SIZE SELECTION */}
              {customizingItem.sizes && customizingItem.sizes.length > 0 && (
                <div>
                  <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Kích cỡ</h4>
                  <div className="grid grid-cols-3 gap-3">
                    {customizingItem.sizes.map(s => (
                      <button
                        key={s.name}
                        onClick={() => setTempSize(s)}
                        className={`py-4 rounded-[20px] border-2 transition-all font-bold text-center flex flex-col items-center justify-center
                                          ${tempSize?.name === s.name ? 'border-primary-500 bg-primary-50 text-primary-800' : 'border-gray-100 text-gray-400 hover:border-gray-200'}`}
                      >
                        <span className="text-lg">{s.name}</span>
                        <span className="text-[10px]">+{s.priceAdjustment.toLocaleString()}đ</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* OPTIONS: SUGAR & ICE (Only for drinks) */}
              {DRINK_CATEGORIES.includes(customizingItem.category) && (
                <>
                  <div>
                    <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Mức đường</h4>
                    <div className="flex flex-wrap gap-2">
                      {SUGAR_OPTIONS.map(opt => (
                        <button
                          key={opt}
                          onClick={() => setTempSugar(opt)}
                          className={`px-4 py-2 rounded-xl border-2 font-bold text-sm transition-all
                                              ${tempSugar === opt ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-100 text-gray-500'}`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Mức đá</h4>
                    <div className="flex flex-wrap gap-2">
                      {ICE_OPTIONS.map(opt => (
                        <button
                          key={opt}
                          onClick={() => setTempIce(opt)}
                          className={`px-4 py-2 rounded-xl border-2 font-bold text-sm transition-all
                                              ${tempIce === opt ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-100 text-gray-500'}`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* TOPPINGS */}
              <div>
                <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Toppings</h4>
                <div className="grid grid-cols-2 gap-3">
                  {TOPPING_OPTIONS.map(tp => {
                    const isSelected = tempToppings.find(t => t.id === tp.id);
                    return (
                      <button
                        key={tp.id}
                        onClick={() => toggleTopping(tp)}
                        className={`flex justify-between items-center p-4 rounded-[20px] border-2 transition-all
                                          ${isSelected ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-100 text-gray-600'}`}
                      >
                        <div className="flex flex-col items-start">
                          <span className="font-bold text-sm">{tp.name}</span>
                          <span className="text-[10px]">+{tp.price.toLocaleString()}đ</span>
                        </div>
                        {isSelected && <div className="bg-green-500 text-white rounded-full p-0.5"><Check size={12} /></div>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* NOTES */}
              <div>
                <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Ghi chú thêm</h4>
                <textarea
                  value={tempNote}
                  onChange={(e) => setTempNote(e.target.value)}
                  placeholder="Ví dụ: Không hành, nhiều sữa, mang đá riêng..."
                  className="w-full p-4 bg-gray-50 border border-gray-200 rounded-[20px] outline-none focus:ring-2 focus:ring-primary-400 font-medium text-sm"
                  rows={3}
                />
              </div>
            </div>

            <div className="p-6 bg-white border-t border-gray-100 shrink-0">
              <button
                onClick={confirmCustomization}
                className="w-full bg-primary-600 text-white py-5 rounded-[24px] font-black text-xl shadow-xl shadow-primary-100 hover:bg-primary-700 transition active:scale-[0.98]"
              >
                Xác nhận thêm - {(customizingItem.price + tempToppings.reduce((s, t) => s + t.price, 0) + (tempSize?.priceAdjustment || 0)).toLocaleString()}đ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CANCEL MODAL */}
      {showCancelModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-white rounded-[40px] w-full max-w-sm p-8 shadow-2xl relative text-center">
            <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle size={40} />
            </div>
            <h3 className="text-2xl font-black text-gray-800 mb-2">Hủy đơn hàng?</h3>
            <p className="text-gray-500 text-sm mb-6 leading-relaxed">Đơn hàng này sẽ bị đóng vĩnh viễn và bàn sẽ được giải phóng.</p>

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

      {/* PAYMENT QR MODAL */}
      {showPaymentQR && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-white rounded-[40px] w-full max-w-sm p-8 text-center shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary-500 to-blue-500"></div>
            <button onClick={() => setShowPaymentQR(false)} className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full text-gray-400 hover:bg-gray-200 transition"><X size={20} /></button>

            <div className="mb-6">
              <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4"><CreditCard size={32} /></div>
              <h3 className="text-2xl font-bold text-gray-800">Quét mã trả tiền</h3>
              <p className="text-gray-500 text-sm mt-1">Khách thanh toán trực tiếp tại bàn</p>
            </div>

            <div className="bg-white p-4 rounded-3xl border-2 border-gray-100 shadow-inner mb-6 inline-block">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(`PAY|${finalTotal}|${existingOrderId || 'NEW'}`)}`}
                alt="Payment QR"
                className="rounded-xl w-56 h-56"
              />
            </div>

            <div className="mb-8">
              <div className="text-3xl font-black text-primary-800">{finalTotal.toLocaleString()}đ</div>
              <div className="text-[10px] font-bold text-gray-400 uppercase mt-1 tracking-widest">Tổng hóa đơn sau KM</div>
            </div>

            <button onClick={handleConfirmQRPaid} className="w-full bg-green-600 text-white py-4 rounded-[20px] font-bold text-lg flex items-center justify-center gap-2 hover:bg-green-700 transition shadow-lg shadow-green-100">
              <CheckCircle2 size={24} /> Nhân viên đã nhận tiền
            </button>
          </div>
        </div>
      )}

      {/* AI Assistant Drawer */}
      {showAI && (
        <div className="fixed inset-0 z-[80] flex justify-end">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowAI(false)}></div>
          <div className="bg-white w-full max-w-md h-full relative z-10 shadow-2xl animate-in slide-in-from-right-10 flex flex-col">
            <div className="p-6 border-b flex justify-between items-center bg-primary-600 text-white">
              <div className="flex items-center gap-3">
                <Sparkles size={24} />
                <h3 className="font-bold text-xl tracking-tight">Trợ lý Bếp trưởng AI</h3>
              </div>
              <button onClick={() => setShowAI(false)} className="p-2 hover:bg-white/10 rounded-full"><X /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
              {aiResponse && (
                <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 animate-in slide-in-from-top-2">
                  <p className="text-gray-700 leading-relaxed">{aiResponse}</p>
                </div>
              )}
              {!aiResponse && !isAiLoading && (
                <div className="text-center py-20 opacity-30">
                  <Coffee size={64} className="mx-auto mb-4" />
                  <p className="font-bold">Tôi có thể giúp bạn tư vấn món!</p>
                </div>
              )}
              {isAiLoading && <div className="flex justify-center py-10"><Loader2 className="animate-spin text-primary-600" size={32} /></div>}
            </div>
            <div className="p-6 bg-white border-t">
              <div className="flex gap-2">
                <input
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  placeholder="Hỏi AI (VD: Khách dị ứng đậu phộng chọn món gì?)"
                  className="flex-1 p-4 bg-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-primary-400 font-medium"
                />
                <button onClick={handleAskAI} className="bg-primary-600 text-white p-4 rounded-2xl"><Plus /></button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
