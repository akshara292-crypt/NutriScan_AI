import React, { useState, useRef, useEffect } from 'react';
import { ChatIcon, SparklesIcon, SendIcon } from './Icons';

export default function AIChat() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'assistant',
      text: 'Hello! I am your NutriScan AI Nutrition Assistant. Once connected to our FastAPI AI backend, I can analyze ingredients, give personalized macro advice, and suggest healthy meal swaps. Try asking a question below!',
      time: 'Just now',
      isSystemDemo: true,
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const chatBottomRef = useRef(null);

  const suggestedPrompts = [
    'How much protein is in 3 boiled eggs?',
    'Suggest a high-protein post-workout dinner',
    'What are healthy low-carb substitutes for white rice?',
    'Is olive oil or avocado oil better for cooking?',
  ];

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (textToSend) => {
    const query = (textToSend || inputValue).trim();
    if (!query) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: query,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');

    // Authentic assistant message explaining backend status (No fake AI results generated)
    setTimeout(() => {
      const replyMsg = {
        id: Date.now() + 1,
        sender: 'assistant',
        text: `You asked: "${query}".\n\nThe chat UI is fully responsive! The live LLM nutrition engine will be hooked up to your FastAPI server in Step 3.`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSystemDemo: true,
      };
      setMessages((prev) => [...prev, replyMsg]);
    }, 450);
  };

  return (
    <section className="ai-chat-section" id="ai-chat-section">
      <div className="section-header">
        <div className="section-title-with-icon">
          <div className="chat-badge-icon">
            <SparklesIcon className="icon-emerald" />
          </div>
          <div>
            <h2 className="section-title">AI Food &amp; Nutrition Chat</h2>
            <p className="section-subtitle">Ask questions about calories, diet plans, and ingredients</p>
          </div>
        </div>
        <span className="demo-badge">UI READY FOR AI BACKEND</span>
      </div>

      <div className="chat-window">
        {/* Messages Stream */}
        <div className="chat-messages-container">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`chat-bubble-row ${msg.sender === 'user' ? 'chat-row-user' : 'chat-row-assistant'}`}
            >
              {msg.sender === 'assistant' && (
                <div className="assistant-avatar">
                  <SparklesIcon className="avatar-icon" />
                </div>
              )}
              <div className={`chat-bubble ${msg.sender === 'user' ? 'bubble-user' : 'bubble-assistant'}`}>
                {msg.isSystemDemo && (
                  <span className="system-pill">NutriScan Assistant</span>
                )}
                <p className="bubble-text">{msg.text}</p>
                <span className="bubble-timestamp">{msg.time}</span>
              </div>
            </div>
          ))}
          <div ref={chatBottomRef} />
        </div>

        {/* Prompt Suggestions */}
        <div className="chat-suggestions-bar">
          <span className="suggestions-label">Try asking:</span>
          <div className="suggestions-scroll">
            {suggestedPrompts.map((prompt, index) => (
              <button
                key={index}
                onClick={() => handleSend(prompt)}
                className="suggestion-chip"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Chat Input Bar */}
        <form
          className="chat-input-form"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask about foods, calories, vitamins, or meal alternatives..."
            className="chat-text-input"
          />
          <button
            type="submit"
            className="chat-send-btn"
            disabled={!inputValue.trim()}
            aria-label="Send message"
          >
            <SendIcon className="send-icon" />
          </button>
        </form>
      </div>
    </section>
  );
}
