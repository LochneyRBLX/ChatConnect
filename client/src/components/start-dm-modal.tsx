import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { User } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search, X } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/queryClient";
import UserAvatar from "@/components/user-avatar";

interface StartDmModalProps {
  onClose: () => void;
  onSuccess: (userId: number) => void;
}

export default function StartDmModal({ onClose, onSuccess }: StartDmModalProps) {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  
  // Fetch users for the search results
  const {
    data: users = [],
    isLoading
  } = useQuery<Omit<User, "password">[]>({
    queryKey: ["/api/users"],
  });
  
  const startDmMutation = useMutation({
    mutationFn: async (userId: number) => {
      const res = await apiRequest("POST", `/api/direct-messages/start`, { receiverId: userId });
      return await res.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Success",
        description: "Direct message conversation started",
      });
      onSuccess(data.userId);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  const filteredUsers = users.filter(u => 
    currentUser && u.id !== currentUser.id && 
    (searchQuery === "" || 
      u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.displayName.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );
  
  const handleStartDM = () => {
    if (selectedUserId !== null) {
      startDmMutation.mutate(selectedUserId);
    }
  };
  
  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Start a conversation</DialogTitle>
          <DialogDescription>
            Send a direct message to another user
          </DialogDescription>
        </DialogHeader>
        
        <div className="relative mt-2">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search users..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <div className="max-h-60 overflow-y-auto mt-2">
          {isLoading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-4 text-sm text-muted-foreground">
              No users found
            </div>
          ) : (
            <div className="space-y-1">
              {filteredUsers.map(user => (
                <div
                  key={user.id}
                  className={`
                    flex items-center space-x-3 px-3 py-2 rounded-md cursor-pointer
                    ${selectedUserId === user.id ? 
                      'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400' : 
                      'hover:bg-gray-100 dark:hover:bg-gray-800/50'}
                  `}
                  onClick={() => setSelectedUserId(user.id)}
                >
                  <div className="relative">
                    <UserAvatar username={user.displayName} size="small" />
                    <div className={`absolute bottom-0 right-0 w-2 h-2 ${
                      user.status?.toLowerCase() === 'online' ? 'status-online' :
                      user.status?.toLowerCase() === 'away' ? 'status-away' :
                      user.status?.toLowerCase() === 'busy' ? 'status-busy' :
                      'status-offline'
                    } rounded-full border-2 border-white dark:border-gray-800`}></div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{user.displayName}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      @{user.username}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <DialogFooter className="flex justify-between mt-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleStartDM}
            disabled={selectedUserId === null || startDmMutation.isPending}
          >
            {startDmMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Start Conversation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}