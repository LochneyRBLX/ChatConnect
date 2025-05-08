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
        // The fourth parameter 'true' is causing an error as apiRequest only accepts 3 params
        // Modify the call to match the correct signature
        const res = await apiRequest("POST", "/api/attachments", formData);
        clearInterval(progressInterval);
        setUploadProgress(100);
        return await res.json();
      } catch (error) {
        clearInterval(progressInterval);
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
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUpload = () => {
    if (selectedFile) {
      uploadMutation.mutate(selectedFile);
    }
  };

  const handleCancel = () => {
    setSelectedFile(null);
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
            {getFileIcon(selectedFile)}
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