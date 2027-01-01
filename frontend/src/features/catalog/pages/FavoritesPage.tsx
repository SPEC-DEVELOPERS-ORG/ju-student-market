
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getFavorites, removeFavorite } from '../api'
import { useSession } from '../../../shared/session'
import type { Favorite } from '../types'
import '../catalog.css'

export function FavoritesPage() {
  const { session } = useSession()

  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removingId, setRemovingId] = useState('')

  const loadFavorites = useCallback(async () => {
    if (!session?.token) {
      setError('Please sign in to view your favorites.')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    try {
      const result = await getFavorites(session.token)
      setFavorites(result)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your favorites.',
      )
    } finally {
      setLoading(false)
    }
  }, [session?.token])

  useEffect(() => {
    void loadFavorites()
  }, [loadFavorites])

  async function handleRemove(productId: string) {
    if (!session?.token) {
      setError('Please sign in to manage your favorites.')
      return
    }

    setRemovingId(productId)
    setError('')

    try {
      await removeFavorite(productId, session.token)

      setFavorites((current) =>
        current.filter((favorite) => favorite.productId !== productId),
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to remove this favorite.',
      )
    } finally {
      setRemovingId('')
    }
  }

  return (
    <main className="catalog-page">
      <header className="catalog-header">
        <div>
          <p className="catalog-eyebrow">YOUR COLLECTION</p>
          <h1>Favorites</h1>
          <p className="catalog-description">
            Products you have saved for later.
          </p>
        </div>

        <Link className="catalog-primary-link" to="/products">
          Browse products
        </Link>
      </header>

      {error && (
        <div className="catalog-error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => void loadFavorites()}>
            Try again
          </button>
        </div>
      )}

      {loading && <p role="status">Loading favorites...</p>}

      {!loading && !error && favorites.length === 0 && (
        <div className="catalog-empty">
          <h2>No favorites yet</h2>
          <p>Save products you are interested in and find them here.</p>
          <Link to="/products">Explore products</Link>
        </div>
      )}

      {!loading && favorites.length > 0 && (
        <div className="catalog-grid">
          {favorites.map((favorite) => {
            const product = favorite.product

            return (
              <article className="catalog-card" key={favorite.productId}>
                <div className="catalog-card-content">
                  <p className="catalog-eyebrow">
                    {product.category?.name ?? 'Product'}
                  </p>

                  <h2>
                    <Link to={`/products/${product.id}`}>
                      {product.title}
                    </Link>
                  </h2>

                  <p className="catalog-card-price">
                    {new Intl.NumberFormat(undefined, {
                      style: 'currency',
                      currency: product.currency,
                    }).format(Number(product.priceMinor) / 100)}
                  </p>

                  <p className="catalog-card-meta">
                    {product.condition.replaceAll('_', ' ')}
                  </p>

                  <button
                    type="button"
                    disabled={removingId === favorite.productId}
                    onClick={() => void handleRemove(favorite.productId)}
                  >
                    {removingId === favorite.productId
                      ? 'Removing...'
                      : 'Remove favorite'}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </main>
  )
}
