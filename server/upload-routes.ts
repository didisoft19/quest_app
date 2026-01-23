import { Express, Request, Response } from "express";
import multer from "multer";
import sharp from "sharp";
import { storage } from "./storage";
import { uploadFile, deleteFile, generateFileKey, validateFile, isR2Configured } from "./r2";
import { apiRateLimiter, getClientIdentifier } from "./rate-limiter";

const uploadLimiter = (req: Request, res: Response, next: Function) => {
  const identifier = getClientIdentifier(req);
  const result = apiRateLimiter.isAllowed(identifier);
  if (!result.allowed) {
    return res.status(429).json({ error: "Too many requests" });
  }
  next();
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

async function compressImage(buffer: Buffer, mimeType: string): Promise<Buffer> {
  const image = sharp(buffer);
  const metadata = await image.metadata();
  
  const maxWidth = 1920;
  const maxHeight = 1080;
  
  let resized = image;
  if (metadata.width && metadata.width > maxWidth) {
    resized = resized.resize(maxWidth, undefined, { withoutEnlargement: true });
  }
  if (metadata.height && metadata.height > maxHeight) {
    resized = resized.resize(undefined, maxHeight, { withoutEnlargement: true });
  }
  
  if (mimeType === "image/png") {
    return resized.png({ quality: 85, compressionLevel: 9 }).toBuffer();
  } else if (mimeType === "image/webp") {
    return resized.webp({ quality: 85 }).toBuffer();
  } else {
    return resized.jpeg({ quality: 85, progressive: true }).toBuffer();
  }
}

export function registerUploadRoutes(app: Express) {
  app.get("/api/upload/status", (req, res) => {
    res.json({
      configured: isR2Configured(),
      maxFileSize: "10MB",
      allowedTypes: ["image/jpeg", "image/png", "image/gif", "image/webp"],
    });
  });

  app.post(
    "/api/upload",
    uploadLimiter,
    upload.single("file"),
    async (req: Request, res: Response) => {
      try {
        if (!isR2Configured()) {
          return res.status(503).json({ error: "File upload service not configured" });
        }

        if (!req.file) {
          return res.status(400).json({ error: "No file provided" });
        }

        const { userId, entityType, entityId, folder } = req.body;
        const { originalname, mimetype, buffer, size } = req.file;

        const validation = validateFile(mimetype, size);
        if (!validation.valid) {
          return res.status(400).json({ error: validation.error });
        }

        const compressedBuffer = await compressImage(buffer, mimetype);
        
        const key = generateFileKey(originalname, folder || "uploads");
        
        const result = await uploadFile(compressedBuffer, key, mimetype);

        const mediaRecord = await storage.createMedia({
          key: result.key,
          filename: originalname,
          mimeType: mimetype,
          size: result.size,
          url: result.url,
          userId: userId || null,
          entityType: entityType || null,
          entityId: entityId ? parseInt(entityId) : null,
        });

        res.status(201).json({
          id: mediaRecord.id,
          url: result.url,
          key: result.key,
          size: result.size,
        });
      } catch (error) {
        console.error("Upload error:", error);
        res.status(500).json({ error: "Failed to upload file" });
      }
    }
  );

  app.post(
    "/api/upload/multiple",
    uploadLimiter,
    upload.array("files", 10),
    async (req: Request, res: Response) => {
      try {
        if (!isR2Configured()) {
          return res.status(503).json({ error: "File upload service not configured" });
        }

        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) {
          return res.status(400).json({ error: "No files provided" });
        }

        const { userId, entityType, entityId, folder } = req.body;
        const results = [];

        for (const file of files) {
          const validation = validateFile(file.mimetype, file.size);
          if (!validation.valid) {
            continue;
          }

          const compressedBuffer = await compressImage(file.buffer, file.mimetype);
          const key = generateFileKey(file.originalname, folder || "uploads");
          const result = await uploadFile(compressedBuffer, key, file.mimetype);

          const mediaRecord = await storage.createMedia({
            key: result.key,
            filename: file.originalname,
            mimeType: file.mimetype,
            size: result.size,
            url: result.url,
            userId: userId || null,
            entityType: entityType || null,
            entityId: entityId ? parseInt(entityId) : null,
          });

          results.push({
            id: mediaRecord.id,
            url: result.url,
            key: result.key,
            size: result.size,
          });
        }

        res.status(201).json({ uploads: results });
      } catch (error) {
        console.error("Multiple upload error:", error);
        res.status(500).json({ error: "Failed to upload files" });
      }
    }
  );

  app.delete("/api/upload/:id", uploadLimiter, async (req: Request, res: Response) => {
    try {
      if (!isR2Configured()) {
        return res.status(503).json({ error: "File upload service not configured" });
      }

      const mediaId = parseInt(req.params.id);
      const { userId } = req.body;

      const media = await storage.getMedia(mediaId);
      if (!media) {
        return res.status(404).json({ error: "Media not found" });
      }

      if (media.userId && media.userId !== userId) {
        return res.status(403).json({ error: "Not authorized to delete this file" });
      }

      await deleteFile(media.key);
      await storage.deleteMedia(mediaId);

      res.json({ success: true });
    } catch (error) {
      console.error("Delete error:", error);
      res.status(500).json({ error: "Failed to delete file" });
    }
  });
}
