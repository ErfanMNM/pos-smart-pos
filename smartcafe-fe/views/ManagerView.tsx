
import React, { useState } from 'react';
import { LayoutDashboard, Coffee, Tag, Users, Grid, ClipboardList, Archive, UserCog, Calendar, CalendarClock, DollarSign, Shield, ArrowLeft, TrendingUp } from 'lucide-react';
import { PromotionTab } from './manager/PromotionTab';
import { StaffTab } from './manager/StaffTab';
import { ScheduleTab } from './manager/ScheduleTab';
import { MenuTab } from './manager/MenuTab';
import { BusinessTab } from './manager/BusinessTab';
import { FinanceTab } from './manager/FinanceTab';
import { InventoryTab } from './manager/InventoryTab';

type Tab = 'DASHBOARD' | 'MENU' | 'PROMOTIONS' | 'CUSTOMERS' | 'TABLES' | 'SHIFTS' | 'INGREDIENTS' | 'STAFF' | 'ROLES' | 'SCHEDULE' | 'TIMEKEEPING' | 'PAYROLL' | 'FINANCE' | 'INVENTORY';

interface ManagerViewProps {
  onReturn?: () => void;
}

export const ManagerView: React.FC<ManagerViewProps> = ({ onReturn }) => {
  const [activeTab, setActiveTab] = useState<Tab>('DASHBOARD');

  const renderContent = () => {
    switch (activeTab) {
      case 'PROMOTIONS': return <PromotionTab />;

      case 'STAFF': return <StaffTab subTab="STAFF" />;
      case 'ROLES': return <StaffTab subTab="ROLES" />;

      case 'SCHEDULE': return <ScheduleTab subTab="SCHEDULE" />;
      case 'TIMEKEEPING': return <ScheduleTab subTab="TIMEKEEPING" />;
      case 'PAYROLL': return <ScheduleTab subTab="PAYROLL" />;

      case 'MENU': return <MenuTab subTab="MENU" />;
      case 'INGREDIENTS': return <InventoryTab />; // Replaced with full InventoryTab
      case 'INVENTORY': return <InventoryTab />;

      case 'FINANCE': return <FinanceTab />; // New Finance Tab

      case 'DASHBOARD': return <BusinessTab subTab="DASHBOARD" />;
      case 'CUSTOMERS': return <BusinessTab subTab="CUSTOMERS" />;
      case 'TABLES': return <BusinessTab subTab="TABLES" />;
      case 'SHIFTS': return <BusinessTab subTab="SHIFTS" />;

      default: return <div>Chọn một mục...</div>;
    }
  };

  return (
    <div className="flex h-full bg-[#fdfcfb]">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-100 p-6 flex flex-col gap-2 overflow-y-auto">
        <div className="mb-8 px-2">
          <h2 className="text-2xl font-bold text-gray-800">Quản Trị</h2>
          <p className="text-sm text-gray-500">Admin Dashboard</p>
        </div>

        <TabButton active={activeTab === 'DASHBOARD'} onClick={() => setActiveTab('DASHBOARD')} icon={<LayoutDashboard size={20} />} label="Tổng quan" />
        <TabButton active={activeTab === 'FINANCE'} onClick={() => setActiveTab('FINANCE')} icon={<TrendingUp size={20} />} label="Tài chính" />

        <div className="text-xs font-bold text-gray-400 uppercase mt-4 mb-2 px-2">Nhân sự</div>
        <TabButton active={activeTab === 'STAFF'} onClick={() => setActiveTab('STAFF')} icon={<UserCog size={20} />} label="Nhân viên" />
        <TabButton active={activeTab === 'ROLES'} onClick={() => setActiveTab('ROLES')} icon={<Shield size={20} />} label="Phân quyền" />
        <TabButton active={activeTab === 'SCHEDULE'} onClick={() => setActiveTab('SCHEDULE')} icon={<Calendar size={20} />} label="Lịch làm việc" />
        <TabButton active={activeTab === 'TIMEKEEPING'} onClick={() => setActiveTab('TIMEKEEPING')} icon={<CalendarClock size={20} />} label="Chấm công GPS" />
        <TabButton active={activeTab === 'PAYROLL'} onClick={() => setActiveTab('PAYROLL')} icon={<DollarSign size={20} />} label="Bảng lương" />

        <div className="text-xs font-bold text-gray-400 uppercase mt-4 mb-2 px-2">Vận hành</div>
        <TabButton active={activeTab === 'SHIFTS'} onClick={() => setActiveTab('SHIFTS')} icon={<ClipboardList size={20} />} label="Báo cáo Ca" />
        <TabButton active={activeTab === 'MENU'} onClick={() => setActiveTab('MENU')} icon={<Coffee size={20} />} label="Quản lý Menu" />
        <TabButton active={activeTab === 'INVENTORY'} onClick={() => setActiveTab('INVENTORY')} icon={<Archive size={20} />} label="Kho & Nguyên liệu" />
        <TabButton active={activeTab === 'PROMOTIONS'} onClick={() => setActiveTab('PROMOTIONS')} icon={<Tag size={20} />} label="Khuyến mãi" />
        <TabButton active={activeTab === 'TABLES'} onClick={() => setActiveTab('TABLES')} icon={<Grid size={20} />} label="Bàn & Khu vực" />
        <TabButton active={activeTab === 'CUSTOMERS'} onClick={() => setActiveTab('CUSTOMERS')} icon={<Users size={20} />} label="Khách hàng" />

        {onReturn && (
          <div className="mt-auto pt-4 border-t border-gray-100">
            <button
              onClick={onReturn}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 hover:bg-red-50 transition-all duration-200 font-bold text-left"
            >
              <ArrowLeft size={20} />
              <span>Menu Chính</span>
            </button>
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-hidden">
        {renderContent()}
      </div>
    </div>
  );
};

const TabButton = ({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium text-left
      ${active ? 'bg-primary-50 text-primary-800 border border-primary-100' : 'text-gray-600 hover:bg-gray-50 border border-transparent'}
    `}
  >
    {icon}
    <span>{label}</span>
  </button>
);
