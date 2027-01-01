
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  addFavorite,
  createVideoRequest,
  getFavorites,
  getProducts,
  getProductImages,
  getProductVideos,
  removeFavorite,
} from '../api'
import { useSession } from '../../../shared/session'
import type {
  Product,
  ProductImage,
  ProductVideo,
} from '../types'
import '../catalog.css'

export function ProductDetailsPage() {
  const { productId } = useParams()
  const { session } = useSession()

  const [product, setProduct] = useState<Product | null>(null)
  const [images, setImages] = useState<ProductImage[]>([])
  const [videos, setVideos] = useState<ProductVideo[]>([])
  const [isFavorite, setIsFavorite] = useState(false)
  const [message, setMessage] = useState('')
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function load() {
      if (!productId) {
        setError('Product ID is missing.')
        setLoading(false)
        return
      }

      try {
        const result = await getProducts({ page: 1, limit: 100 })
        const found = result.items.find((item) => item.id === productId)

        if (!found) {
          throw new Error('Product not found.')
        }

        const [productImages, productVideos] = await Promise.all([
          getProductImages(productId),
          getProductVideos(productId),
        ])

        let favorite = false

        if (session?.token) {
          try {
            const favorites = await getFavorites(session.token)
            favorite = favorites.some(
              (item) => item.productId === productId,
            )
          } catch {
            favorite = false
          }
        }

        if (!active) return

        setProduct(found)
        setImages(productImages)
        setVideos(productVideos)
        setIsFavorite(favorite)
      } catch (err) {
        if (!active) return

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load product details.',
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [productId, session?.token])

  async function toggleFavorite() {
    if (!session?.token || !productId) {
      setFeedback('Please sign in to save favorites.')
      return
    }

    setBusy(true)
    setFeedback('')

    try {
      if (isFavorite) {
        await removeFavorite(productId, session.token)
        setIsFavorite(false)
      } else {
        await addFavorite(productId, session.token)
        setIsFavorite(true)
      }
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Favorite update failed.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function requestVideo() {
    if (!session?.token || !productId) {
      setFeedback('Please sign in to request a video.')
      return
    }

    setBusy(true)
    setFeedback('')

    try {
      await createVideoRequest(
        productId,
        session.token,
        message.trim() || undefined,
      )
      setMessage('')
      setFeedback('Your additional video request has been submitted.')
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Unable to submit request.',
      )
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return <main className="catalog-page"><p role="status">Loading product...</p></main>
  }

  if (error || !product) {
    return (
      <main className="catalog-page">
        <div className="catalog-feedback catalog-error" role="alert">
          {error || 'Product not found.'}
          <p><Link to="/products">Back to products</Link></p>
        </div>
      </main>
    )
  }

  const price = new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: product.currency,
  }).format(Number(product.priceMinor) / 100)

  return (
    <main className="catalog-page">
      <p><Link to="/products">← Back to products</Link></p>

      <section className="catalog-detail">
        <div className="catalog-detail-media">
          {images.length > 0 ? (
            <div className="catalog-detail-images">
              {images.map((image) => (
                <img
                  key={image.id}
                  src={image.url}
                  alt={product.title}
                />
              ))}
            </div>
          ) : (
            <div className="catalog-product-placeholder">
              No product images available
            </div>
          )}

          {videos.map((video) => (
            <video
              key={video.id}
              controls
              preload="metadata"
              src={video.url}
            >
              Your browser does not support video playback.
            </video>
          ))}
        </div>

        <div className="catalog-detail-info">
          <p className="catalog-product-category">
            {product.category.name}
          </p>

          <h1>{product.title}</h1>

          <p className="catalog-detail-price">{price}</p>

          <p>{product.description}</p>

          <dl className="catalog-detail-list">
            <div>
              <dt>Condition</dt>
              <dd>{product.condition.replaceAll('_', ' ')}</dd>
            </div>
            <div>
              <dt>Campus</dt>
              <dd>{product.campus.name}</dd>
            </div>
          </dl>

          <button
            className="catalog-primary-button"
            type="button"
            disabled={busy}
            onClick={() => void toggleFavorite()}
          >
            {isFavorite ? 'Remove from favorites' : 'Save to favorites'}
          </button>

          <section className="catalog-video-request">
            <h2>Request an additional video</h2>
            <p>Ask the seller to provide another video of this product.</p>

            <label>
              Message (optional)
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="What would you like to see?"
              />
            </label>

            <button
              type="button"
              disabled={busy}
              onClick={() => void requestVideo()}
            >
              Submit video request
            </button>
          </section>

          {feedback && <p role="status">{feedback}</p>}
        </div>
      </section>
    </main>
  )
}
