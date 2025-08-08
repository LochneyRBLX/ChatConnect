import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Edit2, MessageCircle, Check } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { USER_STATUS, UserStatus } from "@shared/schema";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

// Status indicators
const statusIndicators: Record<UserStatus, { color: string; label: string }> = {
  online: { color: "bg-green-500", label: "Online" },
  away: { color: "bg-yellow-500", label: "Away" },
  busy: { color: "bg-red-500", label: "Busy" },
  offline: { color: "bg-gray-500", label: "Offline" },
};

export default function StatusSelector() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [status, setStatus] = useState<UserStatus>((user?.status as UserStatus) || "online");
  const [statusMessage, setStatusMessage] = useState<string>(user?.statusMessage || "");
  const [isEditingMessage, setIsEditingMessage] = useState(false);

  const updateStatusMutation = useMutation({
    mutationFn: async (data: { status?: UserStatus; statusMessage?: string }) => {
      const res = await apiRequest("PATCH", "/api/user/status", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      toast({
        title: "Status updated",
        description: "Your status has been updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update status",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleStatusChange = (newStatus: UserStatus) => {
    setStatus(newStatus);
    updateStatusMutation.mutate({ status: newStatus });
  };

  const handleStatusMessageSave = () => {
    updateStatusMutation.mutate({ statusMessage });
    setIsEditingMessage(false);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="flex items-center gap-2 h-8 px-2">
            <span className={`h-3 w-3 rounded-full ${statusIndicators[status]?.color || 'bg-green-500'}`} />
            <span className="text-sm font-medium">{statusIndicators[status]?.label || 'Online'}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {Object.entries(USER_STATUS).map(([key, value]) => (
            <DropdownMenuItem 
              key={value} 
              className="flex items-center gap-2"
              onClick={() => handleStatusChange(value as UserStatus)}
            >
              <span className={`h-3 w-3 rounded-full ${statusIndicators[value as UserStatus]?.color || 'bg-green-500'}`} />
              <span>{statusIndicators[value as UserStatus]?.label || value}</span>
              {status === value && <Check className="h-4 w-4 ml-auto" />}
            </DropdownMenuItem>
          ))}
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem 
            className="flex items-center gap-2"
            onClick={() => setIsEditingMessage(true)}
          >
            <MessageCircle className="h-4 w-4" />
            <span>Set status message</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={isEditingMessage} onOpenChange={setIsEditingMessage}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Set status message</DialogTitle>
          </DialogHeader>
          <div className="flex items-center space-x-2 py-4">
            <div className="grid flex-1 gap-2">
              <Input
                value={statusMessage}
                onChange={(e) => setStatusMessage(e.target.value)}
                placeholder="What's on your mind?"
                className="col-span-3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setIsEditingMessage(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleStatusMessageSave}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}