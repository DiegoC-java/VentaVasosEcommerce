'use client';

import { useState, useRef, useCallback } from 'react';
import { uploadImage, isValidImageType } from '@/lib/upload';

interface MultiImageUploaderProps {
  images: string[];
  onChange: (images: string[]) => void;
  onError?: (error: string) => void;
  maxImages?: number;
  folder?: string;
  className?: string;
}

export function MultiImageUploader({
  images,
  onChange,
  onError,
  maxImages = 5,
  folder = 'products',
  className = '',
}: MultiImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(async (files: FileList) => {
    const validFiles = Array.from(files).filter(isValidImageType);
    
    if (validFiles.length === 0) {
      onError?.('No se encontraron imágenes válidas');
      return;
    }

    const available = maxImages - images.length;
    if (available <= 0) {
      onError?.(`Máximo ${maxImages} imágenes permitidas`);
      return;
    }

    const filesToUpload = validFiles.slice(0, available);
    setIsUploading(true);
    
    const newImages = [...images];
    
    for (let i = 0; i < filesToUpload.length; i++) {
      setUploadingIndex(images.length + i);
      setProgress(0);
      
      try {
        const progressInterval = setInterval(() => {
          setProgress((prev) => Math.min(prev + 15, 90));
        }, 150);

        const result = await uploadImage(filesToUpload[i], { folder });
        
        clearInterval(progressInterval);
        setProgress(100);
        
        newImages.push(result.url);
      } catch (error) {
        onError?.(error instanceof Error ? error.message : 'Error al subir imagen');
      }
    }

    setIsUploading(false);
    setUploadingIndex(null);
    setProgress(0);
    onChange(newImages);
  }, [images, maxImages, folder, onChange, onError]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  }, [handleFiles]);

  const handleRemove = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    onChange(newImages);
  };

  const handleReorder = (fromIndex: number, toIndex: number) => {
    const newImages = [...images];
    const [moved] = newImages.splice(fromIndex, 1);
    newImages.splice(toIndex, 0, moved);
    onChange(newImages);
  };

  const moveUp = (index: number) => {
    if (index > 0) handleReorder(index, index - 1);
  };

  const moveDown = (index: number) => {
    if (index < images.length - 1) handleReorder(index, index + 1);
  };

  return (
    <div className={`multi-image-uploader ${className}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        onChange={handleInputChange}
        className="hidden"
        aria-label="Seleccionar imágenes"
      />

      <div className="images-grid">
        {images.map((url, index) => (
          <div key={url} className="image-item">
            <img src={url} alt={`Imagen ${index + 1}`} className="image-thumb" />
            {index === 0 && <span className="main-badge">Principal</span>}
            <div className="image-actions">
              <button
                type="button"
                onClick={() => moveUp(index)}
                disabled={index === 0}
                className="action-btn"
                title="Mover arriba"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => moveDown(index)}
                disabled={index === images.length - 1}
                className="action-btn"
                title="Mover abajo"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => handleRemove(index)}
                className="action-btn delete"
                title="Eliminar"
              >
                ✕
              </button>
            </div>
          </div>
        ))}

        {isUploading && uploadingIndex !== null && (
          <div className="image-item uploading">
            <div className="upload-progress">
              <div className="progress-circle">
                <svg viewBox="0 0 36 36">
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#e5e7eb"
                    strokeWidth="3"
                  />
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="3"
                    strokeDasharray={`${progress}, 100`}
                  />
                </svg>
                <span className="progress-value">{progress}%</span>
              </div>
            </div>
          </div>
        )}

        {images.length < maxImages && !isUploading && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            className="add-image-btn"
          >
            <span className="add-icon">+</span>
            <span className="add-text">Agregar</span>
          </button>
        )}
      </div>

      <p className="upload-info">
        {images.length} de {maxImages} imágenes • JPG, PNG, WebP o GIF • Máx 10MB c/u
      </p>

      <style jsx>{`
        .multi-image-uploader {
          width: 100%;
        }

        .hidden {
          display: none;
        }

        .images-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
          gap: 12px;
          margin-bottom: 12px;
        }

        .image-item {
          position: relative;
          aspect-ratio: 1;
          border-radius: 8px;
          overflow: hidden;
          background: #f3f4f6;
        }

        .image-thumb {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .main-badge {
          position: absolute;
          top: 4px;
          left: 4px;
          background: #3b82f6;
          color: white;
          font-size: 10px;
          padding: 2px 6px;
          border-radius: 4px;
          font-weight: 600;
        }

        .image-actions {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          background: linear-gradient(transparent, rgba(0,0,0,0.7));
          padding: 8px 4px 4px;
          display: flex;
          justify-content: center;
          gap: 4px;
          opacity: 0;
          transition: opacity 0.2s;
        }

        .image-item:hover .image-actions {
          opacity: 1;
        }

        .action-btn {
          width: 24px;
          height: 24px;
          border-radius: 4px;
          border: none;
          background: rgba(255, 255, 255, 0.9);
          color: #374151;
          cursor: pointer;
          font-size: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s;
        }

        .action-btn:hover {
          background: white;
          transform: scale(1.1);
        }

        .action-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          transform: none;
        }

        .action-btn.delete:hover {
          background: #fee2e2;
          color: #dc2626;
        }

        .image-item.uploading {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .upload-progress {
          text-align: center;
        }

        .progress-circle {
          position: relative;
          width: 60px;
          height: 60px;
        }

        .progress-circle svg {
          transform: rotate(-90deg);
          width: 100%;
          height: 100%;
        }

        .progress-value {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          font-size: 12px;
          font-weight: 600;
          color: #3b82f6;
        }

        .add-image-btn {
          aspect-ratio: 1;
          border: 2px dashed #d1d5db;
          border-radius: 8px;
          background: #f9fafb;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          transition: all 0.2s;
        }

        .add-image-btn:hover {
          border-color: #3b82f6;
          background: #eff6ff;
        }

        .add-icon {
          font-size: 24px;
          color: #9ca3af;
        }

        .add-text {
          font-size: 12px;
          color: #6b7280;
        }

        .upload-info {
          font-size: 12px;
          color: #9ca3af;
          margin: 0;
        }
      `}</style>
    </div>
  );
}
