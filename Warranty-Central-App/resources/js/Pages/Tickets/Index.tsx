import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Head, Link, router, usePage } from "@inertiajs/react";
import { PageProps } from "@/types";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import SelectInput from "@/Components/SelectInput";
import TicketGridView from "./Components/TicketGridView";
import TicketKanbanView from "./Components/TicketKanbanView";

const statusOptions = [
    { value: "", label: "Tất cả trạng thái" },
    { value: "pending", label: "Tiếp nhận" },
    { value: "diagnosing", label: "Kiểm tra" },
    { value: "waiting_for_parts", label: "Chờ linh kiện" },
    { value: "repairing", label: "Sửa chữa" },
    { value: "completed", label: "Hoàn thành" },
    { value: "returned", label: "Đã trả" },
];

const typeOptions = [
    { value: "", label: "Tất cả loại đơn" },
    { value: "warranty", label: "Bảo hành" },
    { value: "repair", label: "Sửa chữa " },
    { value: "on-site", label: "Tại nhà" },
];

export default function Index({
    tickets,
    filters,
    users: propUsers,
}: PageProps<{ tickets: any; filters: any; users?: any[] }>) {
    const { t } = useTranslation();
    const page = usePage<any>();
    const userList =
        propUsers && propUsers.length > 0 ? propUsers : page.props.users || [];

    const [search, setSearch] = useState(filters.search || "");
    const [status, setStatus] = useState(filters.status || "");
    const [type, setType] = useState(filters.type || "");
    const [userId, setUserId] = useState(
        filters.user_id ? String(filters.user_id) : "",
    );
    const [perPage, setPerPage] = useState(
        filters.per_page ? String(filters.per_page) : "15",
    );

    // 3 Views: 'list' | 'kanban' | 'grid'
    const [viewMode, setViewMode] = useState<"list" | "kanban" | "grid">(
        "list",
    );

    // Zoom Level (70% - 130%) & Fullscreen
    const [zoomLevel, setZoomLevel] = useState<number>(100);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showFilterInCards, setShowFilterInCards] = useState(false);

    useEffect(() => {
        const savedView = localStorage.getItem("tickets_view_mode") as
            | "list"
            | "kanban"
            | "grid"
            | null;
        if (savedView && ["list", "kanban", "grid"].includes(savedView)) {
            setViewMode(savedView);
        }

        const savedZoom = localStorage.getItem("tickets_zoom_level");
        if (savedZoom) {
            const num = Number(savedZoom);
            if (!isNaN(num) && num >= 70 && num <= 130) {
                setZoomLevel(num);
            }
        }
    }, []);

    const handleViewChange = (mode: "list" | "kanban" | "grid") => {
        setViewMode(mode);
        localStorage.setItem("tickets_view_mode", mode);
    };

    const handleZoomIn = () => {
        setZoomLevel((prev) => {
            const next = Math.min(prev + 10, 130);
            localStorage.setItem("tickets_zoom_level", String(next));
            return next;
        });
    };

    const handleZoomOut = () => {
        setZoomLevel((prev) => {
            const next = Math.max(prev - 10, 70);
            localStorage.setItem("tickets_zoom_level", String(next));
            return next;
        });
    };

    const handleZoomReset = () => {
        setZoomLevel(100);
        localStorage.setItem("tickets_zoom_level", "100");
    };

    const toggleFullscreen = () => {
        setIsFullscreen(!isFullscreen);
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            route("tickets.index"),
            {
                search: search || undefined,
                status: status || undefined,
                type: type || undefined,
                user_id: userId || undefined,
                per_page: perPage || undefined,
            },
            { preserveState: true },
        );
    };

    const handlePerPageChange = (val: string) => {
        setPerPage(val);
        router.get(
            route("tickets.index"),
            {
                search: search || undefined,
                status: status || undefined,
                type: type || undefined,
                user_id: userId || undefined,
                per_page: val,
            },
            { preserveState: true },
        );
    };

    const handleReset = () => {
        setSearch("");
        setStatus("");
        setType("");
        setUserId("");
        setPerPage("15");
        router.get(route("tickets.index"), {}, { preserveState: true });
    };

    const getRoleName = (role: string) => {
        switch (role) {
            case "admin":
                return "Admin";
            case "technician":
                return "Kỹ thuật";
            case "receptionist":
                return "CSKH";
            case "manager":
                return "Quản lý";
            default:
                return role;
        }
    };

    const userOptions = [
        { value: "", label: "Tất cả người xử lý" },
        ...userList.map((u: any) => ({
            value: String(u.id),
            label: `${u.name} (${getRoleName(u.role)})`,
        })),
    ];

    const getStatusColor = (statusValue: string) => {
        switch (statusValue) {
            case "pending":
                return "bg-yellow-100 text-yellow-800 border-yellow-200";
            case "diagnosing":
                return "bg-blue-100 text-blue-800 border-blue-200";
            case "waiting_for_parts":
                return "bg-orange-100 text-orange-800 border-orange-200";
            case "repairing":
                return "bg-purple-100 text-purple-800 border-purple-200";
            case "testing":
                return "bg-indigo-100 text-indigo-800 border-indigo-200";
            case "completed":
                return "bg-green-100 text-green-800 border-green-200";
            case "returned":
                return "bg-gray-100 text-gray-800 border-gray-200";
            default:
                return "bg-surface-variant text-on-surface-variant border-surface-border";
        }
    };

    const getStatusLabel = (statusValue: string) => {
        const option = statusOptions.find((o) => o.value === statusValue);
        return option ? option.label : statusValue;
    };

    const getTypeColor = (typeValue: string) => {
        switch (typeValue) {
            case "warranty":
                return "bg-teal-50 text-teal-700 border-teal-200";
            case "on-site":
            case "on_site":
            case "onsite":
                return "bg-amber-50 text-amber-700 border-amber-200";
            case "repair":
            default:
                return "bg-blue-50 text-blue-700 border-blue-200";
        }
    };

    const getTypeLabel = (typeValue: string) => {
        switch (typeValue) {
            case "warranty":
                return "Bảo hành";
            case "on-site":
            case "on_site":
            case "onsite":
                return "Tại nhà";
            case "repair":
            default:
                return "Sửa chữa";
        }
    };

    const getAvatarColor = (index: number) => {
        const colors = [
            "bg-red-500 text-white",
            "bg-blue-600 text-white",
            "bg-emerald-600 text-white",
            "bg-amber-600 text-white",
            "bg-purple-600 text-white",
            "bg-indigo-600 text-white",
        ];
        return colors[index % colors.length];
    };

    return (
        <AuthenticatedLayout>
            <Head title="Quản lý Đơn Bảo Hành / Sửa Chữa" />

            {/* Colorful Header Banner */}
            <div className="bg-gradient-to-r from-primary to-indigo-600 rounded-xl p-6 mb-6 text-white shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                        <span className="material-symbols-outlined text-[28px]">
                            build_circle
                        </span>
                        Đơn Bảo Hành & Sửa Chữa
                    </h2>
                    <p className="text-blue-100 mt-1">
                        Quản lý và điều phối các ca sửa chữa thiết bị hiệu quả
                    </p>
                </div>
                <Link
                    href={route("tickets.create")}
                    className="flex items-center gap-2 px-5 py-2.5 bg-white text-primary rounded-lg font-bold shadow-md hover:bg-blue-50 hover:scale-105 transition-all"
                >
                    <span className="material-symbols-outlined text-[20px]">
                        add
                    </span>
                    Thêm đơn mới
                </Link>
            </div>

            {/* Filter Section (Chỉ hiển thị mặc định ở List view, ẩn ở Kanban/Grid để tối ưu diện tích) */}
            {(viewMode === "list" || showFilterInCards) && (
                <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-4 mb-6 shadow-sm w-full max-w-full min-w-0">
                    <form
                        onSubmit={handleSearch}
                        className="flex flex-col md:flex-row flex-wrap items-stretch md:items-center gap-3"
                    >
                        <div className="flex-1 min-w-[200px] relative">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary">
                                search
                            </span>
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Tìm theo mã đơn, SĐT khách, tên máy..."
                                className="w-full pl-10 pr-4 py-2 bg-surface border border-surface-border rounded-lg outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm"
                            />
                        </div>
                        <div className="w-full sm:w-auto min-w-[170px]">
                            <SelectInput
                                value={userId}
                                onChange={(val) => setUserId(val as string)}
                                options={userOptions}
                                placeholder="Tất cả người xử lý"
                            />
                        </div>
                        <div className="w-full sm:w-auto min-w-[150px]">
                            <SelectInput
                                value={status}
                                onChange={(val) => setStatus(val as string)}
                                options={statusOptions}
                            />
                        </div>
                        <div className="w-full sm:w-auto min-w-[140px]">
                            <SelectInput
                                value={type}
                                onChange={(val) => setType(val as string)}
                                options={typeOptions}
                            />
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="submit"
                                className="flex-1 sm:flex-initial px-5 py-2 bg-primary text-on-primary font-medium rounded-lg shadow hover:bg-primary-container hover:text-on-primary-container transition-all flex items-center justify-center gap-2 text-sm"
                            >
                                <span className="material-symbols-outlined text-[18px]">
                                    filter_list
                                </span>
                                Lọc
                            </button>
                            {(search ||
                                status ||
                                type ||
                                userId ||
                                perPage !== "15") && (
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="px-3 py-2 border border-surface-border text-secondary hover:text-on-surface hover:bg-surface-variant font-medium rounded-lg transition-all flex items-center justify-center gap-1 text-sm"
                                    title="Xóa bộ lọc"
                                >
                                    <span className="material-symbols-outlined text-[18px]">
                                        close
                                    </span>
                                    Xóa
                                </button>
                            )}
                        </div>
                    </form>
                </div>
            )}

            {/* View Mode Toolbar: Danh sách (List), Kanban, Lưới (Grid) & Zoom Controls */}
            <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-3 mb-6 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 w-full max-w-full min-w-0">
                {/* Left: Total counter & drag tip */}
                <div className="flex items-center gap-3 text-sm flex-wrap">
                    <span className="text-secondary">
                        Tìm thấy{" "}
                        <strong className="text-on-surface font-bold">
                            {tickets.total ?? tickets.data?.length ?? 0}
                        </strong>{" "}
                        đơn
                    </span>
                    {viewMode === "kanban" && (
                        <span className="hidden lg:inline-flex items-center gap-1 text-xs text-secondary/80 bg-surface-variant px-2.5 py-1 rounded-md border border-surface-border">
                            <span className="material-symbols-outlined text-[14px] text-primary">
                                drag_indicator
                            </span>
                            Kéo và thả thẻ giữa các cột để đổi trạng thái
                        </span>
                    )}
                </div>

                {/* Right: Zoom controls, Per page selector & 3 View Toggle Buttons */}
                <div className="flex items-center gap-2.5 w-full md:w-auto justify-between md:justify-end flex-wrap">
                    {/* Toggle Filter Button in Kanban / Grid */}
                    {viewMode !== "list" && (
                        <button
                            type="button"
                            onClick={() =>
                                setShowFilterInCards(!showFilterInCards)
                            }
                            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                                showFilterInCards ||
                                search ||
                                status ||
                                type ||
                                userId
                                    ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800 font-bold"
                                    : "bg-surface-variant border-surface-border text-secondary hover:text-on-surface hover:bg-white"
                            }`}
                            title="Hiện/ẩn thanh tìm kiếm và bộ lọc"
                        >
                            <span className="material-symbols-outlined text-[16px]">
                                filter_alt
                            </span>
                            <span>
                                {showFilterInCards ? "Đóng bộ lọc" : "Bộ lọc"}
                            </span>
                            {(search || status || type || userId) && (
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
                            )}
                        </button>
                    )}

                    {/* Zoom In / Zoom Out Controls (Only in Kanban and Grid) */}
                    {viewMode !== "list" && (
                        <div className="flex items-center gap-1">
                            <div className="inline-flex items-center bg-surface-variant p-0.5 rounded-lg border border-surface-border">
                                <button
                                    type="button"
                                    onClick={handleZoomOut}
                                    disabled={zoomLevel <= 70}
                                    className="p-1 hover:bg-white text-secondary hover:text-on-surface rounded-md disabled:opacity-30 transition-colors"
                                    title="Thu nhỏ (-10%)"
                                >
                                    <span className="material-symbols-outlined text-[16px]">
                                        zoom_out
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleZoomReset}
                                    className="px-2 py-0.5 text-[11px] font-mono font-bold hover:bg-white text-secondary hover:text-primary rounded-md transition-colors"
                                    title="Nhấn để đưa về 100%"
                                >
                                    {zoomLevel}%
                                </button>
                                <button
                                    type="button"
                                    onClick={handleZoomIn}
                                    disabled={zoomLevel >= 130}
                                    className="p-1 hover:bg-white text-secondary hover:text-on-surface rounded-md disabled:opacity-30 transition-colors"
                                    title="Phóng to (+10%)"
                                >
                                    <span className="material-symbols-outlined text-[16px]">
                                        zoom_in
                                    </span>
                                </button>
                            </div>

                            {/* Fullscreen Toggle Button */}
                            <button
                                type="button"
                                onClick={toggleFullscreen}
                                className={`p-1.5 rounded-lg border transition-colors ${
                                    isFullscreen
                                        ? "bg-primary text-white border-primary shadow-xs"
                                        : "bg-surface-variant border-surface-border text-secondary hover:text-on-surface hover:bg-white"
                                }`}
                                title={
                                    isFullscreen
                                        ? "Thu nhỏ cửa sổ"
                                        : "Toàn màn hình"
                                }
                            >
                                <span className="material-symbols-outlined text-[16px]">
                                    {isFullscreen
                                        ? "fullscreen_exit"
                                        : "fullscreen"}
                                </span>
                            </button>
                        </div>
                    )}

                    {/* Per page selector */}
                    <div className="flex items-center gap-1.5 text-xs text-secondary">
                        <span className="hidden xl:inline">Hiển thị:</span>
                        <select
                            value={perPage}
                            onChange={(e) =>
                                handlePerPageChange(e.target.value)
                            }
                            className="text-xs py-1 pl-2 pr-6 bg-surface border border-surface-border rounded-lg text-on-surface focus:border-primary focus:ring-0 cursor-pointer"
                            title="Số lượng đơn trên mỗi trang"
                        >
                            <option value="15">15 đơn</option>
                            <option value="30">30 đơn</option>
                            <option value="50">50 đơn</option>
                            <option value="100">100 đơn</option>
                        </select>
                    </div>

                    {/* View Switcher Segmented Control */}
                    <div className="inline-flex bg-surface-variant p-1 rounded-lg border border-surface-border">
                        <button
                            type="button"
                            onClick={() => handleViewChange("list")}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                                viewMode === "list"
                                    ? "bg-white text-primary shadow-xs font-bold"
                                    : "text-secondary hover:text-on-surface"
                            }`}
                            title="Chế độ xem dạng bảng danh sách"
                        >
                            <span className="material-symbols-outlined text-[16px]">
                                format_list_bulleted
                            </span>
                            <span>Danh sách</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => handleViewChange("kanban")}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                                viewMode === "kanban"
                                    ? "bg-white text-primary shadow-xs font-bold"
                                    : "text-secondary hover:text-on-surface"
                            }`}
                            title="Chế độ xem quy trình Kanban"
                        >
                            <span className="material-symbols-outlined text-[16px]">
                                view_kanban
                            </span>
                            <span>Kanban</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => handleViewChange("grid")}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                                viewMode === "grid"
                                    ? "bg-white text-primary shadow-xs font-bold"
                                    : "text-secondary hover:text-on-surface"
                            }`}
                            title="Chế độ xem dạng lưới thẻ"
                        >
                            <span className="material-symbols-outlined text-[16px]">
                                grid_view
                            </span>
                            <span>Lưới (Grid)</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* MAIN VIEWS CONTAINER with Zoom & Fullscreen capability */}
            <div
                className={`w-full max-w-full min-w-0 transition-all ${
                    isFullscreen
                        ? "fixed inset-0 z-50 bg-slate-100 dark:bg-slate-950 p-6 overflow-auto"
                        : ""
                }`}
            >
                {/* Fullscreen Header Bar */}
                {isFullscreen && (
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 rounded-xl shadow-xs">
                        <div className="flex items-center gap-3">
                            <span className="material-symbols-outlined text-primary text-[24px]">
                                {viewMode === "kanban"
                                    ? "view_kanban"
                                    : "grid_view"}
                            </span>
                            <div>
                                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                                    {viewMode === "kanban"
                                        ? "Quy trình Kanban toàn màn hình"
                                        : "Lưới Thẻ Ticket toàn màn hình"}
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Hiển thị {tickets.data?.length || 0} trên
                                    tổng số {tickets.total || 0} đơn
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            {/* Zoom in fullscreen */}
                            <div className="inline-flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                                <button
                                    type="button"
                                    onClick={handleZoomOut}
                                    disabled={zoomLevel <= 70}
                                    className="p-1 hover:bg-white text-slate-600 rounded-md disabled:opacity-30"
                                    title="Thu nhỏ"
                                >
                                    <span className="material-symbols-outlined text-[16px]">
                                        zoom_out
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleZoomReset}
                                    className="px-2 py-0.5 text-xs font-mono font-bold hover:bg-white text-blue-600 rounded-md"
                                >
                                    {zoomLevel}%
                                </button>
                                <button
                                    type="button"
                                    onClick={handleZoomIn}
                                    disabled={zoomLevel >= 130}
                                    className="p-1 hover:bg-white text-slate-600 rounded-md disabled:opacity-30"
                                    title="Phóng to"
                                >
                                    <span className="material-symbols-outlined text-[16px]">
                                        zoom_in
                                    </span>
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={toggleFullscreen}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
                            >
                                <span className="material-symbols-outlined text-[16px]">
                                    fullscreen_exit
                                </span>
                                Thoát toàn màn hình
                            </button>
                        </div>
                    </div>
                )}

                {/* Scaled Content Area */}
                <div
                    style={{ zoom: `${zoomLevel}%` }}
                    className="transition-all origin-top-left"
                >
                    {/* VIEW 1: KANBAN VIEW */}
                    {viewMode === "kanban" && (
                        <TicketKanbanView tickets={tickets.data || []} />
                    )}

                    {/* VIEW 2: GRID VIEW */}
                    {viewMode === "grid" && (
                        <TicketGridView
                            tickets={tickets.data || []}
                            pagination={{
                                links: tickets.links,
                                from: tickets.from,
                                to: tickets.to,
                                total: tickets.total,
                            }}
                        />
                    )}
                </div>

                {/* VIEW 3: LIST VIEW — Mobile: Card list | Desktop: Table */}
                {viewMode === "list" && (
                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl overflow-hidden shadow-sm">
                        
                        {/* === MOBILE CARD LIST (< md) === */}
                        <div className="md:hidden divide-y divide-surface-border">
                            {tickets.data.length === 0 ? (
                                <div className="p-10 text-center text-secondary">
                                    <span className="material-symbols-outlined text-4xl mb-2 opacity-50 block">inbox</span>
                                    <p>Không tìm thấy đơn nào phù hợp.</p>
                                </div>
                            ) : (
                                tickets.data.map((ticket: any) => (
                                    <div
                                        key={ticket.id}
                                        onClick={() => router.visit(route("tickets.show", ticket.id))}
                                        className="p-4 hover:bg-blue-50/40 active:bg-blue-50 transition-colors cursor-pointer"
                                    >
                                        {/* Row 1: Code + Status */}
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="inline-block px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 rounded font-bold text-sm">
                                                {ticket.ticket_code}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold border ${getTypeColor(ticket.type)}`}>
                                                    {getTypeLabel(ticket.type)}
                                                </span>
                                                <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold border ${getStatusColor(ticket.status)}`}>
                                                    {getStatusLabel(ticket.status)}
                                                </span>
                                            </div>
                                        </div>
                                        {/* Row 2: Customer + Device */}
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex-1 min-w-0">
                                                <div className="font-semibold text-on-surface text-sm truncate">{ticket.customer?.name}</div>
                                                <div className="text-xs text-secondary flex items-center gap-1 mt-0.5">
                                                    <span className="material-symbols-outlined text-[13px]">call</span>
                                                    {ticket.customer?.phone}
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <div className="font-medium text-on-surface text-sm truncate max-w-[140px]">{ticket.device_name}</div>
                                                <div className="font-bold text-primary text-sm mt-0.5">
                                                    {new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
                                                        ticket.actual_cost > 0 ? ticket.actual_cost : ticket.estimated_cost
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        {/* Row 3: Assignees */}
                                        {ticket.users?.length > 0 && (
                                            <div className="flex items-center gap-1.5 mt-2">
                                                <span className="material-symbols-outlined text-[14px] text-secondary">person</span>
                                                <span className="text-xs text-secondary truncate">
                                                    {ticket.users.map((u: any) => u.name).join(', ')}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>

                        {/* === DESKTOP TABLE (>= md) === */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left border-collapse min-w-[800px]">
                                <thead>
                                    <tr className="bg-surface border-b border-surface-border">
                                        <th className="p-4 text-secondary font-semibold whitespace-nowrap">Mã đơn</th>
                                        <th className="p-4 text-secondary font-semibold whitespace-nowrap">Khách hàng</th>
                                        <th className="p-4 text-secondary font-semibold whitespace-nowrap">Thiết bị</th>
                                        <th className="p-4 text-secondary font-semibold whitespace-nowrap text-center">Loại đơn</th>
                                        <th className="p-4 text-secondary font-semibold whitespace-nowrap text-center">Trạng thái</th>
                                        <th className="p-4 text-secondary font-semibold whitespace-nowrap">Phụ trách</th>
                                        <th className="p-4 text-secondary font-semibold whitespace-nowrap text-right">Chi phí</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {tickets.data.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="p-8 text-center text-secondary">
                                                <div className="flex flex-col items-center justify-center">
                                                    <span className="material-symbols-outlined text-4xl mb-2 opacity-50">inbox</span>
                                                    <p>Không tìm thấy đơn nào phù hợp.</p>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        tickets.data.map((ticket: any) => (
                                            <tr
                                                key={ticket.id}
                                                onClick={() => router.visit(route("tickets.show", ticket.id))}
                                                className="border-b border-surface-border hover:bg-blue-50/50 transition-colors cursor-pointer group"
                                            >
                                                <td className="p-4">
                                                    <span className="inline-block px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 rounded font-bold text-sm group-hover:bg-primary group-hover:text-white transition-colors">
                                                        {ticket.ticket_code}
                                                    </span>
                                                </td>
                                                <td className="p-4">
                                                    <div className="font-semibold text-on-surface">{ticket.customer?.name}</div>
                                                    <div className="text-sm text-secondary flex items-center gap-1 mt-0.5">
                                                        <span className="material-symbols-outlined text-[14px]">call</span>
                                                        {ticket.customer?.phone}
                                                    </div>
                                                </td>
                                                <td className="p-4">
                                                    <div className="font-medium text-on-surface">{ticket.device_name}</div>
                                                    {ticket.device_serial && (
                                                        <div className="text-xs text-secondary mt-0.5 bg-surface-variant inline-block px-1.5 rounded border border-surface-border">
                                                            SN: {ticket.device_serial}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="p-4 text-center">
                                                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${getTypeColor(ticket.type)}`}>
                                                        {getTypeLabel(ticket.type)}
                                                    </span>
                                                </td>
                                                <td className="p-4 text-center">
                                                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(ticket.status)}`}>
                                                        {getStatusLabel(ticket.status)}
                                                    </span>
                                                </td>
                                                <td className="p-4">
                                                    <div className="flex -space-x-2">
                                                        {ticket.users?.map((user: any, idx: number) => (
                                                            <div
                                                                key={user.id}
                                                                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 border-white shadow-sm ${getAvatarColor(idx)}`}
                                                                title={user.name}
                                                            >
                                                                {user.name.charAt(0).toUpperCase()}
                                                            </div>
                                                        ))}
                                                        {(!ticket.users || ticket.users.length === 0) && (
                                                            <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded border border-gray-200">
                                                                Chưa phân công
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="p-4 text-right">
                                                    <div className="font-bold text-on-surface">
                                                        {new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
                                                            ticket.actual_cost > 0 ? ticket.actual_cost : ticket.estimated_cost
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {tickets.links && tickets.links.length > 3 && (
                            <div className="p-4 border-t border-surface-border flex flex-col sm:flex-row items-center justify-between gap-4">
                                <div className="text-sm text-secondary">
                                    Hiển thị{" "}
                                    <span className="font-medium text-on-surface">{tickets.from || 0}</span>
                                    {" "}-{" "}
                                    <span className="font-medium text-on-surface">{tickets.to || 0}</span>
                                    {" "}trên tổng số{" "}
                                    <span className="font-medium text-on-surface">{tickets.total || 0}</span>
                                    {" "}đơn
                                </div>
                                <div className="flex items-center gap-1 flex-wrap justify-center">
                                    {tickets.links.map((link: any, index: number) => {
                                        if (!link.url) {
                                            return (
                                                <span
                                                    key={index}
                                                    className="px-3 py-1.5 text-xs text-secondary opacity-50 border border-surface-border rounded"
                                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                                />
                                            );
                                        }
                                        return (
                                            <Link
                                                key={index}
                                                href={link.url}
                                                preserveState
                                                preserveScroll
                                                className={`px-3 py-1.5 text-xs rounded border transition-colors ${
                                                    link.active
                                                        ? "bg-primary text-white border-primary font-bold"
                                                        : "bg-surface border-surface-border text-on-surface hover:bg-surface-variant"
                                                }`}
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
