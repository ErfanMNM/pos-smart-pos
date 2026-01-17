
import React, { useState } from 'react';
import { useAppContext, useToast } from '../../App';
import { MenuItem, Ingredient, RecipeItem } from '../../types';
import { api } from '../../services/api';
import { Coffee, Archive, Plus, Edit2, Trash2, Save, X, Beaker } from 'lucide-react';

export const MenuTab: React.FC<{ subTab: 'MENU' | 'INGREDIENTS' }> = ({ subTab }) => {
    const { state, dispatch } = useAppContext();
    const { showToast } = useToast();

    const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);
    const [newIngredient, setNewIngredient] = useState<Partial<Ingredient>>({ name: '', unit: 'g' });
    const [isSaving, setIsSaving] = useState(false);

    // State for Recipe Editing
    const [selectedIngredientId, setSelectedIngredientId] = useState<string>('');
    const [recipeQuantity, setRecipeQuantity] = useState<number>(0);

    // --- MENU HELPERS ---
    const handleSaveItem = async () => {
        if (!editingItem?.name || !editingItem?.price) return;
        setIsSaving(true);
        try {
            if (editingItem.id) {
                await api.updateMenuItem(editingItem.id, editingItem);
                dispatch({ type: 'UPDATE_MENU_ITEM', payload: editingItem as MenuItem });
            } else {
                const result = await api.createMenuItem({ ...editingItem, image: editingItem.image || 'https://picsum.photos/200' });
                dispatch({ type: 'ADD_MENU_ITEM', payload: result });
            }
            setIsMenuModalOpen(false);
            setEditingItem(null);
            showToast('Đã lưu món', 'success');
        } catch (error: any) {
            showToast(error.message || 'Lỗi khi lưu món', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteItem = async (id: string) => {
        if (confirm('Xóa món này?')) {
            try {
                await api.deleteMenuItem(id);
                dispatch({ type: 'DELETE_MENU_ITEM', payload: id });
                showToast('Đã xóa món', 'success');
            } catch (error: any) {
                showToast(error.message || 'Lỗi khi xóa món', 'error');
            }
        }
    };

    // Recipe Helpers
    const handleAddIngredientToRecipe = () => {
        if (!selectedIngredientId || recipeQuantity <= 0) {
            showToast('Vui lòng chọn nguyên liệu và nhập số lượng hợp lệ', 'error');
            return;
        }

        const newRecipeItem: RecipeItem = {
            ingredientId: selectedIngredientId,
            quantity: recipeQuantity
        };

        setEditingItem(prev => {
            if (!prev) return null;
            const currentRecipe = prev.recipe || [];
            // If already exists, update quantity
            const exists = currentRecipe.find(r => r.ingredientId === selectedIngredientId);
            let updatedRecipe;
            if (exists) {
                updatedRecipe = currentRecipe.map(r => r.ingredientId === selectedIngredientId ? { ...r, quantity: recipeQuantity } : r);
            } else {
                updatedRecipe = [...currentRecipe, newRecipeItem];
            }
            return { ...prev, recipe: updatedRecipe };
        });

        setSelectedIngredientId('');
        setRecipeQuantity(0);
    };

    const handleRemoveIngredientFromRecipe = (ingId: string) => {
        setEditingItem(prev => {
            if (!prev) return null;
            return { ...prev, recipe: (prev.recipe || []).filter(r => r.ingredientId !== ingId) };
        });
    };

    // --- INGREDIENT HELPERS ---
    const handleAddIngredient = async () => {
        if (!newIngredient.name) return;
        setIsSaving(true);
        try {
            const result = await api.createIngredient({
                name: newIngredient.name,
                unit: newIngredient.unit || 'g',
                currentStock: 0,
                minStock: 0,
                costPerUnit: 0
            });
            dispatch({ type: 'ADD_INGREDIENT', payload: result });
            setNewIngredient({ name: '', unit: 'g' });
            showToast('Đã thêm nguyên liệu', 'success');
        } catch (error: any) {
            showToast(error.message || 'Lỗi khi thêm nguyên liệu', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteIngredient = async (id: string) => {
        if (confirm('Xóa nguyên liệu?')) {
            try {
                // Note: Need to add deleteIngredient API if not exists
                dispatch({ type: 'DELETE_INGREDIENT', payload: id });
                showToast('Đã xóa nguyên liệu', 'success');
            } catch (error: any) {
                showToast(error.message || 'Lỗi khi xóa', 'error');
            }
        }
    };

    if (subTab === 'MENU') {
        return (
            <div className="h-full flex flex-col animate-in fade-in">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">Quản lý Menu</h2>
                    <button onClick={() => { setEditingItem({ name: '', price: 0, category: 'Cà phê', recipe: [] }); setIsMenuModalOpen(true); }} className="bg-primary-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2">
                        <Plus size={20} /> Thêm món
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {state.menuItems.map(item => (
                            <div key={item.id} className="bg-white border border-gray-100 rounded-xl p-4 flex gap-4 shadow-sm hover:shadow-md transition">
                                <img src={item.image} alt={item.name} className="w-16 h-16 rounded-lg bg-gray-100 object-cover" />
                                <div className="flex-1">
                                    <h3 className="font-bold text-gray-800">{item.name}</h3>
                                    <p className="text-sm text-gray-500">{item.category}</p>
                                    <div className="flex justify-between items-center mt-1">
                                        <p className="text-primary-600 font-bold">{item.price.toLocaleString()}đ</p>
                                        {item.recipe && item.recipe.length > 0 && <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded font-bold">Có công thức</span>}
                                    </div>
                                </div>
                                <div className="flex flex-col gap-2">
                                    <button onClick={() => { setEditingItem({ ...item, recipe: item.recipe || [] }); setIsMenuModalOpen(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={16} /></button>
                                    <button onClick={() => handleDeleteItem(item.id)} className="p-2 text-red-600 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {isMenuModalOpen && (
                    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl w-full max-w-2xl p-6 flex flex-col max-h-[90vh]">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold text-gray-800">{editingItem?.id ? 'Sửa món' : 'Thêm món mới'}</h3>
                                <button onClick={() => setIsMenuModalOpen(false)} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200"><X size={20} /></button>
                            </div>

                            <div className="flex-1 overflow-y-auto space-y-6 pr-2">
                                {/* Basic Info */}
                                <div className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
                                    <h4 className="font-bold text-gray-700">Thông tin cơ bản</h4>
                                    <div className="grid grid-cols-2 gap-4">
                                        <input value={editingItem?.name} onChange={e => setEditingItem({ ...editingItem, name: e.target.value })} placeholder="Tên món" className="w-full p-2 border rounded-lg" />
                                        <select value={editingItem?.category} onChange={e => setEditingItem({ ...editingItem, category: e.target.value })} className="w-full p-2 border rounded-lg bg-white">
                                            {['Cà phê', 'Trà', 'Bánh', 'Đồ uống', 'Topping'].map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <input type="number" value={editingItem?.price} onChange={e => setEditingItem({ ...editingItem, price: Number(e.target.value) })} placeholder="Giá bán (VNĐ)" className="w-full p-2 border rounded-lg" />
                                        <input value={editingItem?.image} onChange={e => setEditingItem({ ...editingItem, image: e.target.value })} placeholder="URL Hình ảnh" className="w-full p-2 border rounded-lg" />
                                    </div>
                                    <textarea value={editingItem?.description} onChange={e => setEditingItem({ ...editingItem, description: e.target.value })} placeholder="Mô tả" className="w-full p-2 border rounded-lg" rows={2} />
                                </div>

                                {/* Recipe Builder */}
                                <div className="bg-purple-50 p-4 rounded-xl border border-purple-100">
                                    <h4 className="font-bold text-purple-800 mb-3 flex items-center gap-2"><Beaker size={18} /> Định lượng (Công thức)</h4>

                                    {/* Add Ingredient Row */}
                                    <div className="flex gap-2 mb-4 items-end">
                                        <div className="flex-1">
                                            <label className="text-xs font-bold text-gray-500 mb-1 block">Chọn nguyên liệu</label>
                                            <select
                                                value={selectedIngredientId}
                                                onChange={e => setSelectedIngredientId(e.target.value)}
                                                className="w-full p-2 border rounded-lg bg-white"
                                            >
                                                <option value="">-- Chọn --</option>
                                                {state.ingredients.map(ing => (
                                                    <option key={ing.id} value={ing.id}>{ing.name} ({ing.unit})</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="w-32">
                                            <label className="text-xs font-bold text-gray-500 mb-1 block">Định lượng</label>
                                            <input
                                                type="number"
                                                value={recipeQuantity}
                                                onChange={e => setRecipeQuantity(Number(e.target.value))}
                                                className="w-full p-2 border rounded-lg"
                                                placeholder="0.0"
                                            />
                                        </div>
                                        <button
                                            onClick={handleAddIngredientToRecipe}
                                            className="bg-purple-600 text-white p-2 rounded-lg hover:bg-purple-700 h-[42px] w-[42px] flex items-center justify-center"
                                        >
                                            <Plus size={20} />
                                        </button>
                                    </div>

                                    {/* Recipe List */}
                                    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                                        {(!editingItem?.recipe || editingItem.recipe.length === 0) ? (
                                            <div className="p-4 text-center text-gray-400 text-sm">Chưa có nguyên liệu nào</div>
                                        ) : (
                                            <table className="w-full text-sm text-left">
                                                <thead className="bg-gray-50 text-gray-500">
                                                    <tr>
                                                        <th className="p-2 pl-3">Nguyên liệu</th>
                                                        <th className="p-2 text-right">Định lượng</th>
                                                        <th className="p-2 w-10"></th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-100">
                                                    {editingItem.recipe.map((item, idx) => {
                                                        const ing = state.ingredients.find(i => i.id === item.ingredientId);
                                                        return (
                                                            <tr key={idx}>
                                                                <td className="p-2 pl-3">{ing?.name || 'Unknown'}</td>
                                                                <td className="p-2 text-right font-bold">{item.quantity} {ing?.unit}</td>
                                                                <td className="p-2 text-center">
                                                                    <button onClick={() => handleRemoveIngredientFromRecipe(item.ingredientId)} className="text-red-400 hover:text-red-600"><X size={14} /></button>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
                                <button onClick={() => setIsMenuModalOpen(false)} className="px-6 py-2.5 text-gray-600 font-bold hover:bg-gray-100 rounded-lg">Hủy</button>
                                <button onClick={handleSaveItem} className="px-6 py-2.5 bg-primary-600 text-white rounded-lg font-bold flex items-center gap-2 hover:bg-primary-700 shadow-lg shadow-primary-200">
                                    <Save size={18} /> Lưu thay đổi
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // INGREDIENTS VIEW
    return (
        <div className="h-full flex flex-col animate-in fade-in bg-white rounded-3xl border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 bg-gray-50 flex gap-2">
                <input value={newIngredient.name} onChange={e => setNewIngredient({ ...newIngredient, name: e.target.value })} placeholder="Tên nguyên liệu..." className="flex-1 p-2 border rounded-lg" />
                <select value={newIngredient.unit} onChange={e => setNewIngredient({ ...newIngredient, unit: e.target.value })} className="w-24 p-2 border rounded-lg bg-white">
                    <option value="g">gram</option><option value="ml">ml</option><option value="kg">kg</option><option value="l">lít</option><option value="pcs">cái</option><option value="box">hộp</option>
                </select>
                <button onClick={handleAddIngredient} className="bg-primary-600 text-white px-4 py-2 rounded-lg"><Plus size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
                <table className="w-full text-left">
                    <thead className="bg-white border-b border-gray-100">
                        <tr><th className="p-3">Tên</th><th className="p-3 text-center">Đơn vị</th><th className="p-3 text-right">Hành động</th></tr>
                    </thead>
                    <tbody>
                        {state.ingredients.map(ing => (
                            <tr key={ing.id} className="hover:bg-gray-50">
                                <td className="p-3">{ing.name}</td>
                                <td className="p-3 text-center"><span className="bg-gray-100 px-2 py-1 rounded text-xs">{ing.unit}</span></td>
                                <td className="p-3 text-right"><button onClick={() => handleDeleteIngredient(ing.id)} className="text-red-500 hover:bg-red-50 p-2 rounded"><Trash2 size={16} /></button></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
