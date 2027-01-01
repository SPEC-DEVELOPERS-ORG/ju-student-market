
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createProduct, uploadProductImage, uploadProductVideo } from '../api'
import { useSession } from '../../../shared/session'
import type { ProductCondition } from '../types'
import '../catalog.css'

export function SellPage() {
  const { session } = useSession()
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [campusId, setCampusId] = useState('')
  const [condition, setCondition] = useState<ProductCondition>('GOOD')
  const [images, setImages] = useState<FileList | null>(null)
  const [video, setVideo] = useState<File | null>(null)
  const [duration, setDuration] = useState('30')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setFeedback('')

    if (!session?.token) {
      setError('Please sign in before creating a listing.')
      return
    }

    const amount = Number(price)

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid price greater than zero.')
      return
    }

    if (!categoryId.trim() || !campusId.trim()) {
      setError('Category ID and campus ID are required.')
      return
    }

    if (video && (!Number.isInteger(Number(duration)) || Number(duration) < 1 || Number(duration) > 60)) {
      setError('The primary video duration must be between 1 and 60 seconds.')
      return
    }

    setLoading(true)

    try {
      const product = await createProduct(
        {
          title: title.trim(),
          description: description.trim(),
          priceMinor: String(Math.round(amount * 100)),
          categoryId: categoryId.trim(),
          campusId: campusId.trim(),
          condition,
        },
        session.token,
      )

      if (images) {
        for (const image of Array.from(images)) {
          await uploadProductImage(product.id, image, session.token)
        }
      }

      if (video) {
        await uploadProductVideo(
          product.id,
          video,
          'PRIMARY',
          Number(duration),
          session.token,
        )
      }

      setFeedback('Your draft listing was created successfully.')
      navigate('/my-listings', {
        state: { message: 'Draft listing created successfully.' },
      })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to create your listing.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="catalog-page">
      <p><Link to="/products">← Back to products</Link></p>

      <header className="catalog-header">
        <div>
          <p className="catalog-eyebrow">SELL ON JU STUDENT MARKET</p>
          <h1>Create a listing</h1>
          <p className="catalog-description">
            Provide accurate details about the product you want to sell.
          </p>
        </div>
      </header>

      <form className="catalog-form" onSubmit={handleSubmit}>
        <label>
          Product title
          <input
            required
            maxLength={120}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Enter product name"
          />
        </label>

        <label>
          Description
          <textarea
            required
            maxLength={5000}
            rows={5}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Describe your product"
          />
        </label>

        <label>
          Price
          <input
            required
            type="number"
            min="0.01"
            step="0.01"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            placeholder="Enter price"
          />
        </label>

        <label>
          Category ID
          <input
            required
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            placeholder="Enter category ID"
          />
        </label>

        <label>
          Campus ID
          <input
            required
            value={campusId}
            onChange={(event) => setCampusId(event.target.value)}
            placeholder="Enter campus ID"
          />
        </label>

        <label>
          Product condition
          <select
            value={condition}
            onChange={(event) =>
              setCondition(event.target.value as ProductCondition)
            }
          >
            <option value="NEW">New</option>
            <option value="LIKE_NEW">Like new</option>
            <option value="GOOD">Good</option>
            <option value="FAIR">Fair</option>
            <option value="POOR">Poor</option>
          </select>
        </label>

        <label>
          Product images
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(event) => setImages(event.target.files)}
          />
        </label>

        <label>
          Primary product video
          <input
            type="file"
            accept="video/mp4,video/webm"
            onChange={(event) =>
              setVideo(event.target.files?.[0] ?? null)
            }
          />
        </label>

        {video && (
          <label>
            Video duration in seconds
            <input
              type="number"
              min="1"
              max="60"
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
            />
          </label>
        )}

        {error && <p className="catalog-error" role="alert">{error}</p>}
        {feedback && <p role="status">{feedback}</p>}

        <button
          className="catalog-primary-button"
          type="submit"
          disabled={loading}
        >
          {loading ? 'Creating listing...' : 'Create draft listing'}
        </button>
      </form>
    </main>
  )
}
