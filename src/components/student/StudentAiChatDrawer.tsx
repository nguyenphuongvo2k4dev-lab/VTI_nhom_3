import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../../core/types';
import { api } from '../../core/api';
<<<<<<< HEAD
import { eventBus, EVENTS } from '../../core/bus';
=======
import { useStore } from '../../store/useStore';
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e

interface StudentAiChatDrawerProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

<<<<<<< HEAD
interface ChatConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

const STORAGE_KEY = 'smartdorm-ai-conversations';

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    sender: 'bot',
    text: 'Xin chào bạn Hoàng Nam! 👋 Mình là Trợ lý AI SmartDorm. Mình có thể hỗ trợ bạn tra cứu thông tin phòng P.402, hướng dẫn chuyển phòng/gia hạn, giải thích hóa đơn hoặc tiếp nhận báo hỏng sự cố nhé!',
    time: '08:42'
  },
  {
    id: 'msg-2',
    sender: 'user',
    text: 'Hồ sơ xin chuyển sang phòng đơn học kỳ 2 của mình đã được duyệt chưa?',
    time: '08:44'
  },
  {
    id: 'msg-3',
    sender: 'bot',
    text: 'Dạ chào Nam, theo dữ liệu từ Ban Quản lý KTX lúc 08:45 hôm nay:\n⏱️ Thời gian dự kiến: Trước ngày 28/10/2024. Bạn sẽ nhận được SMS và thông báo trên Cổng ngay khi Quản lý Nguyễn Thu Trang duyệt nhé!\n💡 Cần hỗ trợ gấp, bạn có thể gọi hotline Tòa B: Máy lẻ 104.',
    time: '08:45',
    details: {
      code: '#DK-24098',
      wish: 'Chuyển sang B402 (Phòng 2 người/Đơn)',
      status: 'Chờ cán bộ xét duyệt'
    }
  }
];

const createDefaultConversation = (): ChatConversation => ({
  id: 'conversation-default',
  title: 'Trò chuyện đầu tiên',
  updatedAt: new Date().toISOString(),
  messages: INITIAL_MESSAGES
});

const getStoredConversations = (): ChatConversation[] => {
  if (typeof window === 'undefined') return [createDefaultConversation()];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [createDefaultConversation()];
    const parsed = JSON.parse(raw) as ChatConversation[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [createDefaultConversation()];
    return parsed;
  } catch {
    return [createDefaultConversation()];
  }
};

const getSourceBadge = (source: { type?: 'rag' | 'mongodb'; title?: string; source?: string } | undefined) => {
  const type = source?.type;
  if (type === 'rag') {
    return {
      text: 'Tài liệu quy định',
      className: 'bg-emerald-100 text-emerald-700 border border-emerald-200'
    };
  }

  if (type === 'mongodb') {
    return {
      text: 'Dữ liệu KTX',
      className: 'bg-blue-100 text-blue-700 border border-blue-200'
    };
  }

  if (source?.title && source.title.toLowerCase().includes('mongodb')) {
    return {
      text: 'Dữ liệu KTX',
      className: 'bg-blue-100 text-blue-700 border border-blue-200'
    };
  }

  if (source?.source && source.source.toLowerCase().includes('rag')) {
    return {
      text: 'Tài liệu quy định',
      className: 'bg-emerald-100 text-emerald-700 border border-emerald-200'
    };
  }

  return {
    text: 'Nguồn tham chiếu',
    className: 'bg-slate-100 text-slate-700 border border-slate-200'
  };
};

=======
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
export const StudentAiChatDrawer: React.FC<StudentAiChatDrawerProps> = ({
  isOpen,
  onToggle,
  onClose
}) => {
<<<<<<< HEAD
  const [conversations, setConversations] = useState<ChatConversation[]>(() => getStoredConversations());
  const [activeConversationId, setActiveConversationId] = useState<string>(() => getStoredConversations()[0]?.id ?? 'conversation-default');
=======
  const { studentInfo } = useStore();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-1',
      sender: 'bot',
      text: `Xin chào bạn ${studentInfo.fullName}! 👋 Mình là Trợ lý AI SmartDorm. Mình có thể hỗ trợ bạn tra cứu thông tin ${studentInfo.roomNumber ? `phòng P.${studentInfo.roomNumber}` : 'đăng ký KTX'}, hướng dẫn chuyển phòng/gia hạn, giải thích hóa đơn hoặc tiếp nhận báo hỏng sự cố nhé!`,
      time: '08:42'
    }
  ]);
