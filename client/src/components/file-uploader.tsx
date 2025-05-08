import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { Paperclip, X, File, Image, Film, FileText, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface FileUploaderProps {
  onFileUploaded: (attachmentId: number) => void;
}

export default function FileUploader({ onFileUploaded }: FileUploaderProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      // Simulate upload progress for demonstration
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          const next = prev + 5;
          if (next >= 100) {
            clearInterval(progressInterval);
            return 100;
          }
          return next;
        });
      }, 100);

      try {
        const res = await apiRequest("POST", "/api/attachments", formData);
        clearInterval(progressInterval);
        setUploadProgress(100);
        
        // Debug upload response
        const json = await res.json();
        console.log("File upload response:", json);
        
        // Add enhanced logging to check the URL is correct
        if (json && json.fileUrl) {
          // Verify URL is properly formed
          const baseUrl = window.location.origin;
          const absoluteUrl = json.fileUrl.startsWith('http') 
            ? json.fileUrl 
            : baseUrl + (json.fileUrl.startsWith('/') ? '' : '/') + json.fileUrl;
            
          console.log("File should be accessible at:", absoluteUrl);
          
          // Pre-load the image to verify it loads
          if (json.fileType && json.fileType.startsWith('image/')) {
            const img = document.createElement('img');
            img.onload = () => console.log("Image pre-loaded successfully:", absoluteUrl);
            img.onerror = () => console.error("Image pre-load failed:", absoluteUrl);
            img.src = absoluteUrl;
          }
        }
        
        return json;
      } catch (error) {
        clearInterval(progressInterval);
        console.error("File upload error:", error);
        throw error;
      }
    },
    onSuccess: (data) => {
      toast({
        title: "File uploaded",
        description: "Your file has been uploaded successfully.",
      });
      onFileUploaded(data.id);
      // Reset after a short delay to show 100% completion
      setTimeout(() => {
        setSelectedFile(null);
        setPreviewUrl(null);
        setUploadProgress(0);
      }, 500);
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
      setUploadProgress(0);
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      
      // Create a preview URL for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setPreviewUrl(e.target?.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        setPreviewUrl(null);
      }
      
      // Auto-upload for better UX
      const formData = new FormData();
      formData.append("file", file);
      uploadMutation.mutate(file);
    }
  };

  const handleUpload = () => {
    if (selectedFile) {
      uploadMutation.mutate(selectedFile);
    }
  };

  const handleCancel = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const triggerFileSelect = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Get appropriate icon based on file type
  const getFileIcon = (file: File) => {
    const type = file.type.split("/")[0];
    switch (type) {
      case "image":
        return <Image className="h-5 w-5" />;
      case "video":
        return <Film className="h-5 w-5" />;
      case "text":
      case "application":
        if (file.type.includes("pdf")) {
          return <FileText className="h-5 w-5" />;
        }
        return <File className="h-5 w-5" />;
      default:
        return <Package className="h-5 w-5" />;
    }
  };

  return (
    <div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        className="hidden"
        accept="image/*,video/*,application/pdf,text/plain"
      />

      {!selectedFile ? (
        <Button 
          type="button" 
          variant="ghost" 
          size="icon" 
          onClick={triggerFileSelect}
          className="h-8 w-8 rounded-full"
        >
          <Paperclip className="h-5 w-5" />
          <span className="sr-only">Attach file</span>
        </Button>
      ) : uploadMutation.isPending ? (
        <div className="flex items-center space-x-2 p-2">
          <div className="w-full max-w-xs">
            {previewUrl && selectedFile?.type.startsWith('image/') && (
              <div className="mb-2 relative">
                <img 
                  src={previewUrl} 
                  alt="Preview" 
                  className="h-20 w-auto rounded-md object-cover"
                />
                <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center">
                  <div className="text-white font-semibold text-sm">Uploading...</div>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between mb-1 text-xs">
              <span className="font-medium truncate max-w-[150px]">
                {selectedFile.name}
              </span>
              <span>{uploadProgress}%</span>
            </div>
            <Progress value={uploadProgress} className="h-2" />
          </div>
        </div>
      ) : (
        <div className="flex items-center space-x-2 p-2">
          <div className="flex items-center space-x-2 p-2 border rounded-md bg-gray-50 dark:bg-gray-800">
            {previewUrl && selectedFile?.type.startsWith('image/') ? (
              <img 
                src={previewUrl} 
                alt="Preview" 
                className="h-8 w-8 rounded-md object-cover"
              />
            ) : (
              getFileIcon(selectedFile)
            )}
            <span className="text-sm truncate max-w-[100px]">
              {selectedFile.name}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleCancel}
              className="h-5 w-5 rounded-full ml-1"
            >
              <X className="h-3 w-3" />
              <span className="sr-only">Remove</span>
            </Button>
          </div>
          <Button 
            type="button" 
            size="sm" 
            onClick={handleUpload}
            className="h-8 px-2"
          >
            Upload
          </Button>
        </div>
      )}
    </div>
  );
}