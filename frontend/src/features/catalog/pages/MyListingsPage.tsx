
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { deleteProduct, getProducts } from '../api'
import { useSession } from '../../../shared/session'
import type { Product } from '../types'
import '../catalog.css'

export function MyListingsPage() {
  const { session } = useSession()
  const location = useLocation()

  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState(
    (location.state as { message?: string } | null)?.message ?? '',
  )

  async function loadListings() {
    setLoading(true)
    setError('')

    try {
      const result = await getProducts({ page: 1, limit: 100 })
      setProducts(result.items)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your listings.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadListings()
  }, [])

  async function handleDelete(productId: string) {
    if (!session?.token) {
      setError('Please sign in to manage your listings.')
      return
    }

    const confirmed = window.confirm(
      'Are you sure you want to delete this listing?',
    )

    if (!confirmed) return

    try {
      await deleteProduct(productId, session.token)
      setProducts((current) =>
        current.filter((product) => product.id !== productId),
      )
      setFeedback('Listing deleted successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete listing.',
      )
    }
  }

  return (
    <main className="catalog-page">
      <header className="catalog-header">
        <div>
          <p className="catalog-eyebrow">SELLER AREA</p>
          <h1>My listings</h1>
          <p className="catalog-description">
            View and manage your published product listings.
          </p>
        </div>

        <Link className="catalog-primary-link" to="/sell">
          Create listing
        </Link>
      </header>

      {feedback && <p role="status">{feedback}</p>}
      {error && <p className="catalog-error" role="alert">{error}</p>}

      {loading && <p role="status">Loading listings...</p>}

      {!loading && !error && products.length === 0 && (
        <div className="catalog-empty">
          <h3>No published listings</h3>
          <p>Your published products will appear here.</p>
          <Link to="/sell">Create your first listing</Link>
        </div>
      )}

      {!loading && products.length > 0 && (
        <div className="catalog-listing-table-wrapper">
          <table className="catalog-listing-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Price</th>
                <th>Condition</th>
                <th>Campus</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <Link to={`/products/${product.id}`}>
                      {product.title}
                    </Link>
                  </td>

                  <td>
                    {new Intl.NumberFormat(undefined, {
                      style: 'currency',
                      currency: product.currency,
                    }).format(Number(product.priceMinor) / 100)}
                  </td>

                  <td>{product.condition.replaceAll('_', ' ')}</td>
                  <td>{product.campus.name}</td>

                  <td>
                    <button
                      type="button"
                      onClick={() => void handleDelete(product.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
