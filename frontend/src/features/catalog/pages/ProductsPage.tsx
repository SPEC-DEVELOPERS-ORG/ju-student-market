import '../catalog.css'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getProducts } from '../api'
import type {
  Product,
  ProductCondition,
  ProductSort,
} from '../types'

const PAGE_SIZE = 12

function formatPrice(priceMinor: string, currency: string) {
  const amount = Number(priceMinor) / 100

  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount)
}

function formatCondition(condition: ProductCondition) {
  return condition.replaceAll('_', ' ')
}

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [search, setSearch] = useState('')
  const [condition, setCondition] = useState('')
  const [sort, setSort] = useState<ProductSort>('newest')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadProducts() {
      setLoading(true)
      setError('')

      try {
        const result = await getProducts({
          q: search.trim() || undefined,
          condition: condition
            ? condition as ProductCondition
            : undefined,
          sort,
          page,
          limit: PAGE_SIZE,
        })

        if (!active) return

        setProducts(result.items)
        setTotal(result.total)
      } catch (err) {
        if (!active) return

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load products. Please try again.',
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadProducts()

    return () => {
      active = false
    }
  }, [search, condition, sort, page])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  function updateSearch(value: string) {
    setSearch(value)
    setPage(1)
  }

  function updateCondition(value: string) {
    setCondition(value)
    setPage(1)
  }

  function updateSort(value: ProductSort) {
    setSort(value)
    setPage(1)
  }

  return (
    <main className="catalog-page">
      <header className="catalog-header">
        <div>
          <p className="catalog-eyebrow">JU STUDENT MARKET</p>
          <h1>Browse products</h1>
          <p className="catalog-description">
            Discover products listed by fellow university students.
          </p>
        </div>

        <Link className="catalog-primary-link" to="/sell">
          Sell a product
        </Link>
      </header>

      <section className="catalog-toolbar" aria-label="Product filters">
        <label className="catalog-search">
          <span>Search products</span>
          <input
            type="search"
            value={search}
            onChange={(event) => updateSearch(event.target.value)}
            placeholder="Search by product name..."
          />
        </label>

        <label>
          <span>Condition</span>
          <select
            value={condition}
            onChange={(event) => updateCondition(event.target.value)}
          >
            <option value="">All conditions</option>
            <option value="NEW">New</option>
            <option value="LIKE_NEW">Like new</option>
            <option value="GOOD">Good</option>
            <option value="FAIR">Fair</option>
            <option value="POOR">Poor</option>
          </select>
        </label>

        <label>
          <span>Sort by</span>
          <select
            value={sort}
            onChange={(event) =>
              updateSort(event.target.value as ProductSort)
            }
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </label>
      </section>

      <div className="catalog-results-heading">
        <h2>Available products</h2>
        {!loading && <span>{total} products</span>}
      </div>

      {loading && (
        <p className="catalog-feedback" role="status">
          Loading products...
        </p>
      )}

      {!loading && error && (
        <div className="catalog-feedback catalog-error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setPage((current) => current)}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="catalog-empty">
          <h3>No products found</h3>
          <p>Try another search or change your filters.</p>
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <>
          <section className="catalog-grid" aria-label="Products">
            {products.map((product) => (
              <article className="catalog-product-card" key={product.id}>
                <div className="catalog-product-placeholder">
                  <span>{product.category.name}</span>
                </div>

                <div className="catalog-product-content">
                  <p className="catalog-product-category">
                    {product.category.name}
                  </p>

                  <h3>
                    <Link to={`/products/${product.id}`}>
                      {product.title}
                    </Link>
                  </h3>

                  <p className="catalog-product-price">
                    {formatPrice(product.priceMinor, product.currency)}
                  </p>

                  <div className="catalog-product-meta">
                    <span>{formatCondition(product.condition)}</span>
                    <span>{product.campus.name}</span>
                  </div>
                </div>
              </article>
            ))}
          </section>

          <nav className="catalog-pagination" aria-label="Product pages">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </nav>
        </>
      )}
    </main>
  )
}
