import { useState, useRef } from "react";
import { Upload, CheckCircle2, XCircle, Loader2, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";

interface IDUploadProps {
  label: string;
  file: File | null;
  onFileSelect: (file: File | null) => void;
  brandColor: string;
}

export function IDUpload({ label, file, onFileSelect, brandColor }: IDUploadProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Validate file type
    if (!selectedFile.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }

    // Validate file size (max 10MB)
    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error("File size must be less than 10MB");
      return;
    }

    setUploading(true);
    try {
      // Create preview
      const reader = new FileReader();
      reader.onload = (event) => {
        setPreview(event.target?.result as string);
      };
      reader.readAsDataURL(selectedFile);

      onFileSelect(selectedFile);
      toast.success(`${label} selected`);
    } catch (error) {
      toast.error(`Failed to load ${label}`);
      console.error(error);
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setPreview(null);
    onFileSelect(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div>
      <label className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-1.5 block">
        <ImageIcon className="h-4 w-4" style={{ color: brandColor }} />
        {label} <span style={{ color: brandColor }}>*</span>
      </label>

      {!file && !preview ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="w-full rounded-xl border-2 border-dashed bg-gray-50 px-6 py-8 text-center cursor-pointer hover:bg-gray-100 transition-all"
          style={{ borderColor: brandColor + "40" }}
        >
          <div
            className="mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-3"
            style={{ backgroundColor: brandColor + "15" }}
          >
            {uploading ? (
              <Loader2 className="h-8 w-8 animate-spin" style={{ color: brandColor }} />
            ) : (
              <Upload className="h-8 w-8" style={{ color: brandColor }} />
            )}
          </div>
          <p className="text-sm font-semibold text-gray-900 mb-1">
            Click to upload {label}
          </p>
          <p className="text-xs text-gray-500">
            JPG, PNG, WebP or HEIC (max 10MB)
          </p>
        </div>
      ) : (
        <div className="relative rounded-xl border-2 overflow-hidden" style={{ borderColor: brandColor }}>
          <img
            src={preview!}
            alt={label}
            className="w-full h-48 object-cover"
          />
          <div className="absolute top-2 right-2 flex gap-2">
            <div className="bg-green-500 text-white px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 shadow-lg">
              <CheckCircle2 className="h-3 w-3" />
              Uploaded
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleRemove();
              }}
              className="bg-red-500 hover:bg-red-600 text-white p-2 rounded-full transition-all shadow-lg"
            >
              <XCircle className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
