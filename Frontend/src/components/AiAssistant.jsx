import { useState, useRef, useEffect } from 'react';
import { Bot, MessageCircle, Send, Sparkles, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AI_BASE_URL = import.meta.env.VITE_AI_URL || '/ai';

const TIME_GRADIENTS = {
  morning: 'linear-gradient(135deg, #f97316 0%, #fbbf24 40%, #1a7fce 100%)',
  afternoon: 'linear-gradient(135deg, #0ea5e9 0%, #06b6d4 45%, #10b981 100%)',
  evening: 'linear-gradient(135deg, #7c3aed 0%, #db2777 45%, #f97316 100%)',
  night: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%)',
};

const getTimeGradient = (date = new Date()) => {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return TIME_GRADIENTS.morning;
  if (hour >= 12 && hour < 17) return TIME_GRADIENTS.afternoon;
  if (hour >= 17 && hour < 21) return TIME_GRADIENTS.evening;
  return TIME_GRADIENTS.night;
};

const createWelcomeMessage = (user) => ({
  id: 'welcome',
  role: 'assistant',
  content: `Hi${user?.name ? ` ${user.name}` : ''}! I'm your SMCS AI Assistant. Ask me anything and I'll help you out.`,
});

export default function AiAssistant() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState(() => [createWelcomeMessage(user)]);
  const [timeGradient, setTimeGradient] = useState(() => getTimeGradient());

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeGradient(getTimeGradient());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      inputRef.current?.focus();
    }
  }, [isOpen, messages, isSending]);

  const handleClear = () => {
    setMessages([createWelcomeMessage(user)]);
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const res = await fetch(`${AI_BASE_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyForApi,
          user_role: user?.role || null,
          user_name: user?.name || null,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to get a response from AI Assistant.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          content: data.reply || 'No response received.',
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: `Could not reach AI service: ${err.message}`,
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const roleLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
    : 'User';

  return (
    <>
      {isOpen && (
        <section
          className="ai-popup"
          role="dialog"
          aria-label="SMCS AI Assistant"
        >
          <header className="ai-popup-header" style={{ background: timeGradient }}>
            <div className="ai-popup-title-group">
              <div className="ai-popup-avatar">
                <Bot size={18} />
              </div>
              <div>
                <div className="ai-popup-title">
                  SMCS AI Assistant
                  <span className="ai-role-badge">{roleLabel}</span>
                </div>
                <div className="ai-popup-subtitle">
                  <Sparkles size={11} /> Always here to help
                </div>
              </div>
            </div>

            <div className="ai-popup-actions">
              <button
                type="button"
                className="ai-icon-btn"
                onClick={handleClear}
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <Trash2 size={16} />
              </button>
              <button
                type="button"
                className="ai-icon-btn"
                onClick={() => setIsOpen(false)}
                title="Close assistant"
                aria-label="Close assistant"
              >
                <X size={18} />
              </button>
            </div>
          </header>

          <div className="ai-popup-messages">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`ai-msg-row ${msg.role === 'user' ? 'ai-msg-user' : 'ai-msg-assistant'}`}
              >
                <div
                  className={`ai-msg-bubble ${msg.isError ? 'ai-msg-error' : ''}`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="ai-msg-row ai-msg-assistant">
                <div className="ai-msg-bubble ai-typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="ai-popup-input-bar" onSubmit={handleSend}>
            <textarea
              ref={inputRef}
              className="ai-popup-input"
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything…"
              disabled={isSending}
            />
            <button
              type="submit"
              className="ai-send-btn"
              disabled={!input.trim() || isSending}
              aria-label="Send message"
            >
              <Send size={16} />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={`ai-fab ${isOpen ? 'ai-fab-open' : ''}`}
        style={{ background: timeGradient }}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close AI Assistant' : 'Open AI Assistant'}
        title="AI Assistant"
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </button>
    </>
  );
}
