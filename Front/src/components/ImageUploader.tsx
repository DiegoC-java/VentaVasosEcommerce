'use client';

import { useState, useRef, useCallback } from 'react';
import { uploadImage, isValidImageType, UploadResult } from '@/lib/upload';

interface ImageUploaderProps {
  onUpload: (result: UploadResult) => void;
  onError?: (error: string) => void;
  folder?: string;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  className?: string;
  currentImage?: string;
}

export function ImageUploader({
  onUpload,
  onError,
  folder = 'products',
  maxWidth = 1920,
  maxHeight = 1080,
  quality = 0.9,
  className = '',
  currentImage,
}: ImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(currentImage || null);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!isValidImageType(file)) {
      onError?.('Tipo de archivo no válido. Use JPG, PNG, WebP o GIF.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      onError?.('La imagen no debe superar 10MB.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setIsUploading(true);
    setProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 10, 90));
      }, 200);

      const result = await uploadImage(file, { folder, maxWidth, maxHeight, quality });
      
      clearInterval(progressInterval);
      setProgress(100);
      
      setTimeout(() => {
        setIsUploading(false);
        setProgress(0);
        onUpload(result);
      }, 300);
    } catch (error) {
      setIsUploading(false);
      setProgress(0);
      setPreview(currentImage || null);
      onError?.(error instanceof Error ? error.message : 'Error al subir la imagen');
    }
  }, [folder, maxWidth, maxHeight, quality, onUpload, onError, currentImage]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFile(file);
    }
  }, [handleFile]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  }, [handleFile]);

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className={`image-uploader ${className}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleInputChange}
        className="hidden"
        aria-label="Seleccionar imagen"
      />
      
      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          upload-zone
          ${isDragging ? 'dragging' : ''}
          ${isUploading ? 'uploading' : ''}
          ${preview ? 'has-preview' : ''}
        `}
      >
        {preview ? (
          <div className="preview-container">
            <img src={preview} alt="Preview" className="preview-image" />
            {isUploading && (
              <div className="upload-overlay">
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
                <span className="progress-text">{progress}%</span>
              </div>
            )}
            {!isUploading && (
              <button
                type="button"
                onClick={handleRemove}
                className="remove-button"
                aria-label="Eliminar imagen"
              >
                ✕
              </button>
            )}
          </div>
        ) : (
          <div className="upload-placeholder">
            <svg className="upload-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="upload-text">
              {isDragging ? 'Suelta la imagen aquí' : 'Arrastra una imagen o haz clic para seleccionar'}
            </p>
            <p className="upload-hint">
              JPG, PNG, WebP o GIF. Máximo 10MB. Calidad HD.
            </p>
          </div>
        )}
      </div>

      <style jsx>{`
        .image-uploader {
          width: 100%;
        }

        .hidden {
          display: none;
        }

        .upload-zone {
          border: 2px dashed #d1d5db;
          border-radius: 12px;
          padding: 24px;
          text-align: center;
          cursor: pointer;
          transition: all 0.2s ease;
          background: #f9fafb;
          min-height: 200px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .upload-zone:hover {
          border-color: #3b82f6;
          background: #eff6ff;
        }

        .upload-zone.dragging {
          border-color: #3b82f6;
          background: #dbeafe;
          border-style: solid;
        }

        .upload-zone.uploading {
          pointer-events: none;
        }

        .upload-zone.has-preview {
          padding: 8px;
        }

        .upload-placeholder {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }

        .upload-icon {
          width: 48px;
          height: 48px;
          color: #9ca3af;
        }

        .upload-text {
          color: #374151;
          font-weight: 500;
          margin: 0;
        }

        .upload-hint {
          color: #9ca3af;
          font-size: 0.875rem;
          margin: 0;
        }

        .preview-container {
          position: relative;
          width: 100%;
          max-width: 400px;
        }

        .preview-image {
          width: 100%;
          height: auto;
          border-radius: 8px;
          display: block;
        }

        .upload-overlay {
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          border-radius: 8px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .progress-bar {
          width: 80%;
          height: 8px;
          background: rgba(255, 255, 255, 0.3);
          border-radius: 4px;
          overflow: hidden;
        }

        .progress-fill {
          height: 100%;
          background: #3b82f6;
          transition: width 0.2s ease;
        }

        .progress-text {
          color: white;
          font-weight: 600;
          font-size: 0.875rem;
        }

        .remove-button {
          position: absolute;
          top: 8px;
          right: 8px;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: rgba(0, 0, 0, 0.6);
          color: white;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          transition: background 0.2s;
        }

        .remove-button:hover {
          background: rgba(220, 38, 38, 0.9);
        }
      `}</style>
    </div>
  );
}
