import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  GitCompare,
  X,
  Star,
  PackageCheck,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import ProductComparison from '../components/ProductComparison';
import ConfirmationModal from '../components/ConfirmationModal';
import SafeImage from '../components/SafeImage';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { formatINR, formatDateTime } from '../utils/formatters';

export default function ShoppingPage() {
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState({ items: [] });
  const [subtotal, setSubtotal] = useState(0);
  const [orders, setOrders] = useState([]);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [brand, setBrand] = useState('All');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('rating');

  const [compareList, setCompareList] = useState([]);
  const [showCompare, setShowCompare] = useState(false);
  const [detailProduct, setDetailProduct] = useState(null);
  const [pendingCartAdd, setPendingCartAdd] = useState(null);
  const [showCartDrawer, setShowCartDrawer] = useState(false);
  const [activeTab, setActiveTab] = useState('catalogue'); // 'catalogue' | 'orders'

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const { addToast } = useToast();
  const { fetchCounts } = useAuth();
  const navigate = useNavigate();

  const loadProducts = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/products', {
        params: {
          search: search || undefined,
          category: category !== 'All' ? category : undefined,
          brand: brand !== 'All' ? brand : undefined,
          maxPrice: maxPrice || undefined,
          sort,
        },
      });
      setProducts(res.data.data.products || []);
      setBrands(res.data.data.brands || []);
      setCategories(res.data.data.categories || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [search, category, brand, maxPrice, sort]);

  const loadCartAndOrders = useCallback(async () => {
    try {
      const [cartRes, ordRes] = await Promise.all([api.get('/cart'), api.get('/cart/orders')]);
      setCart(cartRes.data.data.cart || { items: [] });
      setSubtotal(cartRes.data.data.subtotal || 0);
      setOrders(ordRes.data.data.orders || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    loadCartAndOrders();
  }, [loadCartAndOrders]);

  const confirmAddToCart = async () => {
    if (!pendingCartAdd) return;
    setBusy(true);
    try {
      const res = await api.post('/cart/items', { productId: pendingCartAdd._id, quantity: 1 });
      setCart(res.data.data.cart);
      setSubtotal(res.data.data.subtotal);
      addToast({
        title: 'Added to Cart',
        message: `${pendingCartAdd.name} added to your shopping cart`,
        type: 'success',
      });
      setPendingCartAdd(null);
    } catch (err) {
      addToast({ title: 'Cart Error', message: err.response?.data?.message || 'Failed', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleQtyChange = async (itemId, newQty) => {
    if (newQty < 1) return;
    try {
      const res = await api.patch(`/cart/items/${itemId}`, { quantity: newQty });
      setCart(res.data.data.cart);
      setSubtotal(res.data.data.subtotal);
    } catch (err) {
      addToast({ title: 'Update Failed', message: err.response?.data?.message || 'Error', type: 'error' });
    }
  };

  const handleRemoveItem = async (itemId) => {
    try {
      const res = await api.delete(`/cart/items/${itemId}`);
      setCart(res.data.data.cart);
      setSubtotal(res.data.data.subtotal);
    } catch (err) {
      addToast({ title: 'Remove Failed', message: err.response?.data?.message || 'Error', type: 'error' });
    }
  };

  const handleCheckout = async () => {
    setBusy(true);
    try {
      await api.post('/cart/checkout');
      await fetchCounts();
      setShowCartDrawer(false);
      addToast({
        title: 'Order Approval Requested',
        message: 'Review and authorize payment in Approval Center.',
        type: 'warning',
      });
      navigate('/approvals');
    } catch (err) {
      addToast({ title: 'Checkout Failed', message: err.response?.data?.message || 'Error', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const toggleCompare = (product) => {
    setCompareList((prev) => {
      const exists = prev.some((p) => p._id === product._id);
      if (exists) return prev.filter((p) => p._id !== product._id);
      if (prev.length >= 3) {
        addToast({ title: 'Compare Limit', message: 'Compare up to 3 products at once', type: 'info' });
        return prev;
      }
      return [...prev, product];
    });
  };

  const itemCount = cart.items?.reduce((s, i) => s + i.quantity, 0) || 0;

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="os-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('catalogue')}
            className={`rounded-full px-4 py-1.5 text-xs font-medium border ${
              activeTab === 'catalogue'
                ? 'border-[#5B67F1] bg-[#5B67F1]/10 text-[#5B67F1]'
                : 'border-[#E8EDF4] bg-white text-[#64748B]'
            }`}
          >
            Product Catalogue
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`rounded-full px-4 py-1.5 text-xs font-medium border ${
              activeTab === 'orders'
                ? 'border-[#5B67F1] bg-[#5B67F1]/10 text-[#5B67F1]'
                : 'border-[#E8EDF4] bg-white text-[#64748B]'
            }`}
          >
            Orders ({orders.length})
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          {compareList.length > 0 && (
            <button onClick={() => setShowCompare((v) => !v)} className="os-btn-secondary text-xs">
              <GitCompare className="h-3.5 w-3.5 text-[#5B67F1]" />
              Compare ({compareList.length})
            </button>
          )}
          <button onClick={() => setShowCartDrawer(true)} className="os-btn-primary text-xs">
            <ShoppingCart className="h-3.5 w-3.5" />
            Cart ({itemCount}) • {formatINR(subtotal)}
          </button>
        </div>
      </div>

      {showCompare && compareList.length > 0 && (
        <ProductComparison
          products={compareList}
          actionLabel="Add to Cart"
          onSelectAction={(p) => setPendingCartAdd(p)}
        />
      )}

      {activeTab === 'orders' ? (
        orders.length === 0 ? (
          <EmptyState
            icon={PackageCheck}
            title="No orders placed yet"
            description="Add items to your cart and authorize checkout through the Approval Center to create a verified order."
          />
        ) : (
          <div className="space-y-3">
            {orders.map((ord) => (
              <div key={ord._id} className="os-card p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#172033]">{ord.orderNumber}</span>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                      {ord.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">
                    {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] mt-1">
                    Payment Ref: {ord.paymentTransactionId} • {formatDateTime(ord.createdAt)}
                  </p>
                </div>
                <p className="text-lg font-semibold text-[#172033]">{formatINR(ord.totalAmount)}</p>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Category & Filters Sidebar */}
          <aside className="lg:col-span-3 os-card p-5 space-y-5">
            <div>
              <label className="micro-label block mb-2">Search Products</label>
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-[#94A3B8] absolute left-3 top-3" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Laptop, phone, Sony..."
                  className="os-input pl-8 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="micro-label block mb-2">Category</label>
              <div className="space-y-1">
                {['All', ...categories].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`w-full text-left rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                      category === cat
                        ? 'bg-[#5B67F1]/10 text-[#5B67F1]'
                        : 'text-[#475569] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="micro-label block mb-2">Brand</label>
              <select value={brand} onChange={(e) => setBrand(e.target.value)} className="os-input text-xs">
                <option value="All">All Brands</option>
                {brands.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="micro-label block mb-2">Max Price (INR)</label>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="e.g. 80000"
                className="os-input text-xs"
              />
            </div>

            <div>
              <label className="micro-label block mb-2">Sort By</label>
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="os-input text-xs">
                <option value="rating">Top Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {loading ? (
              <LoadingState rows={6} label="Loading products..." />
            ) : error ? (
              <ErrorState message={error} onRetry={loadProducts} />
            ) : products.length === 0 ? (
              <EmptyState title="No products matched" description="Try clearing or adjusting your price and brand filters." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {products.map((p) => (
                  <ProductCard
                    key={p._id}
                    product={p}
                    onViewDetails={setDetailProduct}
                    onAddToCart={setPendingCartAdd}
                    onToggleCompare={toggleCompare}
                    isCompared={compareList.some((c) => c._id === p._id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Product Detail Modal */}
      {detailProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[#E8EDF4] bg-white overflow-hidden shadow-xl">
            <div className="grid grid-cols-1 sm:grid-cols-2">
              <div className="h-64 sm:h-auto bg-[#F8FAFC]">
                <SafeImage src={detailProduct.image} alt={detailProduct.name} className="h-full w-full object-cover" />
              </div>
              <div className="p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5B67F1]">
                      {detailProduct.brand} • {detailProduct.category}
                    </span>
                    <button onClick={() => setDetailProduct(null)} className="text-[#94A3B8] hover:text-[#172033]">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <h3 className="mt-1.5 text-lg font-semibold text-[#172033]">{detailProduct.name}</h3>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[#64748B]">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span>{detailProduct.rating} ({detailProduct.reviewsCount} reviews)</span>
                    <span>• {detailProduct.stock} in stock</span>
                  </div>
                  <p className="mt-3 text-xs text-[#475569] leading-relaxed">{detailProduct.description}</p>

                  <div className="mt-4 space-y-1 text-xs text-[#475569] bg-[#F8FAFC] p-3 rounded-xl border border-[#E8EDF4]">
                    {detailProduct.specifications?.processor && <p><strong>Processor:</strong> {detailProduct.specifications.processor}</p>}
                    {detailProduct.specifications?.ram && <p><strong>RAM:</strong> {detailProduct.specifications.ram}</p>}
                    {detailProduct.specifications?.storage && <p><strong>Storage:</strong> {detailProduct.specifications.storage}</p>}
                    {detailProduct.specifications?.display && <p><strong>Display:</strong> {detailProduct.specifications.display}</p>}
                    {detailProduct.specifications?.battery && <p><strong>Battery:</strong> {detailProduct.specifications.battery}</p>}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between pt-3 border-t border-[#F1F5F9]">
                  <div>
                    <p className="text-xl font-semibold text-[#172033]">{formatINR(detailProduct.price)}</p>
                  </div>
                  <button
                    onClick={() => {
                      setPendingCartAdd(detailProduct);
                      setDetailProduct(null);
                    }}
                    className="os-btn-primary text-xs"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    Add to Cart
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      {showCartDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-[#172033]/35 backdrop-blur-xs" onClick={() => setShowCartDrawer(false)} />
          <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between">
            <div className="px-5 h-16 border-b border-[#E8EDF4] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#172033]">Shopping Cart ({itemCount})</h3>
              <button onClick={() => setShowCartDrawer(false)} className="text-[#64748B] hover:text-[#172033]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {!cart.items?.length ? (
                <p className="text-xs text-[#64748B] text-center py-12">Your cart is empty.</p>
              ) : (
                cart.items.map((item) => (
                  <div key={item._id} className="rounded-xl border border-[#E8EDF4] p-3 flex items-center gap-3">
                    <SafeImage src={item.image} alt={item.name} className="h-14 w-14 rounded-lg object-cover shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#172033] truncate">{item.name}</p>
                      <p className="text-xs text-[#5B67F1] font-medium mt-0.5">{formatINR(item.price)}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          onClick={() => handleQtyChange(item._id, item.quantity - 1)}
                          className="h-6 w-6 rounded-md border border-[#E8EDF4] flex items-center justify-center"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-xs font-medium">{item.quantity}</span>
                        <button
                          onClick={() => handleQtyChange(item._id, item.quantity + 1)}
                          className="h-6 w-6 rounded-md border border-[#E8EDF4] flex items-center justify-center"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveItem(item._id)}
                      className="text-[#94A3B8] hover:text-red-600 p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="p-5 border-t border-[#E8EDF4] bg-[#F8FAFC] space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#64748B]">Subtotal</span>
                <span className="font-semibold text-[#172033]">{formatINR(subtotal)}</span>
              </div>
              <button
                onClick={handleCheckout}
                disabled={!cart.items?.length || busy}
                className="os-btn-accent w-full text-xs"
              >
                {busy ? 'Preparing...' : 'Prepare Order & Request Payment Approval'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmationModal
        open={Boolean(pendingCartAdd)}
        title="Confirm Add to Cart"
        description={
          pendingCartAdd
            ? `Add "${pendingCartAdd.name}" (${formatINR(pendingCartAdd.price)}) to your MongoDB shopping cart?`
            : ''
        }
        confirmLabel="Add to Cart"
        loading={busy}
        onConfirm={confirmAddToCart}
        onCancel={() => setPendingCartAdd(null)}
      />
    </div>
  );
}
