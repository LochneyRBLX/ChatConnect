import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useProfileUpdate } from "@/hooks/use-profile";
import { Redirect, Link, useParams } from "wouter";
import { ProfileUpdateData } from "@/hooks/use-profile";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ArrowLeft, Camera, Loader2, Upload, MessageSquare, UserPlus } from "lucide-react";
import UserAvatar from "@/components/user-avatar";
import { SiteHeader } from "@/components/theme-toggle";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const profileFormSchema = z.object({
  displayName: z
    .string()
    .min(2, { message: "Display name must be at least 2 characters." })
    .max(50, { message: "Display name must be less than 50 characters." }),
  status: z.string().optional(),
  statusMessage: z.string().max(100).optional().nullable(),
  aboutMe: z.string().max(500, { message: "About Me must be 500 characters or fewer." }).optional(),
  profileAccentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Choose a valid color."),
  friendsListPublic: z.boolean(),
  avatarUrl: z.string().optional().nullable(),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export default function ProfilePage() {
  const { user, isLoading } = useAuth();
  const { profileMutation, avatarMutation } = useProfileUpdate();
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const { toast } = useToast();
  
  // Get profile ID from URL params
  const params = useParams<{ id: string }>();
  const userId = params.id ? parseInt(params.id) : undefined;
  
  // Determine if we're viewing our own profile or someone else's
  const isOwnProfile = !userId || (user && userId === user.id);
  
  // Fetch profile data for the user (if viewing someone else's profile)
  const {
    data: profileUser,
    isLoading: isLoadingProfile,
    error: profileError
  } = useQuery({
    queryKey: ['/api/users', userId],
    queryFn: async () => {
      const profileId = userId || user?.id;
      if (!profileId) return user;
      const res = await fetch(`/api/users/${profileId}`);
      if (!res.ok) throw new Error('Failed to load user profile');
      return await res.json();
    },
    enabled: !!user
  });
  
  // Use the appropriate user data
  const displayedUser = profileUser || user;
  
  // Set avatar preview when user data changes
  useEffect(() => {
    if (displayedUser?.avatarUrl) {
      setAvatarPreview(displayedUser.avatarUrl);
    }
  }, [displayedUser]);

  // Redirect if not logged in
  if (!isLoading && !user) {
    return <Redirect to="/auth" />;
  }
  
  // Handle sending friend request
  const sendFriendRequest = async () => {
    if (!userId) return;
    
    try {
      const response = await apiRequest('POST', '/api/friends', { 
        friendId: userId 
      });
      
      if (response.ok) {
        toast({
          title: "Friend request sent",
          description: `Friend request sent to ${displayedUser?.displayName}`,
        });
      } else {
        const data = await response.json();
        toast({
          title: "Error",
          description: data.message || "Failed to send friend request",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error("Error sending friend request:", error);
      toast({
        title: "Error",
        description: "Failed to send friend request",
        variant: "destructive"
      });
    }
  };

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      displayName: user?.displayName || "",
      status: user?.status || "ONLINE",
      statusMessage: user?.statusMessage || "",
      aboutMe: (user as any)?.aboutMe || "",
      profileAccentColor: (user as any)?.profileAccentColor || "#337ab7",
      friendsListPublic: (user as any)?.friendsListPublic ?? true,
      avatarUrl: user?.avatarUrl || "",
    },
  });

  // Submit handler for the form
  const onSubmit = (values: ProfileFormValues) => {
    const profileData: ProfileUpdateData = {
      displayName: values.displayName,
      status: values.status as any,
      statusMessage: values.statusMessage || undefined,
      aboutMe: values.aboutMe || "",
      profileAccentColor: values.profileAccentColor,
      friendsListPublic: values.friendsListPublic,
    };

    profileMutation.mutate(profileData);

    // If the avatar URL has changed, update it separately
    if (avatarPreview && avatarPreview !== user?.avatarUrl) {
      avatarMutation.mutate({ avatarUrl: avatarPreview });
    }
  };

  // Handle avatar URL input
  const handleAvatarUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value;
    setAvatarPreview(url);
    form.setValue("avatarUrl", url);
  };

  if (isLoading || (userId && isLoadingProfile)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }
  
  // Handle user not found
  if (userId && !isOwnProfile && !profileUser) {
    return (
      <div className="mx-auto max-w-2xl bg-[#e7e7e7] px-4 py-10 dark:bg-[#17191d]">
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
          </Link>
          <h1 className="text-3xl font-bold mb-2">User Not Found</h1>
          <p className="text-muted-foreground">
            The user profile you're looking for could not be found.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#e7e7e7] text-[#333] dark:bg-[#17191d] dark:text-[#ddd]">
      <SiteHeader userName={user?.displayName} />
      <main className="mx-auto w-full max-w-[1180px] px-4 py-6">
      {/* Header section with back button */}
      <div className="mb-8">
        <Link href="/">
          <Button variant="ghost" className="mb-4 hover:bg-gray-100 dark:hover:bg-gray-800">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
        </Link>
        
        {/* Profile header with title and actions */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              {isOwnProfile ? "Your Profile" : `${displayedUser?.displayName || 'User'}'s Profile`}
            </h1>
            {isOwnProfile && (
              <p className="text-muted-foreground">
                View and update your profile information
              </p>
            )}
          </div>
          
          {isOwnProfile ? (
            <Button 
              className="gap-2 mt-4 md:mt-0"
              onClick={() => setIsEditMode(!isEditMode)}
            >
              {isEditMode ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 6l6 6-6 6"></path>
                  </svg>
                  View Profile
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                  </svg>
                  Edit Profile
                </>
              )}
            </Button>
          ) : (
            <div className="flex space-x-3 mt-4 md:mt-0">
              <Link href={`/dm/${userId}`}>
                <Button className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Send Message
                </Button>
              </Link>
              <Button variant="outline" onClick={sendFriendRequest} className="flex items-center gap-2">
                <UserPlus className="h-4 w-4" />
                Add Friend
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Main content area with two-column layout on desktop */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-6 pb-10">
        {/* Left column - Avatar and basic info */}
        <div className="md:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Profile</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center pb-6">
              <div className="relative mb-4">
                <UserAvatar 
                  username={displayedUser?.displayName || ""} 
                  avatarUrl={displayedUser?.avatarUrl || avatarPreview} 
                  size="large" 
                />
              </div>
              
              <div className="w-full text-center">
                <h2 className="text-xl font-medium mb-1">{displayedUser?.displayName}</h2>
                <p className="text-sm text-muted-foreground mb-3">@{displayedUser?.username}</p>
              
                <div className="flex items-center justify-center gap-2 mb-4">
                  <div className={`w-3 h-3 rounded-full ${
                    displayedUser?.status === 'ONLINE' ? 'bg-green-500' : 
                    displayedUser?.status === 'AWAY' ? 'bg-yellow-500' :
                    displayedUser?.status === 'BUSY' ? 'bg-red-500' : 'bg-gray-500'
                  }`}></div>
                  <span className="font-medium">{
                    displayedUser?.status === 'ONLINE' ? 'Online' : 
                    displayedUser?.status === 'AWAY' ? 'Away' :
                    displayedUser?.status === 'BUSY' ? 'Busy' : 'Offline'
                  }</span>
                </div>
                
                {displayedUser?.statusMessage && (
                  <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-md">
                    <p className="text-sm italic">"{displayedUser.statusMessage}"</p>
                  </div>
                )}
                
                {(displayedUser as any)?.aboutMe && (
                  <div className="mt-4 w-full border-t border-gray-200 pt-4 text-left dark:border-gray-700">
                    <h3 className="mb-2 text-sm font-bold">About Me</h3>
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">{(displayedUser as any).aboutMe}</p>
                  </div>
                )}

                {isOwnProfile && !isEditMode && (
                  <div className="mt-4">
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="text-xs"
                      onClick={() => setIsEditMode(true)}
                    >
                      <Camera className="h-3 w-3 mr-1" />
                      Change Avatar
                    </Button>
                  </div>
                )}
              </div>
              
              {isOwnProfile && isEditMode && (
                <div className="w-full space-y-4 mt-4 border-t dark:border-gray-700 pt-4">
                  <h3 className="text-sm font-medium text-center mb-2">Change Avatar</h3>
                  
                  {/* File Upload */}
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-none p-4 text-center cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <Input 
                      type="file" 
                      id="avatar-upload" 
                      className="hidden" 
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        
                        // Create form data
                        const formData = new FormData();
                        formData.append('file', file);
                        
                        try {
                          // Upload the file
                          const response = await fetch('/api/attachments', {
                            method: 'POST',
                            body: formData,
                            credentials: 'include'
                          });
                          
                          if (!response.ok) throw new Error('Failed to upload image');
                          
                          const data = await response.json();
                          const fileUrl = data.fileUrl;
                          
                          // Update avatar preview and form value
                          setAvatarPreview(fileUrl);
                          form.setValue("avatarUrl", fileUrl);
                        } catch (error) {
                          console.error("Error uploading avatar:", error);
                          toast({
                            title: "Error",
                            description: "Failed to upload avatar image",
                            variant: "destructive"
                          });
                        }
                      }}
                    />
                    <label htmlFor="avatar-upload" className="flex flex-col items-center gap-1">
                      <Upload className="h-6 w-6 text-gray-400" />
                      <span className="text-sm font-medium">Upload image</span>
                      <span className="text-xs text-gray-500">(JPG, PNG, GIF)</span>
                    </label>
                  </div>
                  
                  {/* OR divider */}
                  <div className="relative flex items-center justify-center">
                    <div className="border-t border-gray-300 dark:border-gray-700 w-full"></div>
                    <span className="bg-background px-2 text-xs text-gray-500 absolute">or</span>
                  </div>
                  
                  {/* URL Input */}
                  <Input
                    placeholder="Enter image URL"
                    value={form.watch("avatarUrl") || ""}
                    onChange={handleAvatarUrlChange}
                    className="w-full"
                  />
                  <p className="text-xs text-muted-foreground">
                    Enter a direct link to an image
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        
        {/* Right column - Profile details */}
        <div className="md:col-span-5">
          <Card>
            <CardHeader style={{ borderTop: `4px solid ${displayedUser?.profileAccentColor || "#337ab7"}` }}>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                {isOwnProfile ? (isEditMode ? "Customize how others see you" : "Your profile details") : `About ${displayedUser?.displayName || 'User'}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="max-h-[calc(100vh-300px)] overflow-y-auto">
              {isEditMode ? (
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 relative pb-4">
                    <FormField
                      control={form.control}
                      name="displayName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Display Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Your display name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Status</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select your status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="ONLINE">Online</SelectItem>
                              <SelectItem value="AWAY">Away</SelectItem>
                              <SelectItem value="BUSY">Busy</SelectItem>
                              <SelectItem value="OFFLINE">Offline</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="statusMessage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Status Message</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="What's on your mind?"
                              className="resize-none"
                              {...field}
                              value={field.value || ""}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="profileAccentColor"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Profile Accent Color</FormLabel>
                          <FormControl>
                            <div className="flex items-center gap-3">
                              <Input type="color" value={field.value || "#337ab7"} onChange={field.onChange} className="h-10 w-16 cursor-pointer p-1" aria-label="Choose profile accent color" />
                              <span className="text-sm text-muted-foreground">{field.value || "#337ab7"}</span>
                            </div>
                          </FormControl>
                          <p className="text-xs text-muted-foreground">This color changes your profile only, not the website theme.</p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="rounded border border-border p-3">
                      <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                        <input type="checkbox" className="h-4 w-4" {...form.register("friendsListPublic")} />
                        Show my friends list on my profile
                      </label>
                      <p className="mt-1 text-xs text-muted-foreground">Turn this off to hide your friends list from other users. You can still see it.</p>
                    </div>

                    <FormField
                      control={form.control}
                      name="aboutMe"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>About Me</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Tell people a little about yourself..."
                              className="min-h-28 resize-y"
                              maxLength={500}
                              {...field}
                              value={field.value || ""}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        disabled={profileMutation.isPending || avatarMutation.isPending}
                        className="w-full sm:w-auto"
                      >
                        {profileMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          "Save Changes"
                        )}
                      </Button>
                    </div>
                  </form>
                </Form>
              ) : (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-medium text-[#777] dark:text-[#aaa] mb-1">Username</h3>
                    <p>@{displayedUser?.username}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Display Name</h3>
                    <p>{displayedUser?.displayName}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Status</h3>
                    <div className="flex items-center gap-2">
                      <div className={`w-2.5 h-2.5 rounded-full ${
                        displayedUser?.status === 'ONLINE' ? 'bg-green-500' : 
                        displayedUser?.status === 'AWAY' ? 'bg-yellow-500' :
                        displayedUser?.status === 'BUSY' ? 'bg-red-500' : 'bg-gray-500'
                      }`}></div>
                      <span>{
                        displayedUser?.status === 'ONLINE' ? 'Online' : 
                        displayedUser?.status === 'AWAY' ? 'Away' :
                        displayedUser?.status === 'BUSY' ? 'Busy' : 'Offline'
                      }</span>
                    </div>
                  </div>
                  
                  {(displayedUser as any)?.lastActiveAt && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Recently Active</h3>
                      <p className="text-sm">{new Date((displayedUser as any).lastActiveAt).toLocaleString()}</p>
                    </div>
                  )}

                  <div>
                    <h3 className="mb-2 text-sm font-medium text-gray-500 dark:text-gray-400">Badges & Achievements</h3>
                    <div className="flex flex-wrap gap-2">
                      {(((displayedUser as any)?.badges || []) as Array<{id:string;name:string;description:string}>).map((badge) => (
                        <span key={badge.id} title={badge.description} className="rounded border px-2 py-1 text-xs font-semibold" style={{ borderColor: displayedUser?.profileAccentColor || "#337ab7" }}>
                          {badge.name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 text-sm font-medium text-gray-500 dark:text-gray-400">Friends</h3>
                    {(displayedUser as any)?.friendsHidden ? (
                      <p className="text-sm text-muted-foreground">This user's friends list is private.</p>
                    ) : Array.isArray((displayedUser as any)?.friends) ? (
                      <div className="flex flex-wrap gap-2">
                        {((displayedUser as any).friends as Array<{id:number;displayName:string}>).map((friend) => (
                          <Link key={friend.id} href={`/profile/${friend.id}`}>
                            <span className="cursor-pointer text-sm hover:underline" style={{ color: displayedUser?.profileAccentColor || "#337ab7" }}>{friend.displayName}</span>
                          </Link>
                        ))}
                        {((displayedUser as any).friends as unknown[]).length === 0 && <span className="text-sm text-muted-foreground">No friends to show yet.</span>}
                      </div>
                    ) : <p className="text-sm text-muted-foreground">Friends list unavailable.</p>}
                  </div>

                  {displayedUser?.statusMessage && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Status Message</h3>
                      <p className="italic">{displayedUser.statusMessage}</p>
                    </div>
                  )}
                  
                  {isOwnProfile && (
                    <div className="pt-4">
                      <Button 
                        variant="outline"
                        className="mt-4"
                        onClick={() => setIsEditMode(true)}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                        Edit Details
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      </main>
    </div>
  );
}