import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { format } from 'date-fns';

export default function ProjectChatPanel({ projectId }) {
  const { user, token, chats, loadChats, sendChatMessage, addChatMessage } = useApp();
  const [text, setText] = useState('');
  const listRef = useRef(null);

  const messages = useMemo(() => chats[projectId] || [], [chats, projectId]);

  useEffect(() => {
    if (token && projectId) {
      loadChats(projectId);
    }
  }, [token, projectId]);

  const handleSend = () => {
    const message = text.trim();
    if (!message) return;
    const payload = {
      senderId: user?.id || 'me',
      senderName: user?.name || 'Me',
      text: message,
    };
    if (token) {
      // send to backend (with local fallback inside)
      sendChatMessage(projectId, payload);
    } else {
      // purely local when unauthenticated
      addChatMessage(projectId, payload);
    }
    setText('');
  };

  useEffect(() => {
    // Scroll to bottom on new message
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  return (
    <Card className="glass border-0 shadow-lg h-full flex flex-col" data-testid="project-chat-panel">
      <div className="p-4 border-b">
        <h3 className="font-semibold">Project Chat</h3>
        <p className="text-xs text-gray-500">Collaborate with your team</p>
      </div>

      <div
        ref={listRef}
        className="flex-1 overflow-y-auto p-4 space-y-3"
      >
        {messages.length === 0 ? (
          <div className="text-center text-gray-400 py-10 text-sm">No messages yet. Start the conversation!</div>
        ) : (
          messages.map((m) => {
            const isMe = m.senderId === (user?.id || 'me');
            return (
              <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-1`}>
                <div className={`max-w-[70%] rounded-2xl px-3 py-2 shadow-sm ${isMe ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' : 'bg-white text-gray-800'}`}>
                  <div className="text-[10px] opacity-80 mb-0.5">{isMe ? 'You' : m.senderName}</div>
                  <div className="text-sm leading-snug break-words">{m.text}</div>
                  <div className="text-[10px] opacity-60 mt-1 text-right">{format(new Date(m.createdAt), 'p')}</div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="p-3 border-t">
        <div className="flex items-center gap-2">
          <Input
            placeholder="Type a message..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend();
            }}
            className="h-11"
            data-testid="chat-input"
          />
          <Button onClick={handleSend} className="h-11 px-3" data-testid="chat-send-button">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
