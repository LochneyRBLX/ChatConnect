import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { MessageWithUser } from '@shared/schema';

type MessageReplyProps = {
  message: {
    id: number;
    content: string;
    user: {
      id: number;
      username: string;
      displayName: string;
      avatarUrl: string | null;
    }
  };
  className?: string;
}

export function MessageReply({ message, className }: MessageReplyProps) {
  if (!message) return null;
  
  const { user, content } = message;
  
  // Truncate message content if it's too long
  const truncatedContent = content.length > 100 
    ? `${content.substring(0, 100)}...` 
    : content;
  
  return (
    <div className={cn('flex items-start gap-2 p-2 rounded-md bg-muted/50 mb-1 border-l-2 border-primary', className)}>
      <Avatar className="h-5 w-5 mr-1">
        <AvatarImage src={user?.avatarUrl || undefined} alt={user?.displayName || user?.username} />
        <AvatarFallback className="text-xs">{user?.displayName?.[0] || user?.username?.[0] || '?'}</AvatarFallback>
      </Avatar>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm text-foreground/90">
            {user?.displayName || user?.username}
          </span>
        </div>
        
        <p className="text-xs text-muted-foreground break-words line-clamp-1">
          {truncatedContent}
        </p>
      </div>
    </div>
  );
}

export default MessageReply;