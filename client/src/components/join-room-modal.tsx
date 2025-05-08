import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@/hooks/use-toast";
import { z } from "zod";
import { useState } from "react";
import { Room } from "@shared/schema";
import { Loader2 } from "lucide-react";

interface JoinRoomModalProps {
  onClose: () => void;
  onSuccess: (roomId: number) => void;
}

// Join room schema
const joinRoomSchema = z.object({
  inviteCode: z.string().min(3, "Please enter a valid invite code or link"),
});

type JoinRoomData = z.infer<typeof joinRoomSchema>;

export default function JoinRoomModal({ onClose, onSuccess }: JoinRoomModalProps) {
  const [roomPreview, setRoomPreview] = useState<Room | null>(null);
  const [inviteCode, setInviteCode] = useState("");
  const [isValidatingCode, setIsValidatingCode] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<JoinRoomData>({
    resolver: zodResolver(joinRoomSchema),
    defaultValues: {
      inviteCode: "",
    },
  });

  // Extract invite code from input (handle both raw codes and full links)
  const extractInviteCode = (input: string): string => {
    // Remove whitespace
    input = input.trim();
    
    // Check if it's a URL
    if (input.includes('/')) {
      // Try to parse URL
      try {
        const url = new URL(input);
        // Check if it's an invite link
        if (url.pathname.includes('/invite/')) {
          const parts = url.pathname.split('/');
          return parts[parts.length - 1];
        } else {
          // If not an invite link, just try to get the last path segment
          const parts = url.pathname.split('/');
          return parts[parts.length - 1];
        }
      } catch (e) {
        // Not a valid URL, try to extract from path-like string
        const parts = input.split('/');
        return parts[parts.length - 1];
      }
    }
    
    // Otherwise just return the raw code
    return input;
  };

  const validateInviteCode = async (input: string) => {
    const code = extractInviteCode(input);
    if (code.length < 3) return;
    
    setIsValidatingCode(true);
    try {
      const response = await fetch(`/api/invite/${code}`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const roomData = await response.json();
        setRoomPreview(roomData);
      } else {
        setRoomPreview(null);
      }
    } catch (error) {
      console.error("Error validating invite code:", error);
      setRoomPreview(null);
    } finally {
      setIsValidatingCode(false);
    }
  };

  const joinRoomMutation = useMutation({
    mutationFn: async (code: string) => {
      const res = await apiRequest("POST", `/api/invite/${code}/join`, {});
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/rooms"] });
      toast({
        title: "Room joined",
        description: "You've successfully joined the room.",
      });
      onSuccess(data.roomId);
    },
    onError: (error: Error) => {
      toast({
        title: "Error joining room",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: JoinRoomData) => {
    const code = extractInviteCode(data.inviteCode);
    joinRoomMutation.mutate(code);
  };

  // Debounce the validation
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInviteCode(value);
    
    // Clear the preview when input changes
    if (!value) {
      setRoomPreview(null);
      return;
    }
    
    // Debounce validation
    const timeoutId = setTimeout(() => {
      validateInviteCode(value);
    }, 500);
    
    return () => clearTimeout(timeoutId);
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Join Room</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4 py-2">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Enter a room code or paste an invite link to join a room.
            </p>
            
            <div className="space-y-2">
              <Label htmlFor="inviteCode">Room Code or Invite Link</Label>
              <Input
                id="inviteCode"
                placeholder="E.g., ABC123 or https://chatrooms.com/r/ABC123"
                {...register("inviteCode")}
                value={inviteCode}
                onChange={handleInputChange}
              />
              {errors.inviteCode && (
                <p className="text-sm text-red-500">{errors.inviteCode.message}</p>
              )}
            </div>
            
            {/* Room preview */}
            {isValidatingCode && (
              <div className="flex items-center justify-center p-4">
                <Loader2 className="h-5 w-5 animate-spin text-primary mr-2" />
                <span>Validating code...</span>
              </div>
            )}
            
            {roomPreview && (
              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <h3 className="font-medium mb-2">{roomPreview.name}</h3>
                {roomPreview.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    {roomPreview.description}
                  </p>
                )}
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Privacy: {roomPreview.isPrivate ? "Private" : "Public"}
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={joinRoomMutation.isPending || !inviteCode}
            >
              {joinRoomMutation.isPending ? "Joining..." : "Join Room"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
