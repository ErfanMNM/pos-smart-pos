import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAppContext, useToast } from '../App';
import { OrderStatus, Order } from '../types';
import { Clock, Check, ChefHat, ArrowRight, Volume2, VolumeX, Maximize2, RefreshCw } from 'lucide-react';
import { api } from '../services/api';

interface KitchenViewProps {
  standalone?: boolean; // When true, renders fullscreen without parent wrapper
}

export const KitchenView: React.FC<KitchenViewProps> = ({ standalone = false }) => {
  const { state, dispatch } = useAppContext();
  const { showToast } = useToast();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isPolling, setIsPolling] = useState(true);
  const [lastOrderCount, setLastOrderCount] = useState(0);
  const [isUpdating, setIsUpdating] = useState(false); // Prevents polling during status updates
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pendingRefreshRef = useRef(false); // Signals that a refresh is needed after update

  // Filter out completed/paid orders
  const activeOrders = state.orders.filter(
    o => o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.SERVED && o.status !== OrderStatus.CANCELLED
  ).sort((a, b) => a.timestamp - b.timestamp);

  // Initialize audio
  useEffect(() => {
    // Create audio element for notification
    audioRef.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVdgZeciW5VUESAo6+piFdJUpCysaF4RUJgo7y0lWZAR3e0t6yISEBjqbu6pXxORIWvu7KeeU5FibS6s5d0T0aIsri0mmxLUI6zuLaQYU9NjqewtZNeU1OOm6KvmWFZU42RmKSgbVpXipSVn5lxXVSJk5GalphuXViIjpCalf+rampjh4ySk5dkalyLj46Uk3pmYn+LjI6TfGxldoKFiI58cmhxen2Af3tzbnJ2dnd4e352c3F0dHR3e3x3dXBub21ud3l4d3NwcW90d3p4dHNwbnB0dnt5dnRxbW1vdHd6eXd0cm5sb3R3ent4dXJtbXB0eHt6d3Vyb25xdXh8fHl2c29ub3N4fH57eHVyb29xdXp9fXp4dXFwcXR5fX18eXdzcHBydnp+gH57eHRxcHN3e4CBfnt4dHJxc3d7gYKAfnp3c3Fzdnx/goF/fHhzczN3fIGEgoB8eHV0dXd8goWEgX15dnV2eXyChYWCf3t3dXV3e4CEhoSBfXl2dHZ5fYKGhoSBfXl2dXZ5fYKHh4WCfnp3dnZ5fYKHiIeBfnp3dnZ5fYKHiIeBfnp3dnZ5fYKHiIeBfnp3');
    setLastOrderCount(activeOrders.length);
  }, []);

  // Auto-polling for new orders
  useEffect(() => {
    if (!isPolling) return;

    const pollOrders = async () => {
      // Skip polling while an update is in progress to prevent race conditions
      if (isUpdating) {
        pendingRefreshRef.current = true;
        return;
      }

      try {
        const data = await api.getInitialData();
        dispatch({ type: 'SET_INITIAL_DATA', payload: data });

        // Check for new orders
        const newActiveOrders = data.orders?.filter(
          (o: any) => o.status !== 'COMPLETED' && o.status !== 'SERVED' && o.status !== 'CANCELLED'
        ) || [];

        if (newActiveOrders.length > lastOrderCount && soundEnabled && audioRef.current) {
          audioRef.current.play().catch(() => { });
          setLastOrderCount(newActiveOrders.length);
        } else if (newActiveOrders.length !== lastOrderCount) {
          setLastOrderCount(newActiveOrders.length);
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    };

    const interval = setInterval(pollOrders, 5000); // Poll every 5 seconds
    return () => clearInterval(interval);
  }, [isPolling, lastOrderCount, soundEnabled, dispatch, isUpdating]);

  // Force refresh data - used after status updates to get fresh server state
  const refreshData = useCallback(async () => {
    try {
      const data = await api.getInitialData();
      dispatch({ type: 'SET_INITIAL_DATA', payload: data });

      const newActiveOrders = data.orders?.filter(
        (o: any) => o.status !== 'COMPLETED' && o.status !== 'SERVED' && o.status !== 'CANCELLED'
      ) || [];
      setLastOrderCount(newActiveOrders.length);
    } catch (error) {
      console.error('Refresh error:', error);
    }
  }, [dispatch]);

  const handleStatusAdvance = async (order: Order) => {
    let nextStatus = order.status;
    if (order.status === OrderStatus.PENDING) nextStatus = OrderStatus.PREPARING;
    else if (order.status === OrderStatus.PREPARING) nextStatus = OrderStatus.READY;

    if (nextStatus !== order.status) {
      setIsUpdating(true); // Pause polling during update
      try {
        await api.updateOrderStatus(order.id, nextStatus);
        // Update local state immediately for responsive UI
        dispatch({ type: 'UPDATE_ORDER_STATUS', payload: { orderId: order.id, status: nextStatus } });
        // Refresh from server to ensure consistency after a short delay
        await new Promise(resolve => setTimeout(resolve, 500));
        await refreshData();
      } catch (error) {
        showToast("Lỗi cập nhật trạng thái!", "error");
        // Refresh to restore correct state on error
        await refreshData();
      } finally {
        setIsUpdating(false);
        pendingRefreshRef.current = false;
      }
    }
  };

  const getStatusText = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.PENDING: return 'Chờ nhận';
      case OrderStatus.PREPARING: return 'Đang nấu';
      case OrderStatus.READY: return 'Sẵn sàng';
      default: return status;
    }
  };

  // Get order age color (green -> yellow -> red based on time)
  const getOrderAgeColor = (timestamp: number) => {
    const minutesOld = Math.floor((Date.now() - timestamp) / 60000);
    if (minutesOld < 5) return 'text-green-400';
    if (minutesOld < 10) return 'text-yellow-400';
    return 'text-red-400';
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  return (
    <div className={`${standalone ? 'min-h-screen' : 'h-full'} bg-gray-900 text-white flex flex-col font-sans`}>
      <header className="px-8 py-6 bg-gray-800 shadow-lg border-b border-gray-700 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-orange-500/20 rounded-2xl">
            <ChefHat className="text-orange-500" size={32} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-wide text-gray-100">MÀN HÌNH BẾP</h1>
            <p className="text-gray-400 text-sm flex items-center gap-2">
              {isPolling && <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>}
              Tự động cập nhật mỗi 5 giây
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Sound Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-3 rounded-xl transition ${soundEnabled ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-400'}`}
            title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          >
            {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
          {/* Polling Toggle */}
          <button
            onClick={() => setIsPolling(!isPolling)}
            className={`p-3 rounded-xl transition ${isPolling ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-400'}`}
            title={isPolling ? 'Tạm dừng cập nhật' : 'Tiếp tục cập nhật'}
          >
            <RefreshCw size={20} className={isPolling ? 'animate-spin' : ''} />
          </button>
          {/* Fullscreen Toggle */}
          <button
            onClick={toggleFullscreen}
            className="p-3 rounded-xl bg-gray-700 text-gray-300 hover:bg-gray-600 transition"
            title="Toàn màn hình"
          >
            <Maximize2 size={20} />
          </button>
          {/* Order Count */}
          <div className="bg-gray-700 px-6 py-3 rounded-full text-gray-200 text-sm font-bold border border-gray-600">
            Đơn cần làm: {activeOrders.length}
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-x-auto overflow-y-hidden p-8">
        <div className="flex gap-6 h-full items-start">
          {activeOrders.length === 0 ? (
            <div className="m-auto text-center opacity-40">
              <ChefHat size={100} className="mx-auto mb-6 text-gray-500" />
              <h2 className="text-3xl font-bold text-gray-400">Tất cả đã hoàn thành!</h2>
              <p className="text-gray-500 mt-2">Hãy nghỉ ngơi một chút.</p>
            </div>
          ) : (
            activeOrders.map(order => (
              <div
                key={order.id}
                className={`min-w-[340px] w-[340px] rounded-[32px] flex flex-col shadow-2xl transition-all duration-300 h-[calc(100%-20px)]
                    ${order.status === OrderStatus.PENDING ? 'bg-[#2c2c2c] border-t-8 border-red-500' : ''}
                    ${order.status === OrderStatus.PREPARING ? 'bg-[#2c2c2c] border-t-8 border-blue-500' : ''}
                    ${order.status === OrderStatus.READY ? 'bg-[#2c2c2c] border-t-8 border-green-500 opacity-80' : ''}
                  `}
              >
                {/* Ticket Header */}
                <div className="p-6 border-b border-gray-700">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-xs font-mono font-bold text-gray-500 bg-gray-800 px-2 py-1 rounded">#{order.id.slice(-4)}</span>
                    <span className={`flex items-center gap-1.5 text-xs font-bold bg-gray-800 px-3 py-1 rounded-full ${getOrderAgeColor(order.timestamp)}`}>
                      <Clock size={12} />
                      {Math.floor((Date.now() - order.timestamp) / 60000)} phút
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold mb-3 text-white">
                    {order.tableId ? state.tables.find(t => t.id === order.tableId)?.name : 'MANG VỀ'}
                  </h3>
                  <div className={`inline-block px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider
                      ${order.status === OrderStatus.PENDING ? 'bg-red-500/20 text-red-400' : ''}
                      ${order.status === OrderStatus.PREPARING ? 'bg-blue-500/20 text-blue-400' : ''}
                      ${order.status === OrderStatus.READY ? 'bg-green-500/20 text-green-400' : ''}
                    `}>
                    {getStatusText(order.status)}
                  </div>
                </div>

                {/* Items List */}
                <div className="flex-1 p-6 overflow-y-auto">
                  <ul className="space-y-6">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-4 border-b border-gray-700 pb-4 last:border-0 last:pb-0">
                        <span className="text-2xl font-bold w-8 text-center text-gray-500 bg-gray-800 rounded-lg h-8 leading-8">{item.quantity}</span>
                        <div className="flex-1 pt-1">
                          <span className="text-lg font-medium leading-snug block text-gray-200">{item.name}</span>

                          {/* DETAILS: Sugar, Ice, Topping */}
                          {(item.sugar || item.ice || (item.toppings && item.toppings.length > 0)) && (
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              {item.sugar && <span className="bg-gray-700 text-gray-300 px-1.5 py-0.5 rounded text-xs font-mono">Đường {item.sugar}</span>}
                              {item.ice && <span className="bg-blue-900/40 text-blue-200 px-1.5 py-0.5 rounded text-xs font-mono">Đá {item.ice}</span>}
                              {item.toppings?.map(t => (
                                <span key={t.id} className="bg-green-900/40 text-green-200 px-1.5 py-0.5 rounded text-xs font-bold">+ {t.name}</span>
                              ))}
                            </div>
                          )}

                          {item.note && <span className="text-sm text-red-400 italic block mt-1 bg-red-900/20 p-2 rounded-lg">"{item.note}"</span>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action Button */}
                <div className="p-6 pt-0 mt-auto">
                  <button
                    onClick={() => handleStatusAdvance(order)}
                    className={`w-full py-4 rounded-full font-bold text-white shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 text-lg
                        ${order.status === OrderStatus.PENDING ? 'bg-blue-600 hover:bg-blue-500' : ''}
                        ${order.status === OrderStatus.PREPARING ? 'bg-green-600 hover:bg-green-500' : ''}
                        ${order.status === OrderStatus.READY ? 'bg-gray-700 text-gray-400 cursor-not-allowed' : ''}
                      `}
                    disabled={order.status === OrderStatus.READY}
                  >
                    {order.status === OrderStatus.PENDING && (
                      <>Nấu món <ArrowRight size={20} /></>
                    )}
                    {order.status === OrderStatus.PREPARING && (
                      <>Xong món <Check size={20} /></>
                    )}
                    {order.status === OrderStatus.READY && (
                      <>Đợi phục vụ</>
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

