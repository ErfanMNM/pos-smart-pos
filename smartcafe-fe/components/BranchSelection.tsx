/**
 * Branch Selection Component
 * Shown after login for users to select their working branch
 */

import React, { useState, useEffect } from 'react';
import { api, setCurrentBranchId } from '../services/api';
import { Building2, MapPin, Phone, Users, ChevronRight, Loader2 } from 'lucide-react';

interface Branch {
    id: string;
    name: string;
    address?: string;
    phone?: string;
    isMain: boolean;
    isActive: boolean;
    _count?: {
        staff: number;
        floors: number;
        orders: number;
    };
}

interface BranchSelectionProps {
    onSelect: (branchId: string) => void;
    onBack?: () => void;
}

export const BranchSelection: React.FC<BranchSelectionProps> = ({ onSelect, onBack }) => {
    const [branches, setBranches] = useState<Branch[]>([]);
    const [loading, setLoading] = useState(true);
    const [selecting, setSelecting] = useState<string | null>(null);

    useEffect(() => {
        loadBranches();
    }, []);

    const loadBranches = async () => {
        try {
            const data = await api.getBranches();
            setBranches(data);
        } catch (error) {
            console.error('Error loading branches:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSelect = async (branchId: string) => {
        setSelecting(branchId);
        setCurrentBranchId(branchId);
        // Small delay for visual feedback
        setTimeout(() => {
            onSelect(branchId);
        }, 300);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center">
                <div className="text-white text-center">
                    <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" />
                    <p className="text-lg font-medium">Đang tải danh sách chi nhánh...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center p-6">
            <div className="w-full max-w-2xl">
                <div className="text-center mb-8">
                    <div className="inline-flex p-4 bg-white/10 rounded-full backdrop-blur-sm mb-4">
                        <Building2 className="w-10 h-10 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">Chọn Chi Nhánh</h1>
                    <p className="text-white/70">Vui lòng chọn chi nhánh bạn muốn làm việc</p>
                </div>

                <div className="space-y-4">
                    {branches.map((branch) => (
                        <button
                            key={branch.id}
                            onClick={() => handleSelect(branch.id)}
                            disabled={selecting !== null}
                            className={`w-full bg-white rounded-2xl p-6 text-left transition-all hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] group
                                ${selecting === branch.id ? 'ring-4 ring-primary-400 bg-primary-50' : ''}
                                ${selecting !== null && selecting !== branch.id ? 'opacity-50' : ''}
                            `}
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <h3 className="text-xl font-bold text-gray-800">{branch.name}</h3>
                                        {branch.isMain && (
                                            <span className="px-2 py-0.5 bg-primary-100 text-primary-700 text-xs font-bold rounded-full uppercase">
                                                Trụ sở
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                                        {branch.address && (
                                            <div className="flex items-center gap-1">
                                                <MapPin size={14} className="text-gray-400" />
                                                <span>{branch.address}</span>
                                            </div>
                                        )}
                                        {branch.phone && (
                                            <div className="flex items-center gap-1">
                                                <Phone size={14} className="text-gray-400" />
                                                <span>{branch.phone}</span>
                                            </div>
                                        )}
                                        {branch._count && (
                                            <div className="flex items-center gap-1">
                                                <Users size={14} className="text-gray-400" />
                                                <span>{branch._count.staff} nhân viên</span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className={`p-3 rounded-full transition-all ${selecting === branch.id ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-400 group-hover:bg-primary-100 group-hover:text-primary-600'}`}>
                                    {selecting === branch.id ? (
                                        <Loader2 size={24} className="animate-spin" />
                                    ) : (
                                        <ChevronRight size={24} />
                                    )}
                                </div>
                            </div>
                        </button>
                    ))}
                </div>

                {branches.length === 0 && (
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 text-center">
                        <Building2 className="w-16 h-16 text-white/30 mx-auto mb-4" />
                        <p className="text-white/70 text-lg">Chưa có chi nhánh nào được tạo</p>
                        <p className="text-white/50 text-sm mt-2">Vui lòng liên hệ quản trị viên</p>
                    </div>
                )}

                {onBack && (
                    <button
                        onClick={onBack}
                        className="w-full mt-6 py-3 text-white/70 hover:text-white font-medium transition"
                    >
                        ← Quay lại đăng nhập
                    </button>
                )}
            </div>
        </div>
    );
};
