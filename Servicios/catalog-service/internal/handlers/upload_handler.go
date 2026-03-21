package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/logger"
	"github.com/tu-org/VentaVasosEcommerce/Servicios/shared/response"
)

type UploadHandler struct {
	minioClient *minio.Client
	bucketName  string
	publicURL   string
}

func NewUploadHandler() (*UploadHandler, error) {
	endpoint := getEnvOrDefault("MINIO_ENDPOINT", "localhost:9000")
	accessKey := getEnvOrDefault("MINIO_ACCESS_KEY", "minioadmin")
	secretKey := getEnvOrDefault("MINIO_SECRET_KEY", "minioadmin")
	bucketName := getEnvOrDefault("MINIO_BUCKET", "vasos-images")
	useSSL := getEnvOrDefault("MINIO_USE_SSL", "false") == "true"
	publicURL := getEnvOrDefault("MINIO_PUBLIC_URL", fmt.Sprintf("http://%s", endpoint))

	client, err := minio.New(endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(accessKey, secretKey, ""),
		Secure: useSSL,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to create MinIO client: %w", err)
	}

	ctx := context.Background()
	exists, err := client.BucketExists(ctx, bucketName)
	if err != nil {
		logger.Error("Error checking bucket:", err)
	}

	if !exists {
		err = client.MakeBucket(ctx, bucketName, minio.MakeBucketOptions{})
		if err != nil {
			logger.Error("Error creating bucket:", err)
		} else {
			policy := fmt.Sprintf(`{
				"Version": "2012-10-17",
				"Statement": [{
					"Effect": "Allow",
					"Principal": {"AWS": ["*"]},
					"Action": ["s3:GetObject"],
					"Resource": ["arn:aws:s3:::%s/*"]
				}]
			}`, bucketName)
			err = client.SetBucketPolicy(ctx, bucketName, policy)
			if err != nil {
				logger.Error("Error setting bucket policy:", err)
			}
		}
	}

	return &UploadHandler{
		minioClient: client,
		bucketName:  bucketName,
		publicURL:   publicURL,
	}, nil
}

func (h *UploadHandler) UploadImage(w http.ResponseWriter, r *http.Request) {
	err := r.ParseMultipartForm(10 << 20)
	if err != nil {
		response.BadRequest(w, "File too large or invalid form data")
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		response.BadRequest(w, "No file provided")
		return
	}
	defer file.Close()

	contentType := header.Header.Get("Content-Type")
	if !isValidImageType(contentType) {
		response.BadRequest(w, "Invalid file type. Allowed: JPEG, PNG, WebP, GIF")
		return
	}

	folder := r.FormValue("folder")
	if folder == "" {
		folder = "uploads"
	}
	folder = sanitizePath(folder)

	ext := filepath.Ext(header.Filename)
	if ext == "" {
		ext = getExtensionFromMime(contentType)
	}

	filename := fmt.Sprintf("%s/%d_%s%s",
		folder,
		time.Now().UnixNano(),
		generateRandomString(8),
		ext,
	)

	ctx := context.Background()
	_, err = h.minioClient.PutObject(ctx, h.bucketName, filename, file, header.Size, minio.PutObjectOptions{
		ContentType: contentType,
	})
	if err != nil {
		logger.Error("Failed to upload to MinIO:", err)
		response.InternalError(w, "Failed to upload image")
		return
	}

	imageURL := fmt.Sprintf("%s/%s/%s", h.publicURL, h.bucketName, filename)

	result := map[string]interface{}{
		"url":      imageURL,
		"filename": filename,
		"size":     header.Size,
		"mimetype": contentType,
	}

	response.Success(w, result)
}

func (h *UploadHandler) DeleteImage(w http.ResponseWriter, r *http.Request) {
	var req struct {
		URL string `json:"url"`
	}

	if err := decodeJSON(r, &req); err != nil {
		response.BadRequest(w, "Invalid request body")
		return
	}

	objectName := extractObjectName(req.URL, h.publicURL, h.bucketName)
	if objectName == "" {
		response.BadRequest(w, "Invalid image URL")
		return
	}

	ctx := context.Background()
	err := h.minioClient.RemoveObject(ctx, h.bucketName, objectName, minio.RemoveObjectOptions{})
	if err != nil {
		logger.Error("Failed to delete from MinIO:", err)
		response.InternalError(w, "Failed to delete image")
		return
	}

	response.Success(w, map[string]string{"message": "Image deleted successfully"})
}

func isValidImageType(contentType string) bool {
	validTypes := []string{
		"image/jpeg",
		"image/png",
		"image/webp",
		"image/gif",
	}
	for _, t := range validTypes {
		if contentType == t {
			return true
		}
	}
	return false
}

func getExtensionFromMime(mime string) string {
	switch mime {
	case "image/jpeg":
		return ".jpg"
	case "image/png":
		return ".png"
	case "image/webp":
		return ".webp"
	case "image/gif":
		return ".gif"
	default:
		return ".jpg"
	}
}

func sanitizePath(path string) string {
	path = strings.ReplaceAll(path, "..", "")
	path = strings.ReplaceAll(path, "//", "/")
	path = strings.Trim(path, "/")
	return path
}

func generateRandomString(n int) string {
	const letters = "abcdefghijklmnopqrstuvwxyz0123456789"
	b := make([]byte, n)
	for i := range b {
		b[i] = letters[time.Now().UnixNano()%int64(len(letters))]
		time.Sleep(time.Nanosecond)
	}
	return string(b)
}

func extractObjectName(url, publicURL, bucket string) string {
	prefix := fmt.Sprintf("%s/%s/", publicURL, bucket)
	if strings.HasPrefix(url, prefix) {
		return strings.TrimPrefix(url, prefix)
	}
	return ""
}

func decodeJSON(r *http.Request, v interface{}) error {
	return json.NewDecoder(r.Body).Decode(v)
}

func getEnvOrDefault(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
