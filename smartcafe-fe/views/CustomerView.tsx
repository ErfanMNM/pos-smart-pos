import React, { useState, useEffect } from 'react';
import { useAppContext } from '../App';
import { OrderStatus, OrderType } from '../types';
import { ShoppingBag, Coffee, ArrowRight } from 'lucide-react';

export const CustomerView: React.FC = () => {
   const { state } = useAppContext();
   const { config } = state;

   // Logic: Find the most recent PENDING order.
   // In a real dual-screen setup, we assume the POS is working on the "latest" order.
   const activeOrder = [...state.orders]
      .filter(o => o.status === OrderStatus.PENDING)
      .sort((a, b) => b.timestamp - a.timestamp)[0];

   const hasActiveOrder = activeOrder && activeOrder.items.length > 0;

   return (
      <div className="h-full bg-white flex flex-col md:flex-row overflow-hidden font-sans">

         {/* Left Side: Order Details OR Promotional Carousel */}
         <div className={`flex-1 flex flex-col transition-all duration-500 bg-secondary-50 relative
           ${hasActiveOrder ? 'p-8 md:p-12' : 'p-0'}
       `}>
            {hasActiveOrder ? (
               // ACTIVE ORDER VIEW
               <div className="flex flex-col h-full animate-in fade-in slide-in-from-left-8 duration-500">
                  <header className="mb-8">
                     <span className="bg-primary-100 text-primary-800 px-4 py-2 rounded-full font-bold text-sm tracking-wide uppercase mb-4 inline-block">
                        {activeOrder.tableId ? 'Đơn tại bàn' : 'Đơn mang về'}
                     </span>
                     <h1 className="text-4xl md:text-5xl font-bold text-gray-800 mb-2">Đơn hàng của bạn</h1>
                     <p className="text-gray-500 text-lg">Vui lòng kiểm tra lại các món đã chọn</p>
                  </header>

                  <div className="flex-1 overflow-y-auto pr-4 space-y-4">
                     {activeOrder.items.map((item, idx) => (
                        <div key={idx} className="bg-white p-4 rounded-2xl flex items-center justify-between shadow-sm border border-gray-100">
                           <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center font-bold text-xl text-gray-600">
                                 {item.quantity}
                              </div>
                              <div>
                                 <h3 className="font-bold text-xl text-gray-800">{item.name}</h3>
                                 <p className="text-gray-400">{item.price.toLocaleString()}đ</p>
                              </div>
                           </div>
                           <span className="font-bold text-xl text-primary-700">
                              {(item.price * item.quantity).toLocaleString()}đ
                           </span>
                        </div>
                     ))}
                  </div>

                  <div className="mt-8 pt-8 border-t border-gray-200">
                     <div className="flex justify-between items-end">
                        <span className="text-xl text-gray-500 font-medium">Tổng thanh toán</span>
                        <span className="text-6xl font-bold text-primary-800 tracking-tight">
                           {activeOrder.total.toLocaleString()}đ
                        </span>
                     </div>
                  </div>
               </div>
            ) : (
               // IDLE / PROMOTIONAL VIEW
               <div className="relative w-full h-full">
                  <img
                     src={config.customerScreen.backgroundImage}
                     alt="Background"
                     className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-center p-12 backdrop-blur-[2px]">
                     <div className="bg-white/10 backdrop-blur-md p-8 rounded-[40px] border border-white/20 shadow-2xl">
                        <Coffee size={64} className="text-white mx-auto mb-6 opacity-80" />
                        <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 drop-shadow-lg leading-tight">
                           {config.customerScreen.welcomeMessage}
                        </h1>
                        <p className="text-2xl text-white/90 font-light max-w-2xl mx-auto">
                           Thưởng thức hương vị cà phê đích thực trong không gian tuyệt vời.
                        </p>
                     </div>
                  </div>
               </div>
            )}
         </div>

         {/* Right Side: QR Code & Payment */}
         <div className={`
           bg-white md:w-[450px] flex flex-col items-center justify-center p-8 md:p-12 border-l border-gray-100 shadow-2xl z-10 transition-transform duration-500
           ${hasActiveOrder ? 'translate-x-0' : 'translate-x-full absolute right-0 top-0 bottom-0 md:relative md:translate-x-0'}
       `}>
            {hasActiveOrder ? (
               <div className="w-full text-center">
                  <div className="mb-8">
                     <div className="w-20 h-20 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-4 text-primary-600 animate-bounce">
                        <ArrowRight size={32} className="rotate-90 md:rotate-0" />
                     </div>
                     <h2 className="text-3xl font-bold text-gray-800">Quét để thanh toán</h2>
                     <p className="text-gray-500 mt-2">Sử dụng ứng dụng ngân hàng hoặc ví điện tử</p>
                  </div>

                  <div className="bg-white p-6 rounded-[32px] shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-gray-100 inline-block">
                     <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`PAY|${activeOrder.total}|${activeOrder.id}`)}`}
                        alt="Payment QR"
                        className="rounded-2xl w-64 h-64 object-contain"
                     />
                  </div>

                  <div className="mt-10 flex flex-col gap-3">
                     <div className="flex items-center justify-center gap-2 text-sm text-gray-400 font-medium">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                        Đang chờ thanh toán...
                     </div>
                     <p className="text-xs text-gray-300">Order ID: {activeOrder.id}</p>
                  </div>
               </div>
            ) : (
               // Idle Right Side (Optional: Show Menu Preview or just blank)
               <div className="text-center opacity-30">
                  <ShoppingBag size={80} className="mx-auto mb-4" />
                  <p className="text-xl font-medium">Sẵn sàng nhận đơn</p>
               </div>
            )}
         </div>
      </div>
   );
};
