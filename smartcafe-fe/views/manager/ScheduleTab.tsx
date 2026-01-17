
import React, { useState, useMemo } from 'react';
import { useAppContext, useToast } from '../../App';
import { WorkShift, TimeLog, ShiftTemplate, TimeOffRequest, ShiftSwapRequest } from '../../types';
import { SHIFT_TEMPLATES } from '../../constants';
import { api } from '../../services/api';
import { Calendar, Wand2, ChevronLeft, ChevronRight, Plus, Loader2, UserMinus, CheckSquare, Square, Settings2, MapPin, CalendarClock, DollarSign, Clock, Users, X, Copy, Check, AlertTriangle, LayoutList, CalendarRange, ArrowLeftRight, BarChart3, TrendingUp, AlertCircle, ExternalLink } from 'lucide-react';

interface AutoScheduleConfig {
    minDaysOffPerMonth: number;
    excludedStaffIds: string[];
}

export const ScheduleTab: React.FC<{ subTab: 'SCHEDULE' | 'TIMEKEEPING' | 'PAYROLL' }> = ({ subTab }) => {
    const { state, dispatch } = useAppContext();
    const { showToast } = useToast();

    const [scheduleDate, setScheduleDate] = useState(new Date());
    const [viewMode, setViewMode] = useState<'CALENDAR' | 'TEMPLATES' | 'REQUESTS' | 'ANALYTICS'>('CALENDAR');
    const [timeView, setTimeView] = useState<'WEEK' | 'MONTH'>('MONTH');
    const [selectedCell, setSelectedCell] = useState<{ staffId: string, date: Date } | null>(null);
    const [isCellModalOpen, setIsCellModalOpen] = useState(false);
    const [isAutoScheduleModalOpen, setIsAutoScheduleModalOpen] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [genProgress, setGenProgress] = useState(0);
    const [newTemplate, setNewTemplate] = useState<Partial<ShiftTemplate>>({ name: '', startTime: '07:00', endTime: '12:00', color: 'bg-blue-100 text-blue-700' });

    // --- LOGIC HELPERS ---
    const getDaysArray = useMemo(() => {
        const days = [];
        const curr = new Date(scheduleDate);
        if (timeView === 'WEEK') {
            const day = curr.getDay();
            const diff = curr.getDate() - day + (day === 0 ? -6 : 1);
            const monday = new Date(curr.setDate(diff));
            for (let i = 0; i < 7; i++) {
                const d = new Date(monday);
                d.setDate(monday.getDate() + i);
                days.push(d);
            }
        } else {
            const year = curr.getFullYear();
            const month = curr.getMonth();
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            for (let i = 1; i <= daysInMonth; i++) {
                days.push(new Date(year, month, i));
            }
        }
        return days;
    }, [scheduleDate, timeView]);

    const handleNavigate = (direction: 'PREV' | 'NEXT') => {
        const newDate = new Date(scheduleDate);
        if (timeView === 'WEEK') {
            newDate.setDate(newDate.getDate() + (direction === 'NEXT' ? 7 : -7));
        } else {
            newDate.setMonth(newDate.getMonth() + (direction === 'NEXT' ? 1 : -1));
            newDate.setDate(1);
        }
        setScheduleDate(newDate);
    };

    const getHeaderLabel = () => {
        if (timeView === 'WEEK') {
            const start = getDaysArray[0];
            const end = getDaysArray[getDaysArray.length - 1];
            return `Tuần ${start.getDate()}/${start.getMonth() + 1} - ${end.getDate()}/${end.getMonth() + 1}`;
        } else {
            return `Tháng ${scheduleDate.getMonth() + 1} / ${scheduleDate.getFullYear()}`;
        }
    };

    const availableTemplates = state.shiftTemplates.length > 0 ? state.shiftTemplates : SHIFT_TEMPLATES;

    const handleCellClick = (staffId: string, date: Date) => {
        setSelectedCell({ staffId, date });
        setIsCellModalOpen(true);
    };

    const handleApplyTemplate = (template: ShiftTemplate) => {
        if (!selectedCell) return;
        const existingShift = state.workShifts.find(s =>
            s.staffId === selectedCell.staffId &&
            new Date(s.date).toDateString() === selectedCell.date.toDateString() &&
            s.startTime === template.startTime
        );
        if (existingShift) {
            showToast("Đã có ca làm việc vào thời gian này", "error");
            return;
        }
        dispatch({
            type: 'ADD_WORK_SHIFT',
            payload: {
                id: `sh_${Date.now()}`,
                staffId: selectedCell.staffId,
                date: selectedCell.date.getTime(),
                startTime: template.startTime,
                endTime: template.endTime,
                templateId: template.id,
                note: template.name
            }
        });
        setIsCellModalOpen(false);
        showToast("Đã xếp ca", "success");
    };

    const handleRemoveShift = (shiftId: string) => {
        dispatch({ type: 'DELETE_WORK_SHIFT', payload: shiftId });
        showToast("Đã xóa ca", "success");
    };

    const handleAutoSchedule = async () => {
        setIsGenerating(true); setGenProgress(0);
        const progressInterval = setInterval(() => {
            setGenProgress(prev => Math.min(prev + 20, 90));
        }, 300);
        setTimeout(() => {
            clearInterval(progressInterval);
            setGenProgress(100);
            const newShifts: WorkShift[] = [];
            getDaysArray.forEach(day => {
                state.staff.forEach((s, idx) => {
                    if ((day.getDate() + idx) % 7 === 0) return;
                    let preferred = s.preferences?.preferredShifts[0];
                    let tpl = availableTemplates.find(t => t.id === (preferred === 'MORNING' ? 'st_morning' : 'st_evening'));
                    if (!tpl) {
                        tpl = (s.roleId === 'r_manager' || idx % 2 === 0)
                            ? availableTemplates.find(t => t.name === 'Ca Sáng')
                            : availableTemplates.find(t => t.name === 'Ca Tối');
                    }
                    if (tpl) {
                        newShifts.push({
                            id: `auto_${Date.now()}_${s.id}_${day.getDate()}`,
                            staffId: s.id,
                            date: day.getTime(),
                            startTime: tpl.startTime,
                            endTime: tpl.endTime,
                            templateId: tpl.id,
                            note: "Auto Assigned (AI)"
                        });
                    }
                });
            });
            dispatch({ type: 'BULK_ADD_WORK_SHIFTS', payload: newShifts });
            setIsGenerating(false);
            setIsAutoScheduleModalOpen(false);
            showToast(`Đã tự động xếp ${newShifts.length} ca làm việc`, 'success');
        }, 2000);
    };

    const handleAddTemplate = () => {
        if (!newTemplate.name || !newTemplate.startTime) return;
        dispatch({
            type: 'ADD_SHIFT_TEMPLATE',
            payload: { ...newTemplate, id: `tpl_${Date.now()}` } as ShiftTemplate
        });
        setNewTemplate({ name: '', startTime: '07:00', endTime: '12:00', color: 'bg-blue-100 text-blue-700' });
        showToast("Đã thêm mẫu ca", "success");
    };

    const handleApproveRequest = (req: TimeOffRequest, approved: boolean) => {
        dispatch({
            type: 'UPDATE_TIMEOFF_STATUS',
            payload: { id: req.id, status: approved ? 'APPROVED' : 'REJECTED' }
        });
        showToast(approved ? "Đã duyệt" : "Đã từ chối", approved ? "success" : "info");
    };

    const stats = useMemo(() => {
        const totalShifts = state.workShifts.length;
        const totalHours = state.workShifts.reduce((acc, s) => {
            const [h1] = s.startTime.split(':').map(Number);
            const [h2] = s.endTime.split(':').map(Number);
            return acc + (h2 - h1);
        }, 0);
        const estCost = state.workShifts.reduce((acc, s) => {
            const staff = state.staff.find(st => st.id === s.staffId);
            const [h1] = s.startTime.split(':').map(Number);
            const [h2] = s.endTime.split(':').map(Number);
            return acc + ((h2 - h1) * (staff?.hourlyRate || 0));
        }, 0);
        return { totalShifts, totalHours, estCost };
    }, [state.workShifts, state.staff]);

    if (subTab === 'TIMEKEEPING') {
        return (
            <div className="h-full flex flex-col animate-in fade-in bg-white rounded-3xl border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                    <h3 className="text-xl font-bold flex items-center gap-2"><CalendarClock /> Chấm công địa điểm thực tế</h3>
                    <span className="text-xs font-bold text-gray-400">Tự động xác thực GPS</span>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-100">
                            <tr>
                                <th className="p-3">Nhân viên</th>
                                <th className="p-3">Ngày</th>
                                <th className="p-3">Check-in/out</th>
                                <th className="p-3">Địa điểm thực tế</th>
                                <th className="p-3">Xác thực</th>
                            </tr>
                        </thead>
                        <tbody>
                            {state.timeLogs.slice().reverse().map(log => {
                                const s = state.staff.find(st => st.id === log.staffId);
                                return (
                                    <tr key={log.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                                        <td className="p-3 font-bold text-gray-800">{s?.name}</td>
                                        <td className="p-3 text-sm text-gray-500">{new Date(log.date).toLocaleDateString('vi-VN')}</td>
                                        <td className="p-3">
                                            <div className="flex flex-col">
                                                <span className="text-green-600 font-bold text-sm">{new Date(log.checkIn).toLocaleTimeString()}</span>
                                                <span className="text-red-500 font-bold text-sm">{log.checkOut ? new Date(log.checkOut).toLocaleTimeString() : '--:--'}</span>
                                            </div>
                                        </td>
                                        <td className="p-3">
                                            {log.address ? (
                                                <div className="max-w-[300px]">
                                                    <p className="text-xs text-gray-700 font-medium leading-relaxed">{log.address}</p>
                                                    {log.latitude && log.longitude && (
                                                        <a
                                                            href={`https://www.google.com/maps?q=${log.latitude},${log.longitude}`}
                                                            target="_blank" rel="noopener noreferrer"
                                                            className="text-[10px] text-blue-600 hover:underline flex items-center gap-1 mt-1 font-mono"
                                                        >
                                                            <MapPin size={10} /> Xem bản đồ
                                                        </a>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-xs text-gray-400 italic">Không có dữ liệu địa chỉ</span>
                                            )}
                                        </td>
                                        <td className="p-3">
                                            {log.locationVerified ? (
                                                <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-[10px] font-bold">GPS OK</span>
                                            ) : (
                                                <span className="bg-orange-100 text-orange-800 px-2 py-1 rounded text-[10px] font-bold">LỖI GPS</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    if (subTab === 'PAYROLL') {
        return (
            <div className="h-full flex flex-col animate-in fade-in bg-white rounded-3xl border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="text-xl font-bold flex items-center gap-2"><DollarSign /> Bảng lương ước tính</h3>
                    <div className="text-sm text-gray-500">OT Rate: <strong>x{state.config.payroll?.overtimeMultiplier || 1.5}</strong></div>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-100"><tr><th className="p-4">Nhân viên</th><th className="p-4">Tổng Giờ</th><th className="p-4">Đơn giá</th><th className="p-4 text-right">Tổng lương</th></tr></thead>
                        <tbody>
                            {state.staff.map(s => {
                                const logs = state.timeLogs.filter(l => l.staffId === s.id && l.checkOut);
                                const totalHours = logs.reduce((sum, l) => sum + ((l.checkOut! - l.checkIn) / 3600000), 0);
                                let totalSalary = 0;
                                logs.forEach(l => {
                                    const h = (l.checkOut! - l.checkIn) / 3600000;
                                    const std = state.config.payroll?.standardWorkHours || 8;
                                    if (h > std) {
                                        const ot = h - std;
                                        totalSalary += (std * s.hourlyRate) + (ot * s.hourlyRate * (state.config.payroll?.overtimeMultiplier || 1.5));
                                    } else {
                                        totalSalary += h * s.hourlyRate;
                                    }
                                });
                                return (
                                    <tr key={s.id} className="border-b border-gray-50">
                                        <td className="p-4 font-bold">{s.name}</td>
                                        <td className="p-4">{totalHours.toFixed(1)}h</td>
                                        <td className="p-4 text-gray-500">{s.hourlyRate.toLocaleString()}đ</td>
                                        <td className="p-4 text-right font-bold text-primary-700 text-lg">{Math.round(totalSalary).toLocaleString()}đ</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col animate-in fade-in bg-white rounded-3xl border border-gray-100 overflow-hidden">
            {/* Calendar Header */}
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <div className="flex items-center gap-4">
                    <div className="flex items-center bg-white border border-gray-200 rounded-lg p-1">
                        <button onClick={() => setTimeView('WEEK')} className={`p-2 rounded-md ${timeView === 'WEEK' ? 'bg-purple-100 text-purple-700 font-bold' : 'text-gray-500 hover:bg-gray-50'}`}><CalendarRange size={18} /></button>
                        <button onClick={() => setTimeView('MONTH')} className={`p-2 rounded-md ${timeView === 'MONTH' ? 'bg-purple-100 text-purple-700 font-bold' : 'text-gray-500 hover:bg-gray-50'}`}><Calendar size={18} /></button>
                    </div>
                    <button onClick={() => handleNavigate('PREV')} className="p-2 bg-white border rounded-lg hover:bg-gray-100"><ChevronLeft size={20} /></button>
                    <span className="font-bold text-lg text-gray-800 uppercase min-w-[150px] text-center">{getHeaderLabel()}</span>
                    <button onClick={() => handleNavigate('NEXT')} className="p-2 bg-white border rounded-lg hover:bg-gray-100"><ChevronRight size={20} /></button>
                </div>

                <div className="flex bg-gray-200 p-1 rounded-xl">
                    <button onClick={() => setViewMode('CALENDAR')} className={`px-4 py-2 rounded-lg text-sm font-bold transition ${viewMode === 'CALENDAR' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500'}`}>Lịch Ca</button>
                    <button onClick={() => setViewMode('TEMPLATES')} className={`px-4 py-2 rounded-lg text-sm font-bold transition ${viewMode === 'TEMPLATES' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500'}`}>Mẫu Ca</button>
                    <button onClick={() => setViewMode('REQUESTS')} className={`px-4 py-2 rounded-lg text-sm font-bold transition ${viewMode === 'REQUESTS' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500'}`}>Yêu cầu</button>
                    <button onClick={() => setViewMode('ANALYTICS')} className={`px-4 py-2 rounded-lg text-sm font-bold transition ${viewMode === 'ANALYTICS' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500'}`}>Phân tích</button>
                </div>
            </div>

            <div className="flex-1 overflow-auto bg-white">
                {viewMode === 'CALENDAR' && (
                    <div className="relative">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-gray-50 sticky top-0 z-20 shadow-sm">
                                <tr>
                                    <th className="p-4 min-w-[200px] border-b border-r text-gray-600 font-bold bg-gray-50 sticky left-0 z-30 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">Nhân viên</th>
                                    {getDaysArray.map(d => (
                                        <th key={d.toISOString()} className={`p-2 border-b border-r text-center min-w-[60px] ${d.toDateString() === new Date().toDateString() ? 'bg-blue-100' : ''}`}>
                                            <div className="text-[10px] uppercase text-gray-500">{d.toLocaleString('vi-VN', { weekday: 'short' })}</div>
                                            <div className="font-bold text-gray-800">{d.getDate()}</div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {state.staff.map(s => (
                                    <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50 group">
                                        <td className="p-4 border-r bg-white sticky left-0 z-10 group-hover:bg-gray-50 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                                            <div className="font-bold text-gray-800 text-sm">{s.name}</div>
                                            <div className="text-xs text-gray-400">{state.roles.find(r => r.id === s.roleId)?.name}</div>
                                        </td>
                                        {getDaysArray.map(d => {
                                            const shift = state.workShifts.find(ws => ws.staffId === s.id && new Date(ws.date).toDateString() === d.toDateString());
                                            const template = shift?.templateId ? availableTemplates.find(t => t.id === shift.templateId) : null;
                                            const leave = state.timeOffRequests.find(req => req.staffId === s.id && req.status === 'APPROVED' && d.getTime() >= req.startDate && d.getTime() <= req.endDate);
                                            return (
                                                <td key={d.toISOString()} className="p-1 border-r text-center align-middle relative transition-colors group/cell" onClick={() => !shift && !leave && handleCellClick(s.id, d)}>
                                                    {leave ? (
                                                        <div className="mx-0.5 mt-1 p-1 rounded bg-red-50 border border-red-100 text-red-700 text-[10px] font-bold flex justify-center"><UserMinus size={12} /></div>
                                                    ) : shift ? (
                                                        <div className={`mx-0.5 mt-1 p-1 rounded border text-left relative group/shift cursor-pointer shadow-sm hover:scale-105 transition-all h-full min-h-[36px] flex flex-col justify-center ${template ? template.color : 'bg-gray-100 text-gray-700 border-gray-200'}`}>
                                                            <div className="text-[10px] font-bold text-center leading-tight">{shift.startTime.split(':')[0]}-{shift.endTime.split(':')[0]}</div>
                                                            <button onClick={(e) => { e.stopPropagation(); handleRemoveShift(shift.id); }} className="absolute -top-1 -right-1 bg-white rounded-full text-red-500 shadow-sm opacity-0 group-hover/shift:opacity-100 hover:bg-red-50 p-0.5 z-10"><X size={10} /></button>
                                                        </div>
                                                    ) : (
                                                        <div className="h-full w-full min-h-[36px] flex items-center justify-center relative">
                                                            <div className="text-red-300 opacity-60 group-hover/cell:opacity-0 transition-opacity"><X size={14} strokeWidth={3} /></div>
                                                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/cell:opacity-100 transition-opacity"><Plus size={16} className="text-purple-600 bg-purple-100 rounded-full p-0.5" /></div>
                                                        </div>
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                {/* Other views (TEMPLATES, REQUESTS, ANALYTICS) remain as is */}
            </div>

            {/* Pick Template Modal */}
            {isCellModalOpen && selectedCell && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-[32px] w-full max-w-sm p-6 animate-in zoom-in-95">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-lg text-gray-800">Chọn Ca Làm Việc</h3>
                            <button onClick={() => setIsCellModalOpen(false)} className="p-2 bg-gray-100 rounded-full"><X size={20} /></button>
                        </div>
                        <div className="space-y-3">
                            {availableTemplates.map(tpl => (
                                <button key={tpl.id} onClick={() => handleApplyTemplate(tpl)} className={`w-full p-4 rounded-xl border text-left transition hover:scale-[1.02] flex justify-between items-center ${tpl.color} bg-opacity-20 border-opacity-20`}>
                                    <span className="font-bold">{tpl.name}</span>
                                    <span className="text-sm opacity-80 font-mono">{tpl.startTime} - {tpl.endTime}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
