import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Users } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { format } from 'date-fns';

const SHARED_ROOM_ID = 'shared-team-room';

export default function SharedTeamChat() {
  const { user, chats, addChatMessage } = useApp();
  const [message, setMessage] = useState('');
  const listRef = useRef(null);

  const messages = useMemo(() => chats[SHARED_ROOM_ID] || [], [chats]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSend = () => {
    const trimmed = message.trim();
    if (!trimmed) return;

    addChatMessage(SHARED_ROOM_ID, {
      senderId: user?.id || 'me',
      senderName: user?.name || 'Teammate',
      text: trimmed,
      createdAt: new Date(),
    });

    setMessage('');
  };

  return (
    <Card className="glass border-0 shadow-lg flex flex-col h-full" data-testid="shared-team-chat">
      <div className="p-4 border-b flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white">
          <Users className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-semibold text-lg">Team Lounge</h3>
          <p className="text-xs text-gray-500">Collaborate with Owners, Admins, and Members</p>
        </div>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="text-center text-gray-400 py-12 text-sm">
            Start the conversation and keep the team in sync!
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === (user?.id || 'me');
            return (
              <div key={msg.id || `${msg.senderId}-${msg.createdAt}`} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[70%] rounded-2xl px-3 py-2 shadow-sm ${isMe ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' : 'bg-white text-gray-800'}`}>
                  <div className="text-[10px] opacity-80 mb-0.5">{isMe ? 'You' : msg.senderName}</div>
                  <div className="text-sm leading-snug break-words">{msg.text}</div>
                  {msg.createdAt && (
                    <div className="text-[10px] opacity-60 mt-1 text-right">
                      {format(new Date(msg.createdAt), 'MMM d, p')}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="p-3 border-t">
        <div className="flex items-center gap-2">
          <Input
            placeholder="Share an update..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend();
            }}
            className="h-11"
            data-testid="shared-chat-input"
          />
          <Button onClick={handleSend} className="h-11 px-3" data-testid="shared-chat-send">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}

