
import React, { useState, useMemo } from 'react';
import { useAppContext, useToast } from '../../App';
import { Promotion, PromotionStyle, TargetAudience, DiscountUnit } from '../../types';
import { CATEGORIES } from '../../constants';
import { api } from '../../services/api';
import { Tag, Plus, Edit2, Trash2, ToggleLeft, ToggleRight, Calendar, Clock, Users, Layers, AlertTriangle, Save, X, ArrowRightCircle, DollarSign, Gift, Sparkles, TrendingUp, Info, CheckCircle2, Circle, Calculator, Hash, Palette } from 'lucide-react';

type PromoStep = 'INFO' | 'SCHEDULE' | 'RULES' | 'LIMITS';

export const PromotionTab: React.FC = () => {
    const { state, dispatch } = useAppContext();
    const { showToast } = useToast();

    const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
    const [promoStep, setPromoStep] = useState<PromoStep>('INFO');
    const [editingPromo, setEditingPromo] = useState<Partial<Promotion> | null>(null);

    const openPromoModal = (promo?: Promotion) => {
        if (promo) {
            setEditingPromo({ ...promo });
        } else {
            setEditingPromo({
                code: '',
                name: '',
                description: '',
                type: 'DISCOUNT_BILL',
                isActive: true,
                priority: 10,
                style: 'PINK',
                customColor: '#EC4899', // Default Pink
                discountValue: 0,
                discountUnit: 'PERCENT',
                audience: ['ALL'],
                schedule: {
                    startDate: Date.now(),
                    endDate: Date.now() + 86400000 * 30,
                    daysOfWeek: [],
                    startHour: '00:00',
                    endHour: '23:59'
                },
                conditions: {},
                limits: {},
                stats: { totalRevenue: 0, totalDiscountGiven: 0, usageCount: 0 },
                // Init complex objects
                comboConfig: { items: [], fixedPrice: 0 },
                benefitConfig: { buyQuantity: 1, getQuantity: 1, discountPercent: 100 }
            });
        }
        setPromoStep('INFO');
        setIsPromoModalOpen(true);
    };

    const handleSavePromo = async () => {
        if (!editingPromo?.name || !editingPromo?.type) {
            showToast("Vui lòng nhập tên và loại khuyến mãi", "error");
            return;
        }
        if (!editingPromo.code || editingPromo.code.length > 3) {
            showToast("Mã thẻ phải từ 1-3 ký tự", "error");
            return;
        }

        // Validation Rule 50%
        if (editingPromo.type === 'DISCOUNT_BILL' && editingPromo.discountUnit === 'PERCENT' && editingPromo.discountValue! > 50) {
            showToast("Giảm giá hóa đơn tối đa 50% theo quy định!", "error");
            return;
        }

        // Validation Combo
        if (editingPromo.type === 'COMBO_FIXED' && (!editingPromo.comboConfig?.items?.length || editingPromo.comboConfig.items.length < 2)) {
            showToast("Combo phải có ít nhất 2 món!", "error");
            return;
        }

        try {
            if (editingPromo.id) {
                await api.updatePromotion(editingPromo.id, editingPromo);
                dispatch({ type: 'DELETE_PROMOTION', payload: editingPromo.id });
                dispatch({ type: 'ADD_PROMOTION', payload: editingPromo as Promotion });
                showToast("Đã cập nhật", "success");
            } else {
                const result = await api.createPromotion(editingPromo);
                dispatch({ type: 'ADD_PROMOTION', payload: result });
                showToast("Đã tạo mới", "success");
            }
            setIsPromoModalOpen(false);
            setEditingPromo(null);
        } catch (error: any) {
            showToast(error.message || 'Lỗi khi lưu khuyến mãi', 'error');
        }
    };

    const handleDeletePromo = async (id: string) => {
        if (confirm("Xóa khuyến mãi này?")) {
            try {
                // Note: Add deletePromotion API if needed
                dispatch({ type: 'DELETE_PROMOTION', payload: id });
                showToast("Đã xóa", "success");
            } catch (error: any) {
                showToast(error.message || 'Lỗi khi xóa', 'error');
            }
        }
    };

    const togglePromo = async (id: string) => {
        const promo = state.promotions.find(p => p.id === id);
        if (!promo) return;
        try {
            await api.togglePromotion(id, !promo.isActive);
            dispatch({ type: 'TOGGLE_PROMOTION', payload: id });
        } catch (error: any) {
            showToast(error.message || 'Lỗi khi chuyển trạng thái', 'error');
        }
    };

    const activePromos = state.promotions.filter(p => p.isActive).length;
    const totalRevenue = state.promotions.reduce((sum, p) => sum + p.stats.totalRevenue, 0);

    // Helper for Combo Picker
    const toggleComboItem = (itemId: string) => {
        setEditingPromo(prev => {
            if (!prev || !prev.comboConfig) return prev;
            const currentItems = prev.comboConfig.items || [];
            const newItems = currentItems.includes(itemId)
                ? currentItems.filter(i => i !== itemId)
                : [...currentItems, itemId];
            return { ...prev, comboConfig: { ...prev.comboConfig, items: newItems } };
        });
    };

    // Combo Calculation Helper
    const comboStats = useMemo(() => {
        if (!editingPromo?.comboConfig?.items) return { totalOriginal: 0, savings: 0, items: [] };

        const selectedItems = state.menuItems.filter(m => editingPromo.comboConfig?.items?.includes(m.id));
        const totalOriginal = selectedItems.reduce((sum, item) => sum + item.price, 0);
        const fixedPrice = editingPromo.comboConfig.fixedPrice || 0;
        const savings = totalOriginal - fixedPrice;
        const percent = totalOriginal > 0 ? Math.round((savings / totalOriginal) * 100) : 0;

        return { totalOriginal, savings, percent, items: selectedItems };
    }, [editingPromo?.comboConfig, state.menuItems]);

    return (
        <div className="flex flex-col h-full animate-in fade-in">
            {/* Header Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                    <div className="p-3 bg-green-100 text-green-600 rounded-xl"><Tag size={24} /></div>
                    <div>
                        <p className="text-gray-500 text-sm font-medium">Đang chạy</p>
                        <p className="text-2xl font-bold text-gray-800">{activePromos}</p>
                    </div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                    <div className="p-3 bg-blue-100 text-blue-600 rounded-xl"><TrendingUp size={24} /></div>
                    <div>
                        <p className="text-gray-500 text-sm font-medium">Doanh thu KM</p>
                        <p className="text-2xl font-bold text-gray-800">{totalRevenue.toLocaleString()}đ</p>
                    </div>
                </div>
                <div className="col-span-2 flex justify-end items-center">
                    <button onClick={() => openPromoModal()} className="bg-primary-600 text-white px-6 py-4 rounded-xl font-bold flex items-center gap-2 hover:bg-primary-700 shadow-lg shadow-primary-200">
                        <Plus size={24} /> Tạo chương trình mới
                    </button>
                </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto pr-2">
                <div className="grid grid-cols-1 gap-6">
                    {state.promotions.sort((a, b) => b.priority - a.priority).map(promo => {
                        const isExpired = Date.now() > promo.schedule.endDate;
                        return (
                            <div key={promo.id} className={`bg-white rounded-3xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-all relative overflow-hidden group ${!promo.isActive ? 'opacity-70' : ''}`}>
                                <div
                                    className="absolute left-0 top-0 bottom-0 w-2"
                                    style={{ backgroundColor: promo.customColor || '#ccc' }}
                                ></div>
                                <div className="flex justify-between items-start pl-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            {/* Code Badge */}
                                            <span className="px-2 py-1 text-white text-xs font-black rounded uppercase shadow-sm" style={{ backgroundColor: promo.customColor || '#ccc' }}>
                                                {promo.code}
                                            </span>
                                            <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs font-bold rounded uppercase">
                                                {promo.type === 'BUY_X_GET_Y' ? 'MUA X TẶNG Y' : promo.type === 'COMBO_FIXED' ? 'GIÁ COMBO' : 'GIẢM HÓA ĐƠN'}
                                            </span>
                                            <span className="text-xs text-gray-400 font-bold flex items-center gap-1"><Layers size={12} /> Ưu tiên: {promo.priority}</span>
                                        </div>
                                        <h3 className="text-xl font-bold text-gray-800 mb-1 flex items-center gap-2">
                                            {promo.name}
                                            {isExpired && <span className="text-red-500 text-xs bg-red-50 px-2 py-0.5 rounded-full flex items-center gap-1"><AlertTriangle size={10} /> Hết hạn</span>}
                                        </h3>
                                        <p className="text-gray-500 text-sm mb-4">{promo.description}</p>
                                        <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                                            <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-lg border border-gray-100">
                                                <Calendar size={14} className="text-gray-400" />
                                                {new Date(promo.schedule.startDate).toLocaleDateString('vi-VN')} - {new Date(promo.schedule.endDate).toLocaleDateString('vi-VN')}
                                            </div>
                                            <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-lg border border-gray-100">
                                                <Clock size={14} className="text-gray-400" />
                                                {promo.schedule.startHour} - {promo.schedule.endHour}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-3">
                                        <div className="flex gap-2">
                                            <button onClick={() => togglePromo(promo.id)} className={`p-2 rounded-xl ${promo.isActive ? 'text-green-600 bg-green-50' : 'text-gray-400 bg-gray-100'}`}>
                                                {promo.isActive ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
                                            </button>
                                            <button onClick={() => openPromoModal(promo)} className="p-2 text-blue-600 bg-blue-50 rounded-xl"><Edit2 size={20} /></button>
                                            <button onClick={() => handleDeletePromo(promo.id)} className="p-2 text-red-600 bg-red-50 rounded-xl"><Trash2 size={20} /></button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Wizard Modal */}
            {isPromoModalOpen && editingPromo && (
                <div className={`fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 ${editingPromo.type === 'COMBO_FIXED' ? 'items-center' : ''}`}>
                    <div className={`bg-white rounded-[32px] w-full shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95
                      ${editingPromo.type === 'COMBO_FIXED' && promoStep === 'RULES' ? 'max-w-5xl h-[90vh]' : 'max-w-2xl h-[85vh]'}
                  `}>
                        <div className="p-6 pb-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <div>
                                <h3 className="text-2xl font-bold text-gray-800">{editingPromo.id ? 'Cập nhật' : 'Tạo mới'} CTKM</h3>
                                <p className="text-sm text-gray-500">Bước: {promoStep}</p>
                            </div>
                            <button onClick={() => setIsPromoModalOpen(false)} className="p-2 bg-white rounded-full text-gray-500 hover:bg-gray-200"><X size={20} /></button>
                        </div>
                        <div className="flex border-b border-gray-100 bg-white px-6">
                            {['INFO', 'SCHEDULE', 'RULES', 'LIMITS'].map((step, idx) => (
                                <button key={step} onClick={() => setPromoStep(step as PromoStep)} className={`flex-1 py-3 text-sm font-bold border-b-2 transition-colors ${promoStep === step ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-400'}`}>
                                    {idx + 1}. {step}
                                </button>
                            ))}
                        </div>
                        <div className="flex-1 overflow-y-auto p-8 bg-white">
                            {promoStep === 'INFO' && (
                                <div className="space-y-5">
                                    <div className="grid grid-cols-4 gap-4">
                                        {/* Code Input */}
                                        <div className="col-span-1">
                                            <label className="block text-xs font-bold text-gray-500 mb-1 ml-1 uppercase">Mã Thẻ (3 ký tự)</label>
                                            <div className="relative">
                                                <input
                                                    value={editingPromo.code || ''}
                                                    onChange={e => setEditingPromo({ ...editingPromo, code: e.target.value.toUpperCase().slice(0, 3) })}
                                                    className="w-full p-3 pl-9 border rounded-xl font-mono uppercase font-bold text-center tracking-widest"
                                                    placeholder="VD: KM1"
                                                    maxLength={3}
                                                />
                                                <Hash size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                            </div>
                                        </div>
                                        {/* Name Input */}
                                        <div className="col-span-3">
                                            <label className="block text-xs font-bold text-gray-500 mb-1 ml-1 uppercase">Tên Chương Trình</label>
                                            <input value={editingPromo.name} onChange={e => setEditingPromo({ ...editingPromo, name: e.target.value })} className="w-full p-3 border rounded-xl" placeholder="VD: Khai trương hồng phát" />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 mb-1 ml-1 uppercase">Mô tả</label>
                                        <textarea value={editingPromo.description} onChange={e => setEditingPromo({ ...editingPromo, description: e.target.value })} className="w-full p-3 border rounded-xl" rows={3} placeholder="Mô tả chi tiết..." />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 mb-1 ml-1 uppercase">Màu Sắc Thẻ</label>
                                            <div className="flex items-center gap-3 border p-2 rounded-xl">
                                                <input
                                                    type="color"
                                                    value={editingPromo.customColor || '#EC4899'}
                                                    onChange={e => setEditingPromo({ ...editingPromo, customColor: e.target.value })}
                                                    className="w-10 h-10 rounded cursor-pointer border-none p-0"
                                                />
                                                <span className="font-mono text-sm">{editingPromo.customColor || '#EC4899'}</span>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 mb-1 ml-1 uppercase">Độ ưu tiên</label>
                                            <input type="number" value={editingPromo.priority} onChange={e => setEditingPromo({ ...editingPromo, priority: Number(e.target.value) })} className="w-full p-3 border rounded-xl" placeholder="Cao hiển thị trước" />
                                        </div>
                                    </div>
                                </div>
                            )}
                            {promoStep === 'SCHEDULE' && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 gap-4">
                                        <input type="date" value={new Date(editingPromo.schedule?.startDate || Date.now()).toISOString().split('T')[0]} onChange={e => setEditingPromo({ ...editingPromo, schedule: { ...editingPromo.schedule!, startDate: new Date(e.target.value).getTime() } })} className="w-full p-2 rounded-lg border" />
                                        <input type="date" value={new Date(editingPromo.schedule?.endDate || Date.now()).toISOString().split('T')[0]} onChange={e => setEditingPromo({ ...editingPromo, schedule: { ...editingPromo.schedule!, endDate: new Date(e.target.value).getTime() } })} className="w-full p-2 rounded-lg border" />
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <input type="time" value={editingPromo.schedule?.startHour} onChange={e => setEditingPromo({ ...editingPromo, schedule: { ...editingPromo.schedule!, startHour: e.target.value } })} className="p-2 border rounded-lg w-full" />
                                        <span>-</span>
                                        <input type="time" value={editingPromo.schedule?.endHour} onChange={e => setEditingPromo({ ...editingPromo, schedule: { ...editingPromo.schedule!, endHour: e.target.value } })} className="p-2 border rounded-lg w-full" />
                                    </div>
                                    <div className="flex flex-wrap gap-3">
                                        {['ALL', 'MEMBER', 'VIP', 'NEW_CUSTOMER'].map(aud => (
                                            <button key={aud} onClick={() => { const current = editingPromo.audience || []; setEditingPromo({ ...editingPromo, audience: current.includes(aud as any) ? current.filter(a => a !== aud) : [...current, aud] as any }); }} className={`px-4 py-2 rounded-full border text-sm font-bold ${editingPromo.audience?.includes(aud as any) ? 'bg-primary-600 text-white' : 'bg-white'}`}>{aud}</button>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {promoStep === 'RULES' && (
                                <div className="space-y-6 h-full flex flex-col">
                                    {/* TYPE SELECTOR */}
                                    <div className="grid grid-cols-3 gap-3 shrink-0">
                                        {[{ id: 'DISCOUNT_BILL', label: 'Giảm Hóa Đơn' }, { id: 'BUY_X_GET_Y', label: 'Mua X Tặng Y' }, { id: 'COMBO_FIXED', label: 'Giá Combo' }].map(t => (
                                            <button key={t.id} onClick={() => setEditingPromo({ ...editingPromo, type: t.id as any })} className={`p-4 rounded-xl border text-sm font-bold ${editingPromo.type === t.id ? 'bg-primary-50 border-primary-500 text-primary-800' : 'bg-white'}`}>{t.label}</button>
                                        ))}
                                    </div>

                                    {/* 1. DISCOUNT BILL UI */}
                                    {editingPromo.type === 'DISCOUNT_BILL' && (
                                        <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                                            <h4 className="font-bold mb-3 text-gray-700">Giảm giá hóa đơn</h4>
                                            <div className="flex gap-4">
                                                <input type="number" value={editingPromo.discountValue} onChange={e => setEditingPromo({ ...editingPromo, discountValue: Number(e.target.value) })} className="w-full p-2 border rounded-lg" placeholder="Giá trị giảm" />
                                                <select value={editingPromo.discountUnit} onChange={e => setEditingPromo({ ...editingPromo, discountUnit: e.target.value as any })} className="w-full p-2 border rounded-lg bg-white">
                                                    <option value="PERCENT">%</option>
                                                    <option value="FIXED_AMOUNT">VNĐ</option>
                                                </select>
                                            </div>
                                            {editingPromo.discountUnit === 'PERCENT' && (
                                                <p className="text-xs text-orange-600 mt-2 flex items-center gap-1"><Info size={12} /> Tối đa 50% theo quy định.</p>
                                            )}
                                        </div>
                                    )}

                                    {/* 2. BUY X GET Y UI */}
                                    {editingPromo.type === 'BUY_X_GET_Y' && (
                                        <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 space-y-4">
                                            <h4 className="font-bold text-gray-700">Điều kiện MUA</h4>
                                            <div className="flex gap-3 items-center">
                                                <span className="text-sm">Mua</span>
                                                <input
                                                    type="number"
                                                    value={editingPromo.benefitConfig?.buyQuantity}
                                                    onChange={e => setEditingPromo({ ...editingPromo, benefitConfig: { ...editingPromo.benefitConfig!, buyQuantity: Number(e.target.value) } })}
                                                    className="w-16 p-2 border rounded-lg text-center"
                                                />
                                                <select
                                                    value={editingPromo.benefitConfig?.buyItemId || ''}
                                                    onChange={e => setEditingPromo({ ...editingPromo, benefitConfig: { ...editingPromo.benefitConfig!, buyItemId: e.target.value || undefined } })}
                                                    className="flex-1 p-2 border rounded-lg bg-white"
                                                >
                                                    <option value="">Bất kỳ (theo danh mục)</option>
                                                    {state.menuItems.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                                                </select>
                                            </div>
                                            {!editingPromo.benefitConfig?.buyItemId && (
                                                <select
                                                    value={editingPromo.conditions?.targetCategory || ''}
                                                    onChange={e => setEditingPromo({ ...editingPromo, conditions: { ...editingPromo.conditions, targetCategory: e.target.value } })}
                                                    className="w-full p-2 border rounded-lg bg-white"
                                                >
                                                    <option value="">-- Chọn danh mục áp dụng --</option>
                                                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                                </select>
                                            )}

                                            <div className="border-t border-gray-200 pt-4">
                                                <h4 className="font-bold text-gray-700 mb-3">Quyền lợi TẶNG (hoặc giảm)</h4>
                                                <div className="flex gap-3 items-center mb-3">
                                                    <span className="text-sm">Tặng</span>
                                                    <input
                                                        type="number"
                                                        value={editingPromo.benefitConfig?.getQuantity}
                                                        onChange={e => setEditingPromo({ ...editingPromo, benefitConfig: { ...editingPromo.benefitConfig!, getQuantity: Number(e.target.value) } })}
                                                        className="w-16 p-2 border rounded-lg text-center"
                                                    />
                                                    <select
                                                        value={editingPromo.benefitConfig?.getItemId || ''}
                                                        onChange={e => setEditingPromo({ ...editingPromo, benefitConfig: { ...editingPromo.benefitConfig!, getItemId: e.target.value || undefined } })}
                                                        className="flex-1 p-2 border rounded-lg bg-white"
                                                    >
                                                        <option value="">Chính món đó (hoặc cùng loại)</option>
                                                        {state.menuItems.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                                                    </select>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm">Giảm</span>
                                                    <input
                                                        type="number"
                                                        value={editingPromo.benefitConfig?.discountPercent}
                                                        onChange={e => setEditingPromo({ ...editingPromo, benefitConfig: { ...editingPromo.benefitConfig!, discountPercent: Number(e.target.value) } })}
                                                        className="w-20 p-2 border rounded-lg text-center font-bold text-green-600"
                                                    />
                                                    <span className="text-sm">% cho món được tặng</span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* 3. COMBO UI (IMPROVED LAYOUT) */}
                                    {editingPromo.type === 'COMBO_FIXED' && (
                                        <div className="flex-1 flex flex-col overflow-hidden">
                                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full min-h-[400px]">

                                                {/* Left Column: Menu Picker */}
                                                <div className="lg:col-span-2 flex flex-col border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-sm">
                                                    <div className="p-4 bg-gray-50 border-b border-gray-100 font-bold text-gray-700 flex justify-between items-center">
                                                        <span>1. Chọn các món trong Combo</span>
                                                        <span className="text-xs font-normal bg-white px-2 py-1 rounded border">
                                                            Đã chọn: {editingPromo.comboConfig?.items?.length || 0}
                                                        </span>
                                                    </div>
                                                    <div className="flex-1 overflow-y-auto p-4 bg-white">
                                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                                            {state.menuItems.map(m => {
                                                                const isSelected = editingPromo.comboConfig?.items?.includes(m.id);
                                                                return (
                                                                    <div
                                                                        key={m.id}
                                                                        onClick={() => toggleComboItem(m.id)}
                                                                        className={`relative p-2 rounded-xl border cursor-pointer transition-all flex flex-col gap-2 group
                                                                        ${isSelected ? 'bg-primary-50 border-primary-500 ring-1 ring-primary-500' : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'}
                                                                    `}
                                                                    >
                                                                        <div className="relative aspect-square rounded-lg overflow-hidden bg-gray-100">
                                                                            <img src={m.image} alt={m.name} className="w-full h-full object-cover" />
                                                                            {isSelected && (
                                                                                <div className="absolute inset-0 bg-primary-900/20 flex items-center justify-center backdrop-blur-[1px]">
                                                                                    <CheckCircle2 className="text-white drop-shadow-md" size={32} fill="currentColor" />
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                        <div>
                                                                            <div className={`font-bold text-sm line-clamp-1 ${isSelected ? 'text-primary-800' : 'text-gray-700'}`}>{m.name}</div>
                                                                            <div className="text-xs text-gray-500">{m.price.toLocaleString()}đ</div>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Right Column: Calculator */}
                                                <div className="flex flex-col border border-gray-200 rounded-2xl overflow-hidden bg-slate-50 shadow-sm">
                                                    <div className="p-4 bg-white border-b border-gray-200 font-bold text-gray-700 flex items-center gap-2">
                                                        <Calculator size={18} /> 2. Tính giá bán
                                                    </div>

                                                    <div className="flex-1 overflow-y-auto p-4 space-y-2">
                                                        {comboStats.items.length === 0 ? (
                                                            <div className="text-center text-gray-400 py-10 text-sm">Chưa chọn món nào</div>
                                                        ) : (
                                                            comboStats.items.map(item => (
                                                                <div key={item.id} className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-200 text-sm shadow-sm">
                                                                    <span className="font-medium text-gray-700 truncate flex-1 pr-2">{item.name}</span>
                                                                    <span className="text-gray-500">{item.price.toLocaleString()}</span>
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>

                                                    {/* Calculation Footer */}
                                                    <div className="p-5 bg-white border-t border-gray-200 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] z-10 space-y-4">
                                                        <div className="flex justify-between items-center text-gray-500 text-sm">
                                                            <span>Tổng giá gốc:</span>
                                                            <span className="font-medium line-through">{comboStats.totalOriginal.toLocaleString()}đ</span>
                                                        </div>

                                                        <div>
                                                            <label className="block text-xs font-bold text-primary-700 uppercase mb-1">Giá bán Combo</label>
                                                            <div className="relative">
                                                                <input
                                                                    type="number"
                                                                    value={editingPromo.comboConfig?.fixedPrice || 0}
                                                                    onChange={e => setEditingPromo({ ...editingPromo, comboConfig: { ...editingPromo.comboConfig!, fixedPrice: Number(e.target.value) } })}
                                                                    className="w-full p-3 pr-10 border-2 border-primary-200 rounded-xl text-right font-bold text-xl text-primary-800 focus:border-primary-500 outline-none transition-all"
                                                                    placeholder="0"
                                                                />
                                                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">đ</span>
                                                            </div>
                                                        </div>

                                                        {comboStats.savings > 0 && (
                                                            <div className="bg-green-50 p-3 rounded-xl border border-green-200 flex items-center justify-between">
                                                                <div className="flex items-center gap-2 text-green-700 font-bold text-sm">
                                                                    <Sparkles size={16} /> Tiết kiệm
                                                                </div>
                                                                <div className="text-right">
                                                                    <div className="text-green-700 font-bold">{comboStats.savings.toLocaleString()}đ</div>
                                                                    <div className="text-[10px] text-green-600 font-bold bg-white px-1.5 rounded inline-block shadow-sm">
                                                                        Giảm {comboStats.percent}%
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}
                                                        {comboStats.savings < 0 && (
                                                            <div className="text-center text-xs text-red-500 font-bold bg-red-50 p-2 rounded-lg">
                                                                Giá bán đang cao hơn giá gốc!
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                            {promoStep === 'LIMITS' && (
                                <div className="space-y-5">
                                    <input type="number" value={editingPromo.limits?.maxUsagePerCustomer || ''} onChange={e => setEditingPromo({ ...editingPromo, limits: { ...editingPromo.limits, maxUsagePerCustomer: Number(e.target.value) } })} className="w-full p-3 border rounded-xl" placeholder="Giới hạn số lần dùng mỗi khách" />
                                    <input type="number" value={editingPromo.limits?.maxDiscountAmount || ''} onChange={e => setEditingPromo({ ...editingPromo, limits: { ...editingPromo.limits, maxDiscountAmount: Number(e.target.value) } })} className="w-full p-3 border rounded-xl" placeholder="Ngân sách tối đa (Tổng tiền)" />
                                </div>
                            )}
                        </div>
                        <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-between">
                            {promoStep !== 'INFO' ? <button onClick={() => setPromoStep(prev => prev === 'LIMITS' ? 'RULES' : prev === 'RULES' ? 'SCHEDULE' : 'INFO')} className="px-6 py-3 bg-white border border-gray-300 rounded-xl font-bold">Quay lại</button> : <div></div>}
                            {promoStep !== 'LIMITS' ? <button onClick={() => setPromoStep(prev => prev === 'INFO' ? 'SCHEDULE' : prev === 'SCHEDULE' ? 'RULES' : 'LIMITS')} className="px-6 py-3 bg-primary-600 text-white rounded-xl font-bold">Tiếp theo</button> : <button onClick={handleSavePromo} className="px-8 py-3 bg-green-600 text-white rounded-xl font-bold flex items-center gap-2"><Save size={20} /> Lưu</button>}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
