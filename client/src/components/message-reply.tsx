import { MessageWithUser } from "@shared/schema";
import { useQuery } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

interface MessageReplyProps {
  replyToId?: number | null;
  className?: string;
}

export default function MessageReply({ replyToId, className = "" }: MessageReplyProps) {
  // If no replyToId, don't fetch anything
  if (!replyToId) return null;
  
  const { data: repliedMessage, isLoading } = useQuery<MessageWithUser>({
    queryKey: ['/api/messages', replyToId],
    queryFn: getQueryFn({ on401: 'returnNull' }),
    enabled: !!replyToId,
    retry: 1, // Only retry once if there's an error
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });
  
  if (isLoading) {
    return (
      <div className={`px-3 py-2 bg-gray-100 dark:bg-gray-800 rounded border-l-2 border-gray-300 dark:border-gray-700 my-1 ${className}`}>
        <Skeleton className="h-4 w-1/3 mb-1" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    );
  }
  
  if (!repliedMessage) {
    return (
      <div className={`px-3 py-2 bg-gray-100 dark:bg-gray-800 rounded border-l-2 border-gray-300 dark:border-gray-700 my-1 text-xs text-gray-500 dark:text-gray-400 ${className}`}>
        Original message was deleted
      </div>
    );
  }
  
  return (
    <div className={`px-3 py-2 bg-gray-100 dark:bg-gray-800 rounded border-l-2 border-primary my-1 ${className}`}>
      <p className="text-xs text-primary font-medium mb-0.5">
        Reply to {repliedMessage.user.displayName}
      </p>
      <ScrollArea className="max-h-20 overflow-auto">
        <p className="text-xs text-gray-600 dark:text-gray-300">
          {repliedMessage.content || (repliedMessage.attachment ? "(attachment)" : "(empty message)")}
        </p>
      </ScrollArea>
    </div>
  );
}