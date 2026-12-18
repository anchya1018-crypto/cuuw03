import { useState, type FormEvent } from 'react';
import { ArrowRight, Send, X } from 'lucide-react';
import { searchAssistant } from '../tools/assistant/knowledge';
import { findToolById } from '../tools/registry';
import { Assistant3DAvatar } from './Assistant3DAvatar';

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  toolId?: string;
  toolName?: string;
}

interface LabAssistantProps {
  activeToolId: string | null;
  onSelectTool: (toolId: string) => void;
}

export function LabAssistant({ activeToolId, onSelectTool }: LabAssistantProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: '嗨！我是實驗室小助手（離線版）。請直接輸入你想問的工具名稱或關鍵字（例如：ND、R²、ug/L、7點偏移、Excel 貼上、忘記密碼），我會幫你解答！',
    },
  ]);

  const activeTool = findToolById(activeToolId);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    const reply = searchAssistant(trimmed, activeToolId);
    const botMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      sender: 'assistant',
      text: reply.answer,
      toolId: reply.relatedToolId,
      toolName: reply.relatedToolName,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  return (
    <div
      className="no-print"
      style={{
        position: 'fixed',
        right: '1.1rem',
        bottom: '1.1rem',
        zIndex: 50,
      }}
    >
      {open ? (
        <div
          className="card"
          style={{
            width: 'min(360px, calc(100vw - 2.2rem))',
            height: 'min(480px, calc(100vh - 5rem))',
            display: 'flex',
            flexDirection: 'column',
            padding: 0,
            overflow: 'hidden',
            boxShadow: '0 12px 32px rgba(15, 23, 42, 0.18)',
          }}
        >
          {/* Header */}
          <div
            style={{
              background: 'var(--primary)',
              color: '#fff',
              padding: '0.75rem 0.9rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  borderRadius: '999px',
                  width: '44px',
                  height: '44px',
                  display: 'grid',
                  placeItems: 'center',
                  overflow: 'hidden',
                }}
              >
                <Assistant3DAvatar size={44} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', lineHeight: 1.2 }}>
                  實驗室小助手
                </div>
                <div style={{ fontSize: '0.74rem', opacity: 0.9 }}>
                  {activeTool ? `目前頁面：${activeTool.name}` : '3D 小幫手 · 離線知識庫'}
                </div>
              </div>
            </div>
            <button
              type="button"
              aria-label="關閉小助手"
              onClick={() => setOpen(false)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#fff',
                cursor: 'pointer',
                padding: '0.2rem',
              }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
              background: 'var(--bg-subtle)',
            }}
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '88%',
                  background: msg.sender === 'user' ? 'var(--primary)' : '#ffffff',
                  color: msg.sender === 'user' ? '#ffffff' : 'var(--text-primary)',
                  border:
                    msg.sender === 'user'
                      ? 'none'
                      : '1px solid var(--border-color)',
                  borderRadius: '10px',
                  padding: '0.6rem 0.75rem',
                  fontSize: '0.87rem',
                  lineHeight: 1.5,
                }}
              >
                <div>{msg.text}</div>
                {msg.toolId && msg.toolName && msg.toolId !== activeToolId && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      onSelectTool(msg.toolId!);
                    }}
                    style={{
                      marginTop: '0.5rem',
                      minHeight: '30px',
                      padding: '0.2rem 0.6rem',
                      fontSize: '0.8rem',
                      color: 'var(--primary)',
                      borderColor: '#bae6fd',
                      background: 'var(--bg-accent-soft)',
                    }}
                  >
                    前往「{msg.toolName}」 <ArrowRight size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            style={{
              display: 'flex',
              gap: '0.45rem',
              padding: '0.65rem',
              borderTop: '1px solid var(--border-color)',
              background: '#ffffff',
            }}
          >
            <input
              type="text"
              aria-label="詢問實驗室小助手"
              placeholder="輸入問題或關鍵字…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              style={{
                flex: 1,
                padding: '0.45rem 0.65rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-strong)',
                fontSize: '0.88rem',
              }}
            />
            <button
              type="submit"
              className="btn btn-primary"
              aria-label="送出問題"
              style={{ minHeight: '36px', padding: '0 0.75rem' }}
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setOpen(true)}
          style={{
            borderRadius: '999px',
            padding: '0.3rem 1rem 0.3rem 0.45rem',
            boxShadow: '0 8px 24px rgba(2, 132, 199, 0.38)',
            gap: '0.35rem',
          }}
        >
          <div
            style={{
              background: 'rgba(255,255,255,0.22)',
              borderRadius: '999px',
              width: '44px',
              height: '44px',
              display: 'grid',
              placeItems: 'center',
              overflow: 'hidden',
            }}
          >
            <Assistant3DAvatar size={44} />
          </div>
          實驗室小助手
        </button>
      )}
    </div>
  );
}
