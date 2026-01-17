
import React, { useState, useEffect, useMemo } from 'react';
import { useAppContext, useToast } from '../App';
import { Staff, TimeLog, WorkShift, TimeOffRequest } from '../types';
import { api } from '../services/api';
import { UserCircle, MapPin, Clock, Calendar, LogOut, CheckCircle, XCircle, ArrowRight, History, CalendarDays, ArrowLeft, DollarSign, FileText, AlertTriangle, RefreshCw, Send, ChevronLeft, ChevronRight, Loader2, CalendarClock, CreditCard } from 'lucide-react';

interface StaffViewProps {
    onReturn?: () => void;
}

export const StaffView: React.FC<StaffViewProps> = ({ onReturn }) => {
    const { state, dispatch } = useAppContext();
    const { showToast } = useToast();

    const [currentUser, setCurrentUser] = useState<Staff | null>(null);
    const [pinInput, setPinInput] = useState('');
    const [view, setView] = useState<'DASHBOARD' | 'SCHEDULE' | 'PAYROLL' | 'REQUESTS'>('DASHBOARD');
    const [currentTime, setCurrentTime] = useState(new Date());
    const [isResolvingLocation, setIsResolvingLocation] = useState(false);
    const [currentAddress, setCurrentAddress] = useState<string | null>(null);

    const [reqReason, setReqReason] = useState('');
    const [reqDate, setReqDate] = useState('');
    const [requestType, setRequestType] = useState<'LEAVE' | 'SICK' | 'UNPAID'>('LEAVE');

    // Cập nhật đồng hồ mỗi giây
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Logic Đăng nhập
    const handleLogin = () => {
        const staff = state.staff.find(s => s.pinCode === pinInput);
        if (staff) {
            if (!staff.isActive) {
                showToast("Tài khoản này đã bị khóa", "error");
                return;
            }
            setCurrentUser(staff);
            setPinInput('');
            showToast(`Xin chào ${staff.name}`, "success");
        } else {
            showToast("Mã PIN không đúng", "error");
            setPinInput('');
        }
    };

    // Logic Chấm công
    const activeLog = currentUser
        ? state.timeLogs.find(l => l.staffId === currentUser.id && l.checkOut === undefined && new Date(l.date).toDateString() === new Date().toDateString())
        : undefined;

    const getAddressFromCoords = async (lat: number, lng: number): Promise<string> => {
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
                headers: { 'Accept-Language': 'vi' }
            });
            const data = await response.json();
            const addr = data.address;
            const street = addr.road || addr.pedestrian || addr.suburb || '';
            const district = addr.district || addr.county || addr.city_district || '';
            const city = addr.city || addr.state || '';
            return [street, district, city].filter(Boolean).join(', ') || data.display_name;
        } catch (error) {
            return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        }
    };

    const handleTimeAction = async () => {
        if (!currentUser) return;

        if (activeLog) {
            try {
                await api.updateTimeLog(activeLog.id, { checkOut: Date.now() });
                dispatch({
                    type: 'UPDATE_TIME_LOG',
                    payload: { ...activeLog, checkOut: Date.now() }
                });
                showToast("Đã Check-out thành công!", "success");
            } catch (error: any) {
                showToast(error.message || 'Lỗi khi check-out', 'error');
            }
        } else {
            showToast("Đang xác thực vị trí...", "info");
            setIsResolvingLocation(true);

            const doCheckIn = async (verified: boolean, lat?: number, lng?: number) => {
                let address = undefined;
                if (verified && lat && lng) {
                    address = await getAddressFromCoords(lat, lng);
                    setCurrentAddress(address);
                }

                const log: TimeLog = {
                    id: `log_${Date.now()}`,
                    staffId: currentUser.id,
                    checkIn: Date.now(),
                    date: new Date().setHours(0, 0, 0, 0),
                    locationVerified: verified,
                    latitude: lat,
                    longitude: lng,
                    address: address
                };

                try {
                    const result = await api.createTimeLog(log);
                    dispatch({ type: 'ADD_TIME_LOG', payload: result });
                    showToast(verified ? "Check-in thành công!" : "Check-in (Không có GPS)", "success");
                } catch (error: any) {
                    showToast(error.message || 'Lỗi khi check-in', 'error');
                }
                setIsResolvingLocation(false);
            };

            if ("geolocation" in navigator) {
                navigator.geolocation.getCurrentPosition(
                    (position) => doCheckIn(true, position.coords.latitude, position.coords.longitude),
                    () => {
                        showToast("Không thể lấy vị trí, vui lòng bật GPS", "error");
                        doCheckIn(false);
                    },
                    { enableHighAccuracy: true, timeout: 5000 }
                );
            } else {
                doCheckIn(false);
            }
        }
    };

    const handleSubmitRequest = () => {
        if (!currentUser || !reqReason || !reqDate) {
            showToast("Vui lòng điền đủ thông tin", "error");
            return;
        }

        const startDate = new Date(reqDate).getTime();
        dispatch({
            type: 'ADD_TIMEOFF_REQUEST',
            payload: {
                id: `req_${Date.now()}`,
                staffId: currentUser.id,
                startDate: startDate,
                endDate: startDate,
                type: requestType,
                reason: reqReason,
                status: 'PENDING',
                requestDate: Date.now()
            }
        });

        setReqReason('');
        setReqDate('');
        showToast("Gửi yêu cầu thành công", "success");
    };

    // --- DỮ LIỆU TÍNH TOÁN ---
    const myShifts = useMemo(() => {
        if (!currentUser) return [];
        return state.workShifts
            .filter(s => s.staffId === currentUser.id)
            .sort((a, b) => a.date - b.date);
    }, [state.workShifts, currentUser]);

    const myRequests = useMemo(() => {
        if (!currentUser) return [];
        return state.timeOffRequests
            .filter(r => r.staffId === currentUser.id)
            .sort((a, b) => b.requestDate - a.requestDate);
    }, [state.timeOffRequests, currentUser]);

    const myLogs = useMemo(() => {
        if (!currentUser) return [];
        const now = new Date();
        return state.timeLogs.filter(l =>
            l.staffId === currentUser.id &&
            new Date(l.date).getMonth() === now.getMonth()
        ).sort((a, b) => b.date - a.date);
    }, [state.timeLogs, currentUser]);

    const myPayroll = useMemo(() => {
        if (!currentUser) return { hours: 0, total: 0 };
        let totalHours = 0;
        let totalSalary = 0;
        myLogs.forEach(log => {
            if (log.checkOut) {
                const hours = (log.checkOut - log.checkIn) / (1000 * 3600);
                totalHours += hours;
                const std = state.config.payroll?.standardWorkHours || 8;
                if (hours > std) {
                    const ot = hours - std;
                    totalSalary += (std * currentUser.hourlyRate) + (ot * currentUser.hourlyRate * (state.config.payroll?.overtimeMultiplier || 1.5));
                } else {
                    totalSalary += hours * currentUser.hourlyRate;
                }
            }
        });
        return { hours: totalHours, total: totalSalary };
    }, [myLogs, currentUser, state.config.payroll]);

    if (!currentUser) {
        return (
            <div className="h-full bg-gray-50 flex flex-col items-center justify-center p-4 relative">
                {onReturn && (
                    <button onClick={onReturn} className="absolute top-4 left-4 bg-white p-3 rounded-full shadow-md text-gray-600 hover:text-gray-900">
                        <ArrowLeft size={20} />
                    </button>
                )}
                <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-sm text-center">
                    <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6 text-primary-600">
                        <UserCircle size={48} />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">Cổng Nhân Viên</h2>
                    <p className="text-gray-500 mb-8 text-sm">Nhập mã PIN để tiếp tục</p>

                    <div className="flex justify-center gap-2 mb-8">
                        {[0, 1, 2, 3].map(i => (
                            <div key={i} className={`w-4 h-4 rounded-full border border-gray-300 ${pinInput.length > i ? 'bg-primary-600 border-primary-600' : 'bg-gray-100'}`}></div>
                        ))}
                    </div>

                    <div className="grid grid-cols-3 gap-4 mb-6">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                            <button key={num} onClick={() => pinInput.length < 4 && setPinInput(prev => prev + num)} className="h-16 rounded-2xl bg-gray-50 text-2xl font-bold text-gray-700 hover:bg-gray-100 active:scale-95 transition">{num}</button>
                        ))}
                        <button onClick={() => setPinInput('')} className="h-16 rounded-2xl text-red-500 font-bold hover:bg-red-50">C</button>
                        <button onClick={() => pinInput.length < 4 && setPinInput(prev => prev + '0')} className="h-16 rounded-2xl bg-gray-50 text-2xl font-bold text-gray-700 hover:bg-gray-100">0</button>
                        <button onClick={handleLogin} className="h-16 rounded-2xl bg-primary-600 text-white flex items-center justify-center hover:bg-primary-700 active:scale-95"><ArrowRight /></button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="h-full bg-gray-50 flex flex-col md:flex-row overflow-hidden relative">
            {/* Navigation Sidebar */}
            <div className="md:w-64 bg-white border-r border-gray-200 flex flex-col justify-between order-2 md:order-1 shrink-0 z-20">
                <div className="p-6 hidden md:block">
                    <h1 className="text-2xl font-bold text-gray-800 tracking-tight">SmartStaff</h1>
                    <p className="text-xs text-gray-400 font-bold uppercase mt-1">Cổng nhân sự</p>
                </div>
                <div className="flex md:flex-col gap-1 p-2 md:p-4 overflow-x-auto md:overflow-visible bg-white border-t md:border-t-0 border-gray-200 shadow-up md:shadow-none">
                    <button onClick={() => setView('DASHBOARD')} className={`flex-1 md:w-full flex flex-col md:flex-row items-center md:justify-start gap-1 md:gap-3 p-3 rounded-xl font-bold transition-all ${view === 'DASHBOARD' ? 'bg-primary-50 text-primary-700' : 'text-gray-500 hover:bg-gray-50'}`}>
                        <CalendarClock size={20} /> <span className="text-[10px] md:text-sm">Chấm công</span>
                    </button>
                    <button onClick={() => setView('SCHEDULE')} className={`flex-1 md:w-full flex flex-col md:flex-row items-center md:justify-start gap-1 md:gap-3 p-3 rounded-xl font-bold transition-all ${view === 'SCHEDULE' ? 'bg-primary-50 text-primary-700' : 'text-gray-500 hover:bg-gray-50'}`}>
                        <Calendar size={20} /> <span className="text-[10px] md:text-sm">Lịch làm</span>
                    </button>
                    <button onClick={() => setView('PAYROLL')} className={`flex-1 md:w-full flex flex-col md:flex-row items-center md:justify-start gap-1 md:gap-3 p-3 rounded-xl font-bold transition-all ${view === 'PAYROLL' ? 'bg-primary-50 text-primary-700' : 'text-gray-500 hover:bg-gray-50'}`}>
                        <CreditCard size={20} /> <span className="text-[10px] md:text-sm">Bảng lương</span>
                    </button>
                    <button onClick={() => setView('REQUESTS')} className={`flex-1 md:w-full flex flex-col md:flex-row items-center md:justify-start gap-1 md:gap-3 p-3 rounded-xl font-bold transition-all ${view === 'REQUESTS' ? 'bg-primary-50 text-primary-700' : 'text-gray-500 hover:bg-gray-50'}`}>
                        <FileText size={20} /> <span className="text-[10px] md:text-sm">Đơn từ</span>
                    </button>
                </div>
                <div className="p-4 hidden md:block border-t border-gray-100">
                    <div className="p-3 bg-gray-50 rounded-2xl mb-4">
                        <p className="text-[10px] font-bold text-gray-400 uppercase">Nhân viên</p>
                        <p className="font-bold text-gray-800 truncate">{currentUser.name}</p>
                    </div>
                    <button onClick={() => setCurrentUser(null)} className="w-full flex items-center gap-3 p-3 rounded-xl text-red-600 hover:bg-red-50 transition font-bold mb-2">
                        <LogOut size={20} /> Thoát
                    </button>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 order-1 md:order-2 overflow-y-auto relative bg-[#fdfcfb]">
                <div className="p-4 md:p-8 max-w-4xl mx-auto">

                    {/* 1. DASHBOARD: CLOCK IN / OUT */}
                    {view === 'DASHBOARD' && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6">
                            <div className={`rounded-[40px] p-10 text-center text-white shadow-2xl transition-all duration-500 flex flex-col items-center justify-center relative overflow-hidden
                            ${activeLog ? 'bg-gradient-to-br from-green-500 to-emerald-600 shadow-green-200' : 'bg-gradient-to-br from-gray-700 to-gray-900 shadow-gray-300'}
                        `}>
                                <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent pointer-events-none"></div>

                                <div className="text-7xl md:text-9xl font-bold font-mono tracking-tighter mb-2 relative z-10">
                                    {currentTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                </div>
                                <div className="text-xl opacity-80 mb-10 font-medium relative z-10">
                                    {currentTime.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })}
                                </div>

                                <button
                                    onClick={handleTimeAction}
                                    disabled={isResolvingLocation}
                                    className={`w-56 h-56 rounded-full border-[12px] border-white/20 flex flex-col items-center justify-center shadow-2xl transition-all active:scale-90 hover:scale-105 relative z-10
                                    ${activeLog ? 'bg-white text-green-600' : 'bg-primary-500 border-primary-400 text-white'}
                                    ${isResolvingLocation ? 'animate-pulse opacity-80 cursor-wait' : ''}
                                `}
                                >
                                    {isResolvingLocation ? <Loader2 size={64} className="animate-spin mb-2" /> : (activeLog ? <LogOut size={64} className="mb-2" /> : <MapPin size={64} className="mb-2" />)}
                                    <span className="font-bold text-xl uppercase tracking-widest">{isResolvingLocation ? 'Xác thực...' : (activeLog ? 'Check Out' : 'Check In')}</span>
                                </button>

                                <div className="mt-8 flex flex-col items-center gap-2 relative z-10">
                                    {activeLog ? (
                                        <div className="bg-black/20 px-6 py-2 rounded-full backdrop-blur-md text-sm font-bold">
                                            Bắt đầu làm lúc: {new Date(activeLog.checkIn).toLocaleTimeString('vi-VN')}
                                        </div>
                                    ) : (
                                        <p className="text-white/60 text-sm font-bold uppercase tracking-wider">Hãy xác thực vị trí để bắt đầu ca làm</p>
                                    )}

                                    {(activeLog?.address || currentAddress) && (
                                        <div className="mt-4 flex items-start gap-3 text-xs font-bold text-white/90 bg-white/10 p-4 rounded-[24px] border border-white/10 max-w-sm animate-in slide-in-from-bottom-2">
                                            <MapPin size={16} className="shrink-0 mt-0.5 text-yellow-400" />
                                            <span className="text-left leading-relaxed italic">
                                                {activeLog?.address || currentAddress}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Recent History Mini */}
                            <div className="bg-white p-6 rounded-[32px] shadow-sm border border-gray-100">
                                <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2 text-lg"><History size={20} className="text-primary-500" /> Hoạt động gần đây</h3>
                                <div className="space-y-3">
                                    {myLogs.slice(0, 3).map(log => (
                                        <div key={log.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                            <div>
                                                <p className="font-bold text-gray-800 text-sm">{new Date(log.date).toLocaleDateString('vi-VN')}</p>
                                                <p className="text-xs text-gray-500">{log.address || 'Vị trí đã xác thực'}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-green-600 font-bold text-sm">{new Date(log.checkIn).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</p>
                                                <p className="text-red-400 font-bold text-xs">{log.checkOut ? new Date(log.checkOut).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '--:--'}</p>
                                            </div>
                                        </div>
                                    ))}
                                    {myLogs.length === 0 && <p className="text-center text-gray-400 py-4 italic">Chưa có dữ liệu chấm công tháng này.</p>}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* 2. SCHEDULE: LIST OF UPCOMING SHIFTS */}
                    {view === 'SCHEDULE' && (
                        <div className="animate-in fade-in space-y-6">
                            <header className="flex justify-between items-end mb-4">
                                <div>
                                    <h2 className="text-3xl font-bold text-gray-800">Lịch làm việc của tôi</h2>
                                    <p className="text-gray-500">Các ca làm đã được quản lý sắp xếp</p>
                                </div>
                                <span className="bg-primary-100 text-primary-700 px-4 py-1 rounded-full text-xs font-bold uppercase">Tháng {new Date().getMonth() + 1}</span>
                            </header>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {myShifts.length > 0 ? (
                                    myShifts.map(shift => {
                                        const isToday = new Date(shift.date).toDateString() === new Date().toDateString();
                                        return (
                                            <div key={shift.id} className={`p-6 rounded-[32px] border transition-all ${isToday ? 'bg-primary-50 border-primary-200 ring-2 ring-primary-100' : 'bg-white border-gray-100'}`}>
                                                <div className="flex justify-between items-start mb-4">
                                                    <div>
                                                        <p className={`text-xs font-bold uppercase tracking-widest mb-1 ${isToday ? 'text-primary-600' : 'text-gray-400'}`}>
                                                            {new Date(shift.date).toLocaleDateString('vi-VN', { weekday: 'long' })}
                                                        </p>
                                                        <h3 className="text-2xl font-bold text-gray-800">{new Date(shift.date).getDate()} Tháng {new Date(shift.date).getMonth() + 1}</h3>
                                                    </div>
                                                    {isToday && <span className="bg-primary-500 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-sm">HÔM NAY</span>}
                                                </div>
                                                <div className="flex items-center gap-3 p-3 bg-white rounded-2xl border border-gray-100 shadow-sm">
                                                    <div className="p-2 bg-blue-50 text-blue-600 rounded-xl"><Clock size={20} /></div>
                                                    <div>
                                                        <p className="text-sm font-bold text-gray-700">{shift.startTime} - {shift.endTime}</p>
                                                        <p className="text-[10px] text-gray-400 font-bold uppercase">{shift.note || 'Ca hành chính'}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="col-span-full py-20 text-center bg-white rounded-[32px] border border-gray-100">
                                        <CalendarDays size={48} className="mx-auto text-gray-200 mb-4" />
                                        <p className="text-gray-500 font-medium">Bạn chưa có lịch làm việc được xếp trong hệ thống.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* 3. PAYROLL: EARNINGS AND HOURS */}
                    {view === 'PAYROLL' && (
                        <div className="animate-in fade-in space-y-6">
                            <header className="mb-6">
                                <h2 className="text-3xl font-bold text-gray-800">Thu nhập tháng {new Date().getMonth() + 1}</h2>
                                <p className="text-gray-500">Thống kê giờ công và lương dự kiến</p>
                            </header>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                <div className="bg-white p-6 rounded-[32px] border border-gray-100 shadow-sm">
                                    <p className="text-xs font-bold text-gray-400 uppercase mb-2">Tổng giờ làm</p>
                                    <p className="text-4xl font-bold text-gray-800">{myPayroll.hours.toFixed(1)}h</p>
                                </div>
                                <div className="bg-white p-6 rounded-[32px] border border-gray-100 shadow-sm">
                                    <p className="text-xs font-bold text-gray-400 uppercase mb-2">Đơn giá / giờ</p>
                                    <p className="text-4xl font-bold text-blue-600">{currentUser.hourlyRate.toLocaleString()}đ</p>
                                </div>
                                <div className="bg-primary-600 p-6 rounded-[32px] shadow-lg shadow-primary-200 text-white md:col-span-1">
                                    <p className="text-xs font-bold text-white/60 uppercase mb-2">Tổng lương dự kiến</p>
                                    <p className="text-4xl font-bold">{myPayroll.total.toLocaleString()}đ</p>
                                </div>
                            </div>

                            <div className="bg-white rounded-[32px] border border-gray-100 overflow-hidden shadow-sm">
                                <div className="p-6 border-b border-gray-100 font-bold text-gray-800 flex items-center gap-2">
                                    <History size={18} className="text-primary-500" /> Chi tiết công theo ngày
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead className="bg-gray-50 text-gray-400 text-[10px] font-bold uppercase tracking-wider">
                                            <tr>
                                                <th className="p-4">Ngày</th>
                                                <th className="p-4">Check-in</th>
                                                <th className="p-4">Check-out</th>
                                                <th className="p-4 text-right">Số giờ</th>
                                                <th className="p-4 text-right">Thành tiền</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-50">
                                            {myLogs.map(log => {
                                                const hours = log.checkOut ? (log.checkOut - log.checkIn) / 3600000 : 0;
                                                const salary = hours * currentUser.hourlyRate;
                                                return (
                                                    <tr key={log.id} className="hover:bg-gray-50/50">
                                                        <td className="p-4 font-bold text-gray-700">{new Date(log.date).toLocaleDateString('vi-VN')}</td>
                                                        <td className="p-4 text-sm font-mono text-green-600">{new Date(log.checkIn).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</td>
                                                        <td className="p-4 text-sm font-mono text-red-500">{log.checkOut ? new Date(log.checkOut).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '...'}</td>
                                                        <td className="p-4 text-right font-bold text-gray-800">{hours.toFixed(1)}h</td>
                                                        <td className="p-4 text-right font-bold text-primary-700">{Math.round(salary).toLocaleString()}đ</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* 4. REQUESTS: SEND NEW AND VIEW HISTORY */}
                    {view === 'REQUESTS' && (
                        <div className="animate-in fade-in space-y-8">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                {/* Create Request */}
                                <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100">
                                    <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2"><Send size={24} className="text-primary-600" /> Gửi yêu cầu mới</h2>
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase mb-2 ml-1">Loại yêu cầu</label>
                                            <select value={requestType} onChange={(e) => setRequestType(e.target.value as any)} className="w-full p-4 border-2 border-gray-100 rounded-2xl bg-gray-50 font-bold focus:border-primary-500 transition-all outline-none">
                                                <option value="LEAVE">Xin nghỉ phép</option>
                                                <option value="SICK">Nghỉ ốm</option>
                                                <option value="UNPAID">Nghỉ không lương</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase mb-2 ml-1">Ngày nghỉ</label>
                                            <input type="date" value={reqDate} onChange={(e) => setReqDate(e.target.value)} className="w-full p-4 border-2 border-gray-100 rounded-2xl bg-gray-50 font-bold focus:border-primary-500 transition-all outline-none" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase mb-2 ml-1">Lý do</label>
                                            <textarea value={reqReason} onChange={(e) => setReqReason(e.target.value)} className="w-full p-4 border-2 border-gray-100 rounded-2xl bg-gray-50 focus:border-primary-500 transition-all outline-none font-medium" rows={3} placeholder="Nhập lý do chi tiết..." />
                                        </div>
                                        <button onClick={handleSubmitRequest} className="w-full bg-primary-600 text-white font-bold py-4 rounded-2xl hover:bg-primary-700 transition-all shadow-lg shadow-primary-200 flex items-center justify-center gap-2 active:scale-95">
                                            <Send size={20} /> Gửi đơn từ
                                        </button>
                                    </div>
                                </div>

                                {/* Request History */}
                                <div className="space-y-4">
                                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><History size={20} className="text-gray-400" /> Lịch sử yêu cầu</h2>
                                    <div className="space-y-4">
                                        {myRequests.map(req => (
                                            <div key={req.id} className="bg-white p-5 rounded-[24px] border border-gray-100 shadow-sm">
                                                <div className="flex justify-between items-start mb-3">
                                                    <div>
                                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${req.type === 'LEAVE' ? 'bg-blue-50 text-blue-600 border-blue-100' : 'bg-orange-50 text-orange-600 border-orange-100'}`}>
                                                            {req.type === 'LEAVE' ? 'Nghỉ phép' : req.type === 'SICK' ? 'Nghỉ ốm' : 'Nghỉ KL'}
                                                        </span>
                                                        <p className="font-bold text-gray-800 mt-1">{new Date(req.startDate).toLocaleDateString('vi-VN')}</p>
                                                    </div>
                                                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase
                                                    ${req.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' : ''}
                                                    ${req.status === 'APPROVED' ? 'bg-green-100 text-green-800' : ''}
                                                    ${req.status === 'REJECTED' ? 'bg-red-100 text-red-800' : ''}
                                                `}>
                                                        {req.status === 'PENDING' ? 'Đang chờ' : req.status === 'APPROVED' ? 'Đã duyệt' : 'Từ chối'}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-gray-500 line-clamp-2 italic">"{req.reason}"</p>
                                            </div>
                                        ))}
                                        {myRequests.length === 0 && (
                                            <div className="text-center py-10 text-gray-400 bg-white/50 rounded-[32px] border-2 border-dashed border-gray-100">
                                                Chưa có yêu cầu nào.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
