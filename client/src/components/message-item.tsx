import { MessageWithUser } from "@shared/schema";
import { format } from "date-fns";
import UserAvatar from "@/components/user-avatar";

interface MessageItemProps {
  message: MessageWithUser;
  isCurrentUser: boolean;
  showUserInfo: boolean;
}

export default function MessageItem({
  message,
  isCurrentUser,
  showUserInfo
}: MessageItemProps) {
  const formattedTime = format(new Date(message.createdAt), 'h:mm a');
  
  // System messages have a different style
  if (message.isSystemMessage) {
    return (
      <div className="flex justify-center">
        <div className="bg-gray-100 dark:bg-gray-800 rounded-full px-3 py-1 text-xs text-gray-500 dark:text-gray-400">
          {message.content}
        </div>
      </div>
    );
  }
  
  if (isCurrentUser) {
    return (
      <div className="flex items-start justify-end space-x-3">
        <div className="flex-1 flex justify-end">
          <div className="space-y-2 max-w-md">
            {showUserInfo && (
              <div className="flex items-baseline justify-end">
                <span className="mr-2 text-xs text-gray-500 dark:text-gray-400">{formattedTime}</span>
                <span className="font-medium text-sm">You</span>
              </div>
            )}
            <div className="bg-primary-100 dark:bg-primary-900/30 rounded-2xl rounded-tr-none py-2 px-3 inline-block ml-auto shadow-sm">
              <p className="text-sm whitespace-pre-wrap">{message.content}</p>
            </div>
          </div>
        </div>
        {showUserInfo && (
          <UserAvatar username={message.user.displayName} size="small" />
        )}
      </div>
    );
  }
  
  return (
    <div className="flex items-start space-x-3">
      {showUserInfo ? (
        <UserAvatar username={message.user.displayName} size="small" />
      ) : (
        <div className="w-8 h-8 flex-shrink-0"></div> // Placeholder for alignment
      )}
      <div className="flex-1 space-y-2">
        {showUserInfo && (
          <div className="flex items-baseline">
            <span className="font-medium text-sm">{message.user.displayName}</span>
            <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">{formattedTime}</span>
          </div>
        )}
        <div className="bg-white dark:bg-gray-800 rounded-2xl rounded-tl-none py-2 px-3 inline-block shadow-sm">
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        </div>
      </div>
    </div>
  );
}
