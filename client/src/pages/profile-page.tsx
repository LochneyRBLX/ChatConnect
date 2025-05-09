import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useProfileUpdate } from "@/hooks/use-profile";
import { Redirect, Link, useParams } from "wouter";
import { ProfileUpdateData } from "@/hooks/use-profile";
import { USER_STATUS, THEME_OPTIONS } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  theme: z.string().optional(),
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
      if (!userId || isOwnProfile) return user;
      const res = await fetch(`/api/users/${userId}`);
      if (!res.ok) throw new Error('Failed to load user profile');
      return await res.json();
    },
    enabled: !!user && !!userId
  });
  
  // Use the appropriate user data
  const displayedUser = isOwnProfile ? user : profileUser;
  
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
      theme: user?.theme || "DEFAULT",
      avatarUrl: user?.avatarUrl || "",
    },
  });

  // Submit handler for the form
  const onSubmit = (values: ProfileFormValues) => {
    const profileData: ProfileUpdateData = {
      displayName: values.displayName,
      status: values.status as any,
      statusMessage: values.statusMessage || undefined,
      theme: values.theme as any,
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
      <div className="container max-w-2xl py-10">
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
    <div className="container max-w-2xl py-10 overflow-y-auto max-h-screen">
      <div className="mb-6">
        <Link href="/">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
        </Link>
        {isOwnProfile ? (
          <>
            <h1 className="text-3xl font-bold mb-2">Your Profile</h1>
            <p className="text-muted-foreground">
              View and update your profile information
            </p>
            <div className="mt-4 inline-block">
              <Button 
                className="gap-2"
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
            </div>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold mb-2">{displayedUser?.displayName || 'User'}'s Profile</h1>
            <div className="flex space-x-3 mt-4">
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
          </>
        )}
      </div>

      <div className="grid gap-6 pb-10">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>
              {isOwnProfile ? 'Your profile information' : `${displayedUser?.displayName || 'User'}'s profile information`}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4 max-h-[calc(100vh-300px)] overflow-y-auto">
            <div className="relative">
              <UserAvatar 
                username={displayedUser?.displayName || ""} 
                avatarUrl={displayedUser?.avatarUrl} 
                size="large" 
              />
            </div>
            
            {!isOwnProfile ? (
              // User info display for others' profiles
              <div className="w-full">
                <div className="flex flex-col items-center mb-4">
                  <h2 className="text-xl font-medium mb-1">{displayedUser?.displayName}</h2>
                  <p className="text-sm text-muted-foreground">@{displayedUser?.username}</p>
                </div>
                
                <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
                  <div className="flex items-center gap-2 mb-3">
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
                </div>
              </div>
            ) : isEditMode ? (
              // Avatar upload UI for editing
              <div className="w-full space-y-4">
                {/* File Upload */}
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg p-6 text-center cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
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
                  <label htmlFor="avatar-upload" className="flex flex-col items-center gap-2">
                    <Upload className="h-8 w-8 text-gray-400" />
                    <span className="text-sm font-medium">Click to upload an image</span>
                    <span className="text-xs text-gray-500">(JPG, PNG, GIF up to 5MB)</span>
                  </label>
                </div>
                
                {/* OR divider */}
                <div className="relative flex items-center justify-center">
                  <div className="border-t border-gray-300 dark:border-gray-700 w-full"></div>
                  <span className="bg-background px-2 text-xs text-gray-500 absolute">or enter URL</span>
                </div>
                
                {/* URL Input */}
                <Input
                  placeholder="Enter image URL"
                  value={form.watch("avatarUrl") || ""}
                  onChange={handleAvatarUrlChange}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Enter a direct link to an image (.jpg, .png, .gif)
                </p>
              </div>
            ) : (
              // Own profile view mode
              <div className="w-full">
                <div className="flex flex-col items-center mb-4">
                  <h2 className="text-xl font-medium mb-1">{displayedUser?.displayName}</h2>
                  <p className="text-sm text-muted-foreground">@{displayedUser?.username}</p>
                </div>
                
                <div className="mt-2 flex justify-center">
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
              </div>
            )}
          </CardContent>
        </Card>

        {isOwnProfile && (
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                {isEditMode ? "Customize how others see you on ChillZone" : "Your profile information"}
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
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value={USER_STATUS.ONLINE}>Online</SelectItem>
                              <SelectItem value={USER_STATUS.AWAY}>Away</SelectItem>
                              <SelectItem value={USER_STATUS.BUSY}>Busy</SelectItem>
                              <SelectItem value={USER_STATUS.OFFLINE}>Offline</SelectItem>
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
                              placeholder="What are you up to?"
                              {...field}
                              value={field.value || ""}
                              className="resize-none"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="theme"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Theme Preference</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select theme" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value={THEME_OPTIONS.DEFAULT}>Default</SelectItem>
                              <SelectItem value={THEME_OPTIONS.DARK}>Dark</SelectItem>
                              <SelectItem value={THEME_OPTIONS.LIGHT}>Light</SelectItem>
                              <SelectItem value={THEME_OPTIONS.BLUE}>Blue</SelectItem>
                              <SelectItem value={THEME_OPTIONS.PURPLE}>Purple</SelectItem>
                              <SelectItem value={THEME_OPTIONS.GREEN}>Green</SelectItem>
                              <SelectItem value={THEME_OPTIONS.ORANGE}>Orange</SelectItem>
                              <SelectItem value={THEME_OPTIONS.RED}>Red</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button 
                      type="submit" 
                      className="w-full"
                      disabled={profileMutation.isPending || avatarMutation.isPending}
                      onClick={() => {
                        // After saving, switch to view mode
                        if (!profileMutation.isPending && !avatarMutation.isPending) {
                          setTimeout(() => setIsEditMode(false), 300);
                        }
                      }}
                    >
                      {(profileMutation.isPending || avatarMutation.isPending) && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Save Changes
                    </Button>
                  </form>
                </Form>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground mb-1">Username</h3>
                      <p className="text-base">@{displayedUser?.username}</p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground mb-1">Display Name</h3>
                      <p className="text-base">{displayedUser?.displayName}</p>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-1">Status</h3>
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${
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
                  
                  {displayedUser?.statusMessage && (
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground mb-1">Status Message</h3>
                      <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-md">
                        <p className="text-sm italic">"{displayedUser.statusMessage}"</p>
                      </div>
                    </div>
                  )}
                  
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-1">Theme Preference</h3>
                    <p className="capitalize">{displayedUser?.theme?.toLowerCase().replace('_', ' ')}</p>
                  </div>
                  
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
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}