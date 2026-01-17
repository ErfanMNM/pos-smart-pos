import React, { useState } from 'react';
import { useAppContext, useToast } from '../App';
import { Cast, Monitor, Type, Image as ImageIcon, Save, ExternalLink, Info } from 'lucide-react';

interface Props {
  onSwitchToCustomer: () => void;
}

export const ScreenManagerView: React.FC<Props> = ({ onSwitchToCustomer }) => {
  const { state, dispatch } = useAppContext();
  const { showToast } = useToast();

  const [welcomeMessage, setWelcomeMessage] = useState(state.config.customerScreen.welcomeMessage);
  const [backgroundImage, setBackgroundImage] = useState(state.config.customerScreen.backgroundImage);
  const [showPromotion, setShowPromotion] = useState(state.config.customerScreen.showPromotion);

  const handleSave = () => {
    dispatch({
      type: 'UPDATE_CUSTOMER_SCREEN',
      payload: { welcomeMessage, backgroundImage, showPromotion }
    });
    showToast('Đã lưu cấu hình màn hình!', 'success');
  };

  return (
    <div className="h-full bg-[#fdfcfb] p-8 flex flex-col items-center">
      <div className="w-full max-w-4xl">
        <header className="mb-10 text-center">
           <div className="w-20 h-20 bg-primary-100 rounded-3xl flex items-center justify-center mx-auto mb-4 text-primary-700">
              <Cast size={40} />
           </div>
           <h1 className="text-3xl font-bold text-gray-800">Quản lý Màn hình</h1>
           <p className="text-gray-500 mt-2">Cấu hình màn hình phụ cho khách hàng (Customer Display System)</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           {/* Preview Card */}
           <div className="bg-gray-900 rounded-[32px] overflow-hidden shadow-2xl border-4 border-gray-800 aspect-video relative flex flex-col group">
              <img src={backgroundImage} alt="Preview" className="absolute inset-0 w-full h-full object-cover opacity-60" />
              <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center p-8">
                 <h2 className="text-3xl font-bold text-white mb-2">{welcomeMessage}</h2>
                 <p className="text-gray-300">Vui lòng chờ nhân viên gọi món...</p>
              </div>
              <div className="relative z-10 bg-black/60 p-4 text-white text-xs flex justify-between items-center backdrop-blur-md">
                 <span>Mô phỏng hiển thị</span>
                 <div className="flex gap-1">
                    <div className="w-2 h-2 rounded-full bg-red-500"></div>
                    <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                 </div>
              </div>
           </div>

           {/* Config Panel */}
           <div className="bg-white p-8 rounded-[32px] shadow-lg border border-gray-100 flex flex-col gap-6">
              <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                 <Monitor size={20} className="text-primary-600" />
                 Cấu hình hiển thị
              </h3>

              <div>
                <label className="block text-sm font-bold text-gray-600 mb-2 flex items-center gap-2">
                   <Type size={16} /> Lời chào mừng
                </label>
                <input 
                  type="text" 
                  value={welcomeMessage}
                  onChange={(e) => setWelcomeMessage(e.target.value)}
                  className="w-full p-3 bg-secondary-50 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-600 mb-2 flex items-center gap-2">
                   <ImageIcon size={16} /> URL Hình nền
                </label>
                <input 
                  type="text" 
                  value={backgroundImage}
                  onChange={(e) => setBackgroundImage(e.target.value)}
                  className="w-full p-3 bg-secondary-50 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-400 outline-none text-sm font-mono"
                />
              </div>

              <div className="flex items-center gap-3 p-3 bg-secondary-50 rounded-xl">
                 <input 
                    type="checkbox" 
                    checked={showPromotion}
                    onChange={(e) => setShowPromotion(e.target.checked)}
                    className="w-5 h-5 text-primary-600 rounded focus:ring-primary-500"
                 />
                 <span className="text-gray-700 font-medium">Tự động hiển thị khuyến mãi khi rảnh</span>
              </div>
              
              <div className="mt-auto flex gap-3 pt-4">
                 <button 
                    onClick={handleSave}
                    className="flex-1 bg-primary-100 text-primary-800 py-3 rounded-xl font-bold hover:bg-primary-200 transition flex items-center justify-center gap-2"
                 >
                    <Save size={18} /> Lưu cấu hình
                 </button>
                 <button 
                    onClick={onSwitchToCustomer}
                    className="flex-1 bg-gray-800 text-white py-3 rounded-xl font-bold hover:bg-gray-900 transition flex items-center justify-center gap-2 shadow-lg"
                 >
                    <ExternalLink size={18} /> Mở màn hình này
                 </button>
              </div>
           </div>
        </div>

        <div className="mt-12 p-6 bg-blue-50 rounded-2xl text-blue-800 text-sm flex items-start gap-3">
           <Info className="shrink-0 mt-0.5" />
           <div>
              <p className="font-bold mb-1">Mẹo sử dụng 2 màn hình:</p>
              <p>Mở ứng dụng này trên một tab trình duyệt khác (hoặc cửa sổ ẩn danh), sau đó nhấn nút <strong>"Mở màn hình này"</strong>. Kéo cửa sổ đó sang màn hình phụ hướng về phía khách. Hai màn hình sẽ tự động đồng bộ dữ liệu với nhau.</p>
           </div>
        </div>
      </div>
    </div>
  );
};