>>>>>>> b0e39dea38f71081987d9e7b799320a530b7f95e
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeConversation = conversations.find((conversation) => conversation.id === activeConversationId) ?? conversations[0];
  const messages = activeConversation?.messages ?? [];

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    }
  }, [conversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const updateActiveConversation = (updater: (conversation: ChatConversation) => ChatConversation) => {
    setConversations((prev) => {
      const next = prev.map((conversation) => conversation.id === activeConversationId
        ? updater(conversation)
        : conversation);
      if (next.every((conversation) => conversation.id !== activeConversationId)) {
        return prev;
      }
      return next;
    });
  };

  const handleNewConversation = () => {
    const newConversation: ChatConversation = {
      id: `conversation-${Date.now()}`,
      title: 'Cuộc trò chuyện mới',
      updatedAt: new Date().toISOString(),
      messages: []
    };
    setConversations((prev) => [newConversation, ...prev]);
    setActiveConversationId(newConversation.id);
    setInputText('');
    setShowHistory(false);
  };

  const handleDeleteConversation = (id: string) => {
    setShowHistory(false);
    setConversations((prev) => {
      const remaining = prev.filter((conversation) => conversation.id !== id);
      if (remaining.length === 0) {
        const fallback = createDefaultConversation();
        setActiveConversationId(fallback.id);
        return [fallback];
      }
      if (id === activeConversationId) {
        setActiveConversationId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim()) return;
    const conversationId = activeConversationId;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text,
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };

    const nextConversation = {
      ...activeConversation,
      title: activeConversation?.messages?.length ? activeConversation.title : text.slice(0, 32) || 'Câu hỏi mới',
      updatedAt: new Date().toISOString(),
      messages: [...(activeConversation?.messages ?? []), userMsg]
    };
    setConversations((prev) => prev.map((conversation) => conversation.id === conversationId ? nextConversation : conversation));
    if (!textToSend) setInputText('');
    setIsTyping(true);

    try {
      const res = await api.sendChatQuery(text);
      setIsTyping(false);
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: res.answer,
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        dataSource: res.dataSource,
        sources: Array.isArray(res.sources) ? res.sources.map((source) => ({
          title: typeof source?.title === 'string' ? source.title : 'Nguồn tham chiếu',
          section: typeof source?.section === 'string' ? source.section : undefined,
          source: typeof source?.source === 'string' ? source.source : undefined,
          score: typeof source?.score === 'number' ? source.score : undefined,
          href: typeof source?.href === 'string' ? source.href : undefined,
          linkLabel: typeof source?.linkLabel === 'string' ? source.linkLabel : undefined,
          type: source?.type === 'mongodb' || source?.type === 'rag' ? source.type : undefined
        })) : []
      };
      setConversations((prev) => prev.map((conversation) => conversation.id === conversationId
        ? {
            ...conversation,
            title: conversation.messages.length > 0 ? conversation.title : (text.slice(0, 32) || 'Câu hỏi mới'),
            updatedAt: new Date().toISOString(),
            messages: [...conversation.messages, botMsg]
          }
        : conversation));
    } catch (error) {
      setIsTyping(false);
      console.error('Error sending AI query', error);
      setConversations((prev) => prev.map((conversation) => conversation.id === conversationId
        ? {
            ...conversation,
            updatedAt: new Date().toISOString(),
            messages: [...conversation.messages, {
              id: `bot-${Date.now()}`,
              sender: 'bot',
              text: 'Xin lỗi Nam, hiện tại máy chủ xử lý AI đang bận. Bạn vui lòng thử lại sau vài giây hoặc liên hệ hotline BQL 024 3754 7890 nhé!',
              time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
            }]
          }
        : conversation));
    }
  };

  return (
    <>
      {/* FLOATING CHAT WINDOW */}
      {isOpen && (
        <div
          id="ai-chat-window"
          className="fixed bottom-6 right-6 w-[420px] max-w-[calc(100vw-2rem)] h-[580px] bg-surface-container-lowest/95 backdrop-blur-md rounded-2xl shadow-2xl z-50 flex flex-col border border-outline-variant/30 animate-in fade-in slide-in-from-bottom-5 duration-200"
        >
          <div className="px-4 py-3.5 bg-gradient-to-r from-primary to-tertiary rounded-t-2xl text-on-primary flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-9 h-9 rounded-full bg-on-primary/20 backdrop-blur flex items-center justify-center text-on-primary">
                  <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-secondary-container ring-2 ring-primary" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-on-primary">Trợ lý AI SmartDorm</span>
                  <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-on-primary/20 text-on-primary font-medium">
                    v2.4
                  </span>
                </div>
                <span className="text-[11px] text-on-primary/80 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Hỗ trợ 24/7 • Quyền SV (RBAC)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowHistory((prev) => !prev)}
                className="p-1.5 rounded-lg hover:bg-on-primary/20 text-on-primary transition-colors"
                title="Lịch sử hội thoại"
              >
                <span className="material-symbols-outlined text-[18px]">history</span>
              </button>
              <button
                type="button"
                onClick={onToggle}
                className="p-1.5 rounded-lg hover:bg-on-primary/20 text-on-primary transition-colors"
                title="Thu nhỏ"
              >
                <span className="material-symbols-outlined text-[18px]">remove</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-on-primary/20 text-on-primary transition-colors"
                title="Đóng"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 overflow-hidden">
            {showHistory && (
              <aside className="w-52 border-r border-outline-variant/30 bg-surface-container-low flex-shrink-0 p-3 overflow-y-auto">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-outline">Hội thoại</span>
                  <button
                    type="button"
                    onClick={handleNewConversation}
                    className="p-1 rounded-md bg-primary/10 text-primary hover:bg-primary/20"
                    title="Tạo cuộc hội thoại mới"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                  </button>
                </div>
                <div className="space-y-2">
                  {conversations.map((conversation) => (
                    <div
                      key={conversation.id}
                      className={`group rounded-lg border p-2 transition-colors ${
                        conversation.id === activeConversationId
                          ? 'border-primary bg-primary/5'
                          : 'border-outline-variant/30 bg-surface-container-lowest'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveConversationId(conversation.id);
                          setShowHistory(false);
                        }}
                        className="w-full text-left"
                      >
                        <div className="text-[11px] font-semibold text-on-surface line-clamp-2">{conversation.title || 'Cuộc trò chuyện'}</div>
                        <div className="mt-1 text-[10px] text-outline">
                          {new Date(conversation.updatedAt).toLocaleDateString('vi-VN')}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteConversation(conversation.id)}
                        className="mt-2 text-[10px] text-error opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        Xóa
                      </button>
                    </div>
                  ))}
                </div>
              </aside>
            )}

            <div className="flex-1 flex flex-col min-h-0">
                  {/* Chat Messages Body */}
                  <div className="flex-1 p-4 overflow-y-auto space-y-3.5 text-xs">
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex items-start gap-2.5 ${m.sender === 'user' ? 'justify-end' : ''}`}
                      >
                        {m.sender === 'bot' && (
                          <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                            <span className="material-symbols-outlined text-[16px]">smart_toy</span>
                          </div>
                        )}

                        <div
                          className={`flex flex-col gap-1 max-w-[85%] ${
                            m.sender === 'user' ? 'items-end' : ''
                          }`}
                        >
                          <div
                            className={`p-3 rounded-2xl leading-relaxed ${
                              m.sender === 'user'
                                ? 'rounded-tr-sm bg-primary text-on-primary shadow-sm'
                                : 'rounded-tl-sm bg-surface-container text-on-surface'
                            }`}
                          >
                            <p className="whitespace-pre-line">{m.text}</p>

                            {m.sources && m.sources.length > 0 && (() => {
                              const ragSources = m.dataSource === 'rag'
                                ? m.sources
                                : m.sources.filter((source) => source.type === 'rag');

                              if (ragSources.length > 0) {
                                const documentTitles = [...new Set(ragSources
                                  .map((source) => source.title)
                                  .filter((title): title is string => Boolean(title)))];
                                const sections = [...new Set(ragSources
                                  .map((source) => source.section)
                                  .filter((section): section is string => Boolean(section)))];

                                return (
                                  <div className="mt-2.5 rounded-lg border border-primary/20 bg-primary/5 p-2 text-[10px] text-on-surface">
                                    <div className="flex items-center gap-1 text-primary font-semibold mb-1.5">
                                      <span className="material-symbols-outlined text-[12px]">menu_book</span>
                                      <span>Tài liệu tham khảo</span>
                                    </div>
                                    <a
                                      href="https://docs.google.com/document/d/1Rx2_rFUr_Ew0zX3N5sprLT8lK5DBxs2a/edit?usp=sharing&ouid=113838647236203028083&rtpof=true&sd=true"
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="font-semibold text-primary underline break-all"
                                    >
                                      {documentTitles.length > 0 ? documentTitles.join(', ') : 'Mở tài liệu Google Docs'}
                                    </a>
                                    <div className="text-[10px] text-on-surface-variant mt-1">
                                      {sections.length > 0
                                        ? `Phần được sử dụng: ${sections.join(', ')}`
                                        : 'Chưa xác định được phần cụ thể trong tài liệu.'}
                                    </div>
                                  </div>
                                );
                              }

                              return (
                                <div className="mt-2.5 rounded-lg border border-primary/20 bg-primary/5 p-2 text-[10px] text-on-surface">
                                  <div className="flex items-center gap-1 text-primary font-semibold mb-1.5">
                                    <span className="material-symbols-outlined text-[12px]">source</span>
                                    <span>Nguồn dữ liệu</span>
                                  </div>
                                  {m.sources.map((source, index) => {
                                    const badge = getSourceBadge(source);
                                    return (
                                      <div key={`${m.id}-source-${index}`} className="rounded-md bg-surface-container-lowest px-2 py-1.5 border border-outline-variant/30">
                                        <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-medium ${badge.className}`}>
                                          {badge.text}
                                        </span>
                                        {source.href && (
                                          <a
                                            href={source.href}
                                            className="block mt-1 font-semibold text-primary underline"
                                          >
                                            {source.linkLabel || 'Mở trang liên quan'}
                                          </a>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            })()}

                            {m.details && (
                              <div className="p-2.5 rounded-lg bg-surface-container-lowest mt-2 flex flex-col gap-1 text-[11px] text-on-surface border border-outline-variant/30">
                                <div className="flex items-center gap-1.5 text-primary font-semibold">
                                  <span className="material-symbols-outlined text-[14px]">description</span>
                                  <span>Mã đơn: {m.details.code}</span>
                                </div>
                                <p className="text-on-surface-variant">
                                  Nguyện vọng: <strong>{m.details.wish}</strong>
                                </p>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="font-semibold text-on-surface">Trạng thái:</span>
                                  <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[10px] font-bold">
                                    {m.details.status}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                          <span className="text-[10px] text-outline px-1">{m.time}</span>
                        </div>

                        {m.sender === 'user' && (
                          <div className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">
                            HN
                          </div>
                        )}
                      </div>
                    ))}

                    {isTyping && (
                      <div className="flex items-start gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                        </div>
                        <div className="p-3 rounded-2xl rounded-tl-sm bg-surface-container text-on-surface text-xs italic">
                          SmartDorm AI đang kiểm tra dữ liệu KTX...
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Quick suggestions chips */}
                  <div className="px-4 py-2 bg-surface-container-low flex items-center gap-1.5 overflow-x-auto border-t border-surface-container-high">
                    {[
                      'Tiền điện tháng này?',
                      'Quy định giờ giới nghiêm',
                      'Thủ tục gia hạn hợp đồng'
                    ].map((chip, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSend(chip)}
                        className="shrink-0 px-2.5 py-1 rounded-full bg-surface-container-lowest text-on-surface hover:bg-surface-container text-[11px] font-medium transition-colors shadow-xs border border-outline-variant/30"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>

                  {/* Input Area */}
                  <div className="p-3 bg-surface-container-lowest rounded-b-2xl border-t border-surface-container-high">
                    <form
                      className="flex items-center gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSend();
                      }}
                    >
                      <button
                        type="button"
                        className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors"
                        title="Đính kèm ảnh hỏng hóc"
                        onClick={() => eventBus.emit(EVENTS.SHOW_TOAST, 'Tính năng đính kèm ảnh sẽ mở hộp thoại tải tệp trên thiết bị.')}
                      >
                        <span className="material-symbols-outlined text-[20px]">attach_file</span>
                      </button>
                      <input
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        className="flex-1 bg-surface-container-low h-10 px-3 rounded-lg text-xs text-on-surface placeholder:text-outline focus:outline-none focus:ring-1 focus:ring-primary border border-transparent focus:border-primary"
                        placeholder="Hỏi AI về hóa đơn, quy định KTX..."
                      />
                      <button
                        type="submit"
                        className="w-10 h-10 rounded-lg bg-primary text-on-primary hover:bg-primary-container flex items-center justify-center transition-colors shadow-sm shrink-0"
                      >
                        <span className="material-symbols-outlined text-[20px]">send</span>
                      </button>
                    </form>
                  </div>
                </div>
              </div>
        </div>
      )}

      {/* FLOATING FAB TRIGGER BUTTON */}
      <button
        aria-label="Mở Trợ lý AI SmartDorm"
        onClick={onToggle}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-gradient-to-tr from-primary to-tertiary text-on-primary shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center z-40"
      >
        <span className="material-symbols-outlined text-[28px]">smart_toy</span>
        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-error ring-2 ring-surface-container-lowest text-[10px] font-bold text-on-error flex items-center justify-center">
          1
        </span>
      </button>
    </>
  );
};
