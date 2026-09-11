import React from 'react';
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
}: TicketChatBoxProps) {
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
                                <div className={`px-4 py-2 rounded-2xl text-sm shadow-sm transition-opacity
                                    ${isMe
                                        ? 'bg-primary text-on-primary rounded-tr-none'
                                        : 'bg-white border border-surface-border text-on-surface rounded-tl-none'}
                                    ${isTemp ? 'opacity-60' : 'opacity-100'}`}
                                >
                                    {msg.message}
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

            {/* Input gửi tin nhắn */}
            <div className="p-3 border-t border-surface-border bg-white shrink-0">
                {!canChat ? (
                    <div className="text-center py-2 text-sm text-secondary bg-surface-variant rounded-lg border border-outline-variant/50">
                        Bạn chỉ có quyền xem thảo luận vì không thuộc đơn này.
                    </div>
                ) : (
                    <form onSubmit={handleChatSubmit} className="flex gap-2 items-end">
                        <textarea
                            value={chatInput}
                            onChange={e => setChatInput(e.target.value)}
                            placeholder="Nhập tin nhắn... (Enter để gửi)"
                            rows={1}
                            className="flex-1 max-h-32 min-h-[40px] px-3 py-2 border border-surface-border rounded-xl bg-surface focus:border-primary outline-none text-sm resize-none leading-relaxed"
                            onKeyDown={e => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleChatSubmit(e as any);
                                }
                            }}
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
