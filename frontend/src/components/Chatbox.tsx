import { useState, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { ChatMessage } from '../../../shared/types';
import './Chatbox.css';

interface ChatboxProps {
  onMutation?: () => void;
}

const Chatbox: React.FC<ChatboxProps> = ({ onMutation }) => {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: ChatMessage = { role: 'user', content: input };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from AI');
      }

      const aiResponse = await response.json();
      const aiMessage: ChatMessage = { role: 'assistant', content: aiResponse.content };
      setMessages([...newMessages, aiMessage]);

      if (aiResponse.mutationOccurred) {
        queryClient.invalidateQueries();
        if (onMutation) onMutation();
      }
    } catch (error) {
      console.error('Chat error:', error);
      setMessages([...newMessages, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([]);
  };

  return (
    <div className={`chatbox-container ${isOpen ? 'open' : 'closed'}`}>
      <div className="chatbox-header" onClick={() => setIsOpen(!isOpen)}>
        <h3>AI Assistant</h3>
        <button className="toggle-btn">{isOpen ? '−' : '+'}</button>
      </div>
      {isOpen && (
        <div className="chatbox-body">
          <div className="messages-container">
            {messages.length === 0 && (
              <div className="empty-chat">
                How can I help you manage your TCG inventory today?
              </div>
            )}
            {messages.map((msg, idx) => (
              <div key={idx} className={`message-bubble ${msg.role}`}>
                <div className="message-content">{msg.content}</div>
              </div>
            ))}
            {isLoading && (
              <div className="message-bubble assistant loading">
                <div className="typing-indicator">
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <div className="chatbox-controls">
            <button className="clear-btn" onClick={handleClear}>Clear</button>
          </div>
          <div className="chatbox-input">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask anything..."
              disabled={isLoading}
            />
            <button onClick={handleSend} disabled={isLoading || !input.trim()}>
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chatbox;
