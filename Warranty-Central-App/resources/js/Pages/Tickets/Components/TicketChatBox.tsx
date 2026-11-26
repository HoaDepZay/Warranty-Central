import React, { useState, useRef, useEffect } from 'react';
import dayjs from 'dayjs';

interface TicketChatBoxProps {
    messages: any[];
    authUserId: number;
    chatInput: string;
    setChatInput: (val: string) => void;
    isSending: boolean;
    handleChatSubmit: (e: React.FormEvent) => void;
    messagesEndRef: React.RefObject<HTMLDivElement>;
    canChat: boolean;
    members?: any[];
}

export default function TicketChatBox({
    messages,
    authUserId,
    chatInput,
    setChatInput,
    isSending,
    handleChatSubmit,
    messagesEndRef,
    canChat,
    members = [],
}: TicketChatBoxProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [mentionSearch, setMentionSearch] = useState<string | null>(null);
    const [mentionIndex, setMentionIndex] = useState<number>(0);
    const [mentionPosition, setMentionPosition] = useState<number>(-1);

    // Lọc danh sách thành viên khả dụng để @mention (loại bỏ chính mình)
    const availableMembers = members.filter((m) => m.id !== authUserId);
    const filteredMembers = mentionSearch !== null
        ? availableMembers.filter((m) =>
              m.name.toLowerCase().includes(mentionSearch.toLowerCase())
          )
        : [];

    // Bắt ký tự @ khi người dùng nhập vào ô chat
    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        const cursorPos = e.target.selectionStart;
        setChatInput(val);

        // Tìm xem ký tự @ gần nhất trước con trỏ
        const textBeforeCursor = val.slice(0, cursorPos);
        const atMatch = textBeforeCursor.match(/@([a-zA-Z0-9_\u00C0-\u1EF9\s]*)$/);

        if (atMatch) {
            const query = atMatch[1];
            // Chỉ kích hoạt popup nếu query không quá dài (dưới 30 ký tự) và không chứa nhiều dấu xuống dòng
            if (query.length <= 30 && !query.includes('\n')) {
                setMentionSearch(query);
                setMentionPosition(atMatch.index ?? -1);
                setMentionIndex(0);
                return;
            }
        }

        setMentionSearch(null);
        setMentionPosition(-1);
    };

    // Chọn 1 thành viên từ danh sách gợi ý mention
    const insertMention = (member: any) => {
        if (mentionPosition === -1 || !textareaRef.current) return;

        const cursorPos = textareaRef.current.selectionStart;
        const textBeforeAt = chatInput.slice(0, mentionPosition);
        const textAfterCursor = chatInput.slice(cursorPos);
        const mentionText = `@${member.name} `;

        const newText = textBeforeAt + mentionText + textAfterCursor;
        setChatInput(newText);
        setMentionSearch(null);
        setMentionPosition(-1);

        // Đặt lại con trỏ chuột ngay sau chuỗi mention
        setTimeout(() => {
            if (textareaRef.current) {
                const newPos = textBeforeAt.length + mentionText.length;
                textareaRef.current.focus();
                textareaRef.current.setSelectionRange(newPos, newPos);
            }
        }, 10);
    };

    // Xử lý phím tắt khi danh sách mention đang mở
    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (mentionSearch !== null && filteredMembers.length > 0) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setMentionIndex((prev) => (prev + 1) % filteredMembers.length);
                return;
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                setMentionIndex((prev) => (prev - 1 + filteredMembers.length) % filteredMembers.length);
                return;
            }
            if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                if (filteredMembers[mentionIndex]) {
                    insertMention(filteredMembers[mentionIndex]);
                }
                return;
            }
            if (e.key === 'Escape') {
                e.preventDefault();
                setMentionSearch(null);
                setMentionPosition(-1);
                return;
            }
        }

        // Enter gửi tin nhắn thường
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleChatSubmit(e as any);
        }
    };

    // Highlight các từ khóa @mention trong nội dung hiển thị
    const renderMessageContent = (text: string) => {
        if (!text) return null;

        // Tách các đoạn có chứa @Tên
        const memberNames = members.map((m) => m.name).filter(Boolean);
        if (memberNames.length === 0) return text;

        const regex = new RegExp(`(@(?:${memberNames.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}))`, 'gi');
        const parts = text.split(regex);

        return parts.map((part, index) => {
            if (part.startsWith('@')) {
                const matchedName = part.slice(1);
                const isCurrentMentioned = members.find(
                    (m) => m.name.toLowerCase() === matchedName.toLowerCase() && m.id === authUserId
                );
                return (
                    <span
                        key={index}
                        className={`inline-flex items-center px-1.5 py-0.2 mx-0.5 rounded-md font-semibold text-xs ${
                            isCurrentMentioned
                                ? 'bg-amber-200/90 text-amber-900 border border-amber-300'
                                : 'bg-blue-100/80 text-blue-800'
                        }`}
                    >
                        {part}
                    </span>
                );
            }
            return part;
        });
    };

    return (
        <>
            {/* Danh sách tin nhắn */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-[#f8f9fc]">
                {messages.length === 0 ? (
                    <div className="m-auto text-secondary text-sm text-center">
                        <span className="material-symbols-outlined block text-[32px] mb-2 opacity-30">forum</span>
                        Chưa có tin nhắn nào. Bắt đầu thảo luận.
                    </div>
                ) : (
                    messages.map((msg, idx) => {
                        const isMe = msg.user_id === authUserId;
                        const isTemp = String(msg.id).startsWith('temp-');
                        return (
                            <div key={msg.id ?? idx} className={`flex flex-col max-w-[85%] ${isMe ? 'self-end' : 'self-start'}`}>
                                {!isMe && (
                                    <span className="text-xs text-secondary mb-1 ml-1 font-medium">{msg.user?.name}</span>
                                )}
                                <div
                                    className={`px-4 py-2 rounded-2xl text-sm shadow-sm transition-opacity leading-relaxed break-words
                                    ${
                                        isMe
                                            ? 'bg-primary text-on-primary rounded-tr-none'
                                            : 'bg-white border border-surface-border text-on-surface rounded-tl-none'
                                    }
                                    ${isTemp ? 'opacity-60' : 'opacity-100'}`}
                                >
                                    {renderMessageContent(msg.message)}
                                    {isTemp && (
                                        <span className="inline-block ml-2 align-middle">
                                            <span className="material-symbols-outlined text-[12px] animate-spin">refresh</span>
                                        </span>
                                    )}
                                </div>
                                <span className={`text-[10px] text-secondary mt-1 ${isMe ? 'text-right mr-1' : 'ml-1'}`}>
                                    {dayjs(msg.created_at).format('HH:mm')}
                                </span>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input gửi tin nhắn & Popup autocomplete @mention */}
            <div className="relative p-3 border-t border-surface-border bg-white shrink-0">
                {/* Popup gợi ý Mention */}
                {mentionSearch !== null && filteredMembers.length > 0 && (
                    <div className="absolute left-3 bottom-full mb-2 w-72 max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-20 animate-in fade-in slide-in-from-bottom-2 duration-150">
                        <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px]">alternate_email</span>
                            Nhắc tên thành viên trong ticket
                        </div>
                        <div className="max-h-48 overflow-y-auto divide-y divide-slate-50">
                            {filteredMembers.map((member, idx) => (
                                <button
                                    key={member.id}
                                    type="button"
                                    onClick={() => insertMention(member)}
                                    onMouseEnter={() => setMentionIndex(idx)}
                                    className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs transition-colors ${
                                        idx === mentionIndex ? 'bg-brand-blue/10 text-brand-blue font-bold' : 'hover:bg-slate-50 text-slate-700'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 min-w-0">
                                        <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-[11px] font-bold text-slate-600 shrink-0">
                                            {member.name.charAt(0).toUpperCase()}
                                        </div>
                                        <span className="truncate">{member.name}</span>
                                    </div>
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 capitalize shrink-0 ml-1">
                                        {member.role === 'ticket_lead' || member.pivot?.role === 'lead' ? 'Trưởng ticket' : member.role}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {!canChat ? (
                    <div className="text-center py-2 text-sm text-secondary bg-surface-variant rounded-lg border border-outline-variant/50">
                        Bạn chỉ có quyền xem thảo luận vì không thuộc đơn này.
                    </div>
                ) : (
                    <form onSubmit={handleChatSubmit} className="flex gap-2 items-end">
                        <textarea
                            ref={textareaRef}
                            value={chatInput}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            placeholder="Nhập tin nhắn... (Gõ @ để nhắc tên, Enter gửi)"
                            rows={1}
                            className="flex-1 max-h-32 min-h-[40px] px-3 py-2 border border-surface-border rounded-xl bg-surface focus:border-primary outline-none text-sm resize-none leading-relaxed"
                        />
                        <button
                            type="submit"
                            disabled={!chatInput.trim() || isSending}
                            className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 hover:opacity-90 disabled:opacity-40 transition-all"
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                {isSending ? 'refresh' : 'send'}
                            </span>
                        </button>
                    </form>
                )}
            </div>
        </>
    );
}
