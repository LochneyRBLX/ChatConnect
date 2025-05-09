import React, { useState } from 'react';
import { Plus, Forward, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MessageWithUser } from '@shared/schema';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import EmojiPicker from '@/components/emoji-picker';
import { useSocket } from '@/hooks/use-socket';

interface MessageHoverMenuProps {
  message: MessageWithUser;
  isCurrentUser: boolean;
  onReply: (message: MessageWithUser) => void;
  onForward?: (message: MessageWithUser) => void;
  className?: string;
}

export default function MessageHoverMenu({
  message,
  isCurrentUser,
  onReply,
  onForward,
  className
}: MessageHoverMenuProps) {
  const [showMenu, setShowMenu] = useState(false);
  const { addReaction } = useSocket();
  
  // Handle emoji selection
  const handleEmojiSelect = (emoji: string) => {
    if (message.id && addReaction) {
      addReaction(message.id, emoji);
    }
  };
  
  // Handle forwarding message
  const handleForward = () => {
    if (onForward) {
      onForward(message);
    }
  };
  
  // Handle replying to message
  const handleReply = () => {
    onReply(message);
  };

  return (
    <div 
      className={cn(
        "absolute right-0 top-0 transform translate-y-[-50%] flex items-center space-x-1 bg-gray-800/90 dark:bg-gray-900/90 rounded-full py-1 px-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity",
        isCurrentUser ? "translate-x-[-20px]" : "translate-x-[10px]", 
        className
      )}
      onMouseEnter={() => setShowMenu(true)}
      onMouseLeave={() => setShowMenu(false)}
    >
      {/* Emoji reaction button */}
      <Popover>
        <PopoverTrigger asChild>
          <button className="flex items-center justify-center h-7 w-7 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors">
            <Plus className="h-3.5 w-3.5 text-white" />
          </button>
        </PopoverTrigger>
        <PopoverContent side="top" className="p-0 w-[300px]">
          <EmojiPicker onSelect={handleEmojiSelect} />
        </PopoverContent>
      </Popover>
      
      {/* Forward button */}
      <button 
        onClick={handleForward}
        className="flex items-center justify-center h-7 w-7 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors"
      >
        <Forward className="h-3.5 w-3.5 text-white" />
      </button>
      
      {/* Reply button */}
      <button 
        onClick={handleReply}
        className="flex items-center justify-center h-7 w-7 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors"
      >
        <MoreHorizontal className="h-3.5 w-3.5 text-white" />
      </button>
    </div>
  );
}