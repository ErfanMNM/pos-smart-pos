import React, { useState } from 'react';
import { useAppContext, useToast } from '../App';
import { 
  Coffee, ArrowLeft, Palette, Type, MousePointer, 
  Layers, CheckCircle, AlertCircle, Info, Tag, 
  Trash2, Plus, Edit3, ShoppingBag, Grid, 
  Search, Bell, User, Star, ChevronRight, Loader2,
  Calendar, Clock, DollarSign, Shield, LayoutGrid, Gift
} from 'lucide-react';

interface Props {
  onReturn: () => void;
}

export const UIKitView: React.FC<Props> = ({ onReturn }) => {
  const { state } = useAppContext();
  const { showToast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const colors = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

  return (
    <div className="h-full flex flex-col bg-white overflow-hidden font-sans">
      {/* Header */}
      <header className="p-6 border-b border-gray-100 flex justify-between items-center bg-white shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={onReturn} className="p-2 hover:bg-gray-100 rounded-full transition">
            <ArrowLeft size={24} className="text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">SmartCafe UI Kit</h1>
            <p className="text-sm text-gray-500">Hệ thống thành phần giao diện quy chuẩn v2.1</p>
          </div>
        </div>
        <div className="bg-primary-50 text-primary-700 px-4 py-2 rounded-full font-bold text-sm">
          Theme: {state.config.theme.toUpperCase()}
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-8 lg:p-12 space-y-16">
        
        {/* Section 1: Colors */}
        <section>
          <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <Palette className="text-primary-600" /> 1. Hệ thống màu sắc (Primary Palette)
          </h2>
          <p className="text-gray-500 mb-6 -mt-4 text-sm italic">Màu sắc này thay đổi động dựa trên config chủ đề của quán.</p>
          <div className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-10 gap-4">
            {colors.map(c => (
              <div key={c} className="flex flex-col gap-2">
                <div 
                  className={`h-20 rounded-2xl shadow-sm border border-black/5`} 
                  style={{ backgroundColor: `var(--color-primary-${c})` }}
                />
                <div className="px-1">
                  <p className="text-xs font-bold text-gray-800">Primary {c}</p>
                  <p className="text-[10px] text-gray-400 uppercase">bg-primary-{c}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2: Typography */}
        <section>
          <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <Type className="text-primary-600" /> 2. Typography
          </h2>
          <div className="space-y-6 bg-gray-50 p-8 rounded-[32px] border border-gray-100">
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Display Large</p>
              <h1 className="text-5xl font-bold text-gray-900 tracking-tight">SmartCafe POS</h1>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Heading 1</p>
              <h2 className="text-3xl font-bold text-gray-800">Quản lý thực đơn và bán hàng</h2>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Body Text</p>
              <p className="text-base text-gray-600 leading-relaxed max-w-2xl">
                Đây là nội dung văn bản mặc định của hệ thống. Chúng tôi ưu tiên sử dụng font-sans 
                với độ dãn dòng cao (leading-relaxed) để tăng cường khả năng đọc trên các thiết bị cảm ứng.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Buttons */}
        <section>
          <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <MousePointer className="text-primary-600" /> 3. Buttons & Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <p className="text-sm font-bold text-gray-500 uppercase">Styles</p>
              <div className="flex flex-wrap gap-4">
                <button className="bg-primary-600 text-white px-6 py-3 rounded-theme font-bold hover:bg-primary-700 transition shadow-lg shadow-primary-200">
                  Primary Action
                </button>
                <button className="bg-white border-2 border-primary-600 text-primary-600 px-6 py-3 rounded-theme font-bold hover:bg-primary-50 transition">
                  Secondary
                </button>
                <button className="bg-gray-100 text-gray-600 px-6 py-3 rounded-theme font-bold hover:bg-gray-200 transition">
                  Ghost / Neutral
                </button>
              </div>
            </div>
            <div className="space-y-4">
              <p className="text-sm font-bold text-gray-500 uppercase">States & Icons</p>
              <div className="flex flex-wrap gap-4">
                <button className="bg-primary-600 text-white p-3 rounded-theme shadow-md"><Plus size={24}/></button>
                <button disabled className="bg-primary-200 text-white px-6 py-3 rounded-theme font-bold cursor-not-allowed">Disabled</button>
                <button className="bg-primary-600 text-white px-6 py-3 rounded-theme font-bold flex items-center gap-2">
                  <Loader2 size={20} className="animate-spin" /> Loading...
                </button>
                <button className="bg-red-50 text-red-600 p-3 rounded-full hover:bg-red-100 transition"><Trash2 size={20}/></button>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Data Display */}
        <section>
          <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <Layers className="text-primary-600" /> 4. Badges & Labels
          </h2>
          <div className="flex flex-wrap gap-6 items-center">
            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold text-gray-400 uppercase">Order Status</p>
              <div className="flex gap-2">
                <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-xs font-bold border border-yellow-200 uppercase">Pending</span>
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-bold border border-blue-200 uppercase">Cooking</span>
                <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-bold border border-green-200 uppercase">Ready</span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold text-gray-400 uppercase">Promotions</p>
              <div className="flex gap-2">
                <span className="bg-red-500 text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm">
                  <Tag size={12}/> SALE 50%
                </span>
                <span className="bg-purple-600 text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm">
                  <Gift size={12}/> MUA 1 TẶNG 1
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
               <p className="text-xs font-bold text-gray-400 uppercase">Counter</p>
               <span className="w-8 h-8 bg-primary-800 text-white rounded-full flex items-center justify-center font-bold text-sm shadow-md">12</span>
            </div>
          </div>
        </section>

        {/* Section 5: Cards */}
        <section>
          <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <LayoutGrid className="text-primary-600" /> 5. Card Patterns
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Menu Item Card */}
            <div className="bg-white rounded-[24px] p-3 shadow-sm border border-gray-100 flex flex-col gap-3 group">
              <div className="h-40 rounded-[20px] bg-gray-200 overflow-hidden relative">
                <div className="absolute inset-0 flex items-center justify-center text-gray-400 italic">Image Placeholder</div>
                <div className="absolute top-2 left-2 bg-yellow-400 text-yellow-900 text-[10px] font-bold px-2 py-1 rounded-full">BÁN LẺ</div>
              </div>
              <div className="px-2 pb-2">
                <h3 className="font-bold text-gray-800 text-lg">Cà phê Arabica</h3>
                <p className="text-sm text-gray-500 line-clamp-2 mt-1">Hương thơm tinh tế, vị chua nhẹ từ hạt cà phê Cầu Đất nguyên bản.</p>
                <div className="mt-4 flex justify-between items-center">
                  <span className="font-bold text-primary-700 text-xl">45,000đ</span>
                  <button className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center hover:bg-primary-600 hover:text-white transition"><Plus size={20}/></button>
                </div>
              </div>
            </div>

            {/* Stat Card */}
            <div className="bg-white p-6 rounded-[32px] border border-gray-100 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start mb-6">
                <div className="p-3 bg-green-50 text-green-600 rounded-2xl"><DollarSign size={24}/></div>
                <span className="text-green-600 text-xs font-bold bg-green-100 px-2 py-1 rounded-full">+12.5%</span>
              </div>
              <div>
                <p className="text-gray-500 text-sm font-medium uppercase tracking-wider">Doanh thu hôm nay</p>
                <p className="text-3xl font-bold text-gray-800 mt-1">2,450,000đ</p>
              </div>
            </div>

            {/* Selection Card */}
            <div className="bg-primary-50 p-6 rounded-[32px] border-2 border-primary-500 shadow-lg flex flex-col items-center justify-center gap-4 text-primary-900">
               <CheckCircle size={48} className="text-primary-600" />
               <div className="text-center">
                 <p className="font-bold text-xl">Đã chọn bàn</p>
                 <p className="text-sm opacity-70">Bàn 04 - Khu vực Tầng 1</p>
               </div>
            </div>
          </div>
        </section>

        {/* Section 6: Alerts & Feedback */}
        <section>
          <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <Bell className="text-primary-600" /> 6. Feedback & Components
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
               <button 
                 onClick={() => showToast("Đã cập nhật dữ liệu thành công!", "success")}
                 className="w-full bg-green-600 text-white p-4 rounded-2xl font-bold flex items-center justify-center gap-2"
               >
                 Trigger Success Toast
               </button>
               <button 
                 onClick={() => showToast("Lỗi kết nối máy chủ!", "error")}
                 className="w-full bg-red-600 text-white p-4 rounded-2xl font-bold flex items-center justify-center gap-2"
               >
                 Trigger Error Toast
               </button>
               <button 
                 onClick={() => setIsModalOpen(true)}
                 className="w-full bg-gray-800 text-white p-4 rounded-2xl font-bold flex items-center justify-center gap-2"
               >
                 Open Standard Modal
               </button>
            </div>
            <div className="space-y-4">
               <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl flex items-start gap-3">
                  <Info className="text-blue-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-blue-800 leading-relaxed font-medium">Hệ thống đang được bảo trì định kỳ vào lúc 2 giờ sáng. Vui lòng hoàn tất chốt ca trước thời điểm này.</p>
               </div>
               <div className="bg-orange-50 border border-orange-200 p-4 rounded-2xl flex items-start gap-3">
                  <AlertCircle className="text-orange-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-orange-800 leading-relaxed font-medium">Cảnh báo tồn kho: Hạt Arabica Cầu Đất hiện còn dưới mức tối thiểu (2kg).</p>
               </div>
            </div>
          </div>
        </section>

      </div>

      {/* Demo Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
           <div className="bg-white w-full max-w-sm rounded-[40px] p-8 shadow-2xl animate-in zoom-in-95 flex flex-col items-center text-center">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-6 text-gray-400">
                <Layers size={40} />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">Thông báo Modal</h3>
              <p className="text-gray-500 mb-8 leading-relaxed">Đây là giao diện chuẩn cho các cửa sổ xác nhận hoặc thông báo quan trọng trong ứng dụng.</p>
              <div className="flex flex-col gap-2 w-full">
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="w-full bg-primary-600 text-white py-4 rounded-2xl font-bold shadow-lg"
                >
                  Đã hiểu
                </button>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="w-full bg-gray-50 text-gray-500 py-3 rounded-2xl font-bold"
                >
                  Đóng
                </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};
