
import multer from 'multer'
import { mkdirSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { ApiError } from '../../shared/http.js'

const uploadDirectory = path.resolve(
  process.cwd(),
  'uploads',
  'products',
)

mkdirSync(uploadDirectory, { recursive: true })

function createUploader(
  allowedTypes: string[],
  maxFileSize: number,
) {
  return multer({
    storage: multer.diskStorage({
      destination: (_req, _file, callback) => {
        callback(null, uploadDirectory)
      },

      filename: (_req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase()
        callback(null, `${randomUUID()}${extension}`)
      },
    }),

    limits: {
      fileSize: maxFileSize,
      files: 1,
    },

    fileFilter: (_req, file, callback) => {
      if (!allowedTypes.includes(file.mimetype)) {
        callback(
          new ApiError(
            400,
            'INVALID_FILE_TYPE',
            'Unsupported file format.',
          ),
        )
        return
      }

      callback(null, true)
    },
  })
}

export const productImageUpload = createUploader(
  ['image/jpeg', 'image/png', 'image/webp'],
  10 * 1024 * 1024,
)

export const productVideoUpload = createUploader(
  ['video/mp4', 'video/webm'],
  50 * 1024 * 1024,
)
