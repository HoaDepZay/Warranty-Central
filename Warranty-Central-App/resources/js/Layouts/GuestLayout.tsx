import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link } from '@inertiajs/react';
import { PropsWithChildren } from 'react';
import { Toaster } from 'react-hot-toast';

export default function Guest({ children }: PropsWithChildren) {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-white to-slate-100 p-4">
            <Toaster position="top-right" />

            {/* Logo + Brand */}
            <div className="mb-8 flex flex-col items-center gap-3">
                <div className="w-14 h-14 bg-brand-navy rounded-2xl flex items-center justify-center shadow-lg">
                    <span className="material-symbols-outlined text-white text-[28px]">verified_user</span>
                </div>
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-brand-navy tracking-tight">WarrantyPro</h1>
                    <p className="text-sm text-slate-500 mt-0.5">Hệ thống quản lý bảo hành</p>
                </div>
            </div>

            {/* Card */}
            <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
                <div className="p-6 sm:p-8">
                    {children}
                </div>
            </div>

            <p className="mt-6 text-xs text-slate-400 text-center">
                © {new Date().getFullYear()} WarrantyPro. All rights reserved.
            </p>
        </div>
    );
}
