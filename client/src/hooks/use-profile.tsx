import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { UserStatus } from "@shared/schema";

export interface ProfileUpdateData {
  displayName: string;
  status?: UserStatus;
  statusMessage?: string;
  aboutMe?: string;
  profileAccentColor?: string;
  friendsListPublic?: boolean;
}

export interface AvatarUpdateData {
  avatarUrl: string;
}

export function useProfileUpdate() {
  const { toast } = useToast();

  const profileMutation = useMutation({
    mutationFn: async (data: ProfileUpdateData) => {
      const res = await apiRequest("PATCH", "/api/user/profile", data);
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["/api/user"], data);
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update profile",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const avatarMutation = useMutation({
    mutationFn: async (data: AvatarUpdateData) => {
      const res = await apiRequest("PATCH", "/api/user/avatar", data);
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["/api/user"], data);
      toast({
        title: "Avatar updated",
        description: "Your profile picture has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update avatar",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return { profileMutation, avatarMutation };
}