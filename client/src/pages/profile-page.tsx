import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useProfileUpdate } from "@/hooks/use-profile";
import { Redirect, Link } from "wouter";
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
import { ArrowLeft, Loader2, Upload } from "lucide-react";
import UserAvatar from "@/components/user-avatar";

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
  const [avatarPreview, setAvatarPreview] = useState<string | null>(user?.avatarUrl || null);

  // Redirect if not logged in
  if (!isLoading && !user) {
    return <Redirect to="/auth" />;
  }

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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container max-w-2xl py-10">
      <div className="mb-6">
        <Link href="/">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
        </Link>
        <h1 className="text-3xl font-bold mb-2">Edit Profile</h1>
        <p className="text-muted-foreground">
          Update your profile information and appearance
        </p>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile Picture</CardTitle>
            <CardDescription>
              Upload or enter a URL for your profile picture
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <div className="relative">
              <UserAvatar 
                username={user?.displayName || ""} 
                avatarUrl={avatarPreview} 
                size="large" 
              />
            </div>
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
                      // You can display an error toast here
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
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>
              Customize how others see you on ChillZone
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                >
                  {(profileMutation.isPending || avatarMutation.isPending) && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Save Changes
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}