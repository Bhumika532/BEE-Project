import React, { useState, useRef } from 'react';
import { X, Upload, Camera, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import contactService from '../api/contactService';

const API_SERVER = import.meta.env.VITE_API_BASE_URL
  ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, '')
  : 'http://localhost:5000';

export const AvatarUploadModal = ({ isOpen, onClose, contact, onAvatarUpdated }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  if (!isOpen || !contact) return null;

  const currentAvatarUrl = contact.avatar
    ? contact.avatar.startsWith('http')
      ? contact.avatar
      : `${API_SERVER}${contact.avatar}`
    : null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file (JPEG, PNG, WebP, GIF)');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be less than 2MB');
      return;
    }

    setError(null);
    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    try {
      setIsUploading(true);
      setError(null);
      setUploadProgress(10);

      await contactService.uploadAvatar(
        contact._id,
        selectedFile,
        (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percent);
          }
        }
      );

      setUploadProgress(100);
      setTimeout(() => {
        setIsUploading(false);
        setSelectedFile(null);
        setPreviewUrl(null);
        if (onAvatarUpdated) onAvatarUpdated();
        onClose();
      }, 500);
    } catch (err) {
      setIsUploading(false);
      setUploadProgress(0);
      setError(err.response?.data?.message || 'Failed to upload photo');
    }
  };

  const handleRemoveAvatar = async () => {
    try {
      setIsUploading(true);
      await contactService.removeAvatar(contact._id);
      setIsUploading(false);
      if (onAvatarUpdated) onAvatarUpdated();
      onClose();
    } catch (err) {
      setIsUploading(false);
      setError('Failed to remove photo');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200/80 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Contact Profile Picture
              </h3>
              <p className="text-xs text-slate-500">
                {contact.firstName} {contact.lastName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="py-6 space-y-5 text-center">
          {/* Avatar Preview */}
          <div className="relative mx-auto w-28 h-28 rounded-2xl overflow-hidden border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center shadow-inner group">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="New preview"
                className="w-full h-full object-cover"
              />
            ) : currentAvatarUrl ? (
              <img
                src={currentAvatarUrl}
                alt="Current profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-slate-400 text-center p-3">
                <Camera className="w-8 h-8 mx-auto mb-1 opacity-50" />
                <span className="text-[10px]">No photo set</span>
              </div>
            )}
          </div>

          {error && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-600 flex items-center justify-center space-x-1.5">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Upload Progress Bar */}
          {isUploading && (
            <div className="space-y-1.5 max-w-xs mx-auto">
              <div className="flex justify-between text-[11px] text-slate-600 font-semibold">
                <span>Uploading...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/80">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Action Buttons */}
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{selectedFile ? 'Change selection' : 'Choose image'}</span>
            </button>

            {currentAvatarUrl && !selectedFile && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                disabled={isUploading}
                className="inline-flex items-center space-x-1 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end space-x-2 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleUpload}
            disabled={!selectedFile || isUploading}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-xs transition"
          >
            {isUploading ? 'Saving...' : 'Save Picture'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AvatarUploadModal;
