/**
 * Customer Display Screen - Queue Display View
 * Shows order queue numbers and ready status for customers waiting
 */

import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../App';
import { OrderStatus } from '../types';
import { Coffee, Bell, Volume2, VolumeX, Maximize2 } from 'lucide-react';
import { api } from '../services/api';

export const CustomerDisplayView: React.FC = () => {
    const { state, dispatch } = useAppContext();
    const { config } = state;
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [currentPromoIndex, setCurrentPromoIndex] = useState(0);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const prevReadyOrdersRef = useRef<string[]>([]);

    // Get orders by status
    const preparingOrders = state.orders.filter(o => o.status === OrderStatus.PREPARING);
    const readyOrders = state.orders.filter(o => o.status === OrderStatus.READY);

    // Initialize audio
    useEffect(() => {
        audioRef.current = new Audio('data:audio/wav;base64,UklGRpQGAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YXAGAAB/e3t7f4CAgICAgH9/f39/gICAgICAfn5+fn5+gICAf39/f39/f4CAgH9/f35+fn9/gICAfn5+fn5+f3+AgH9/f35+fn9/gIB/f35+fn5/f4CAf39+fn5+f3+AgH9/fn5+fn9/gIB/f35+fn5/f4CAf39+fn5+f3+AgH9/fn5+fn9/gIB/f35+fn5/f4CAf39+fn5+f3+Af39+fn5+fn9/f39+fn5+fn5/f39/fn5+fn5+f39/f35+fn5+fn9/f39+fn5+fn5/f39/fn5+fn5/f3+Af35+fn5+f3+Af35+fn5+f4B/gX5+fn9/gH+AfYB/f3+AgH+Bf4B/gH+Af4J/gH+Af4GAgYGBgIGBgYODg4KDg4OEhISEhYWFhYaGhoeHh4iIiImJiYqKiouLi4yMjI2NjY6Ojo+Pj5CQkJGRkZKSkpOTk5SUlJWVlZaWlpeXl5iYmJmZmZqampubm5ycnJ2dnZ6enp+fn6CgoKGhoaKioqOjo6SkpKWlpaampqenp6ioqKmpqaqqqqurq6ysrK2tra6urq+vr7CwsLGxsbKysrOzs7S0tLW1tba2tre3t7i4uLm5ubq6uru7u7y8vL29vb6+vr+/v8DAwMHBwcLCwsPDw8TExMXFxcbGxsfHx8jIyMnJycrKysvLy8zMzM3Nzc7Ozs/Pz9DQ0NHR0dLS0tPT09TU1NXV1dbW1tfX19jY2NnZ2dra2tvb29zc3N3d3d7e3t/f3+Dg4OHh4eLi4uPj4+Tk5OXl5ebm5ufn5+jo6Onp6erq6uvr6+zs7O3t7e7u7u/v7/Dw8PHx8fLy8vPz8/T09PX19fb29vf39/j4+Pn5+fr6+vv7+/z8/P39/f7+/v///w==');
    }, []);

    // Auto-polling for updates
    useEffect(() => {
        const poll = async () => {
            try {
                const data = await api.getInitialData();
                dispatch({ type: 'SET_INITIAL_DATA', payload: data });

                // Check for newly ready orders
                const newReadyOrders = data.orders?.filter((o: any) => o.status === 'READY') || [];
                const newReadyIds = newReadyOrders.map((o: any) => o.id);
                const prevReadyIds = prevReadyOrdersRef.current;

                const justBecameReady = newReadyIds.filter((id: string) => !prevReadyIds.includes(id));
                if (justBecameReady.length > 0 && soundEnabled && audioRef.current) {
                    audioRef.current.play().catch(() => { });
                }

                prevReadyOrdersRef.current = newReadyIds;
            } catch (error) {
                console.error('Polling error:', error);
            }
        };

        const interval = setInterval(poll, 5000);
        return () => clearInterval(interval);
    }, [dispatch, soundEnabled]);

    // Promotion carousel
    const activePromotions = state.promotions.filter(p => p.isActive);
    useEffect(() => {
        if (activePromotions.length <= 1) return;
        const interval = setInterval(() => {
            setCurrentPromoIndex(prev => (prev + 1) % activePromotions.length);
        }, 8000);
        return () => clearInterval(interval);
    }, [activePromotions.length]);

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    };

    const getOrderNumber = (orderId: string) => orderId.slice(-4).toUpperCase();

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white flex flex-col font-sans">
            {/* Header */}
            <header className="px-8 py-4 bg-black/30 backdrop-blur-sm flex justify-between items-center border-b border-white/10">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary-500/20 rounded-2xl">
                        <Coffee className="text-primary-400" size={32} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">{config.appName || 'SmartCafe'}</h1>
                        <p className="text-white/50 text-sm">Màn hình khách hàng</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className={`p-3 rounded-xl transition ${soundEnabled ? 'bg-green-600' : 'bg-gray-700'}`}
                        title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                    >
                        {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
                    </button>
                    <button
                        onClick={toggleFullscreen}
                        className="p-3 rounded-xl bg-gray-700 hover:bg-gray-600 transition"
                        title="Toàn màn hình"
                    >
                        <Maximize2 size={20} />
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <div className="flex-1 flex">
                {/* Left: Queue Display */}
                <div className="flex-1 p-8 flex flex-col">
                    {/* Ready Orders - NOW SERVING */}
                    {readyOrders.length > 0 && (
                        <div className="mb-8">
                            <div className="flex items-center gap-3 mb-6">
                                <Bell className="text-green-400 animate-bounce" size={28} />
                                <h2 className="text-2xl font-bold text-green-400 uppercase tracking-wider">Đơn đã sẵn sàng</h2>
                            </div>
                            <div className="flex flex-wrap gap-4">
                                {readyOrders.map(order => (
                                    <div
                                        key={order.id}
                                        className="bg-gradient-to-br from-green-500 to-green-600 text-white px-8 py-6 rounded-3xl shadow-2xl animate-pulse"
                                    >
                                        <div className="text-5xl font-black tracking-wider">#{getOrderNumber(order.id)}</div>
                                        <div className="text-green-100 mt-2 text-lg">
                                            {order.tableId ? state.tables.find(t => t.id === order.tableId)?.name : 'Mang về'}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Preparing Orders */}
                    <div className="flex-1">
                        <h2 className="text-xl font-bold text-white/70 mb-4 uppercase tracking-wider">Đang chuẩn bị</h2>
                        <div className="flex flex-wrap gap-3">
                            {preparingOrders.map(order => (
                                <div
                                    key={order.id}
                                    className="bg-white/10 backdrop-blur-sm text-white px-6 py-4 rounded-2xl border border-white/20"
                                >
                                    <div className="text-3xl font-bold">#{getOrderNumber(order.id)}</div>
                                    <div className="text-white/50 text-sm mt-1">
                                        {order.tableId ? state.tables.find(t => t.id === order.tableId)?.name : 'Mang về'}
                                    </div>
                                </div>
                            ))}
                            {preparingOrders.length === 0 && readyOrders.length === 0 && (
                                <div className="text-white/30 text-xl py-8">Chưa có đơn hàng đang chờ</div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right: Promotions */}
                <div className="w-[400px] bg-black/20 backdrop-blur-sm border-l border-white/10 p-6 flex flex-col">
                    <h3 className="text-lg font-bold text-white/70 mb-4 uppercase tracking-wider">Khuyến mãi</h3>

                    {activePromotions.length > 0 ? (
                        <div className="flex-1 relative overflow-hidden rounded-3xl">
                            {activePromotions.map((promo, idx) => (
                                <div
                                    key={promo.id}
                                    className={`absolute inset-0 transition-all duration-700 ${idx === currentPromoIndex
                                            ? 'opacity-100 translate-x-0'
                                            : 'opacity-0 translate-x-full'
                                        }`}
                                >
                                    <div className="h-full bg-gradient-to-br from-primary-500 to-primary-700 rounded-3xl p-8 flex flex-col justify-between">
                                        <div>
                                            <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-bold mb-4 inline-block">
                                                {promo.code}
                                            </span>
                                            <h4 className="text-3xl font-bold mb-3">{promo.name}</h4>
                                            <p className="text-white/80 text-lg">{promo.description}</p>
                                        </div>
                                        <div className="text-5xl font-black">
                                            {promo.discountValue}{promo.discountUnit === 'PERCENT' ? '%' : 'đ'} OFF
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {/* Dots */}
                            {activePromotions.length > 1 && (
                                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                                    {activePromotions.map((_, idx) => (
                                        <div
                                            key={idx}
                                            className={`w-2 h-2 rounded-full transition-all ${idx === currentPromoIndex ? 'bg-white w-6' : 'bg-white/40'
                                                }`}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex-1 flex items-center justify-center">
                            <div className="text-center text-white/30">
                                <Coffee size={48} className="mx-auto mb-4" />
                                <p>Không có khuyến mãi hiện tại</p>
                            </div>
                        </div>
                    )}

                    {/* Time */}
                    <div className="mt-6 text-center">
                        <div className="text-4xl font-light text-white/60">
                            {new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
