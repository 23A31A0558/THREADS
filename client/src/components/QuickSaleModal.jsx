import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Zap,
  Search,
  MapPin,
  Plus,
  Minus,
  X,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  SlidersHorizontal,
  Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';

const createIdempotencyKey = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `qs-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const getStockBadge = (item) => {
  if (item.quantity <= 0) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-700 border border-red-200">
        Out of Stock
      </span>
    );
  }
  if (item.quantity <= (item.minimumStockLevel ?? 5)) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
        Low Stock
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCE4D8] text-[#4A553D] border border-[#C6D3BF]">
      In Stock
    </span>
  );
};

export default function QuickSaleModal({ isOpen, onClose, onSaleComplete, initialProduct = null }) {
  const [searchText, setSearchText] = useState('');
  const [showAttributeFilters, setShowAttributeFilters] = useState(false);
  const [attrFilters, setAttrFilters] = useState({
    companyName: '',
    productType: '',
    size: '',
    colour: '',
    clothingCategory: '',
  });
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantityInput, setQuantityInput] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);

  const searchInputRef = useRef(null);

  const fetchMatchingProducts = useCallback(async (qValue, filtersObj) => {
    setLoadingProducts(true);
    setSearchError('');
    try {
      const params = {
        limit: 25,
        sortBy: 'companyName',
        order: 'asc',
      };
      if (qValue && qValue.trim()) params.q = qValue.trim();
      if (filtersObj.companyName.trim()) params.companyName = filtersObj.companyName.trim();
      if (filtersObj.productType.trim()) params.productType = filtersObj.productType.trim();
      if (filtersObj.size.trim()) params.size = filtersObj.size.trim();
      if (filtersObj.colour.trim()) params.colour = filtersObj.colour.trim();
      if (filtersObj.clothingCategory.trim()) params.clothingCategory = filtersObj.clothingCategory.trim();

      const { data } = await api.get('/products', { params });
      setProducts(Array.isArray(data?.products) ? data.products : []);
    } catch (err) {
      setSearchError(err.response?.data?.message || 'Could not load products from inventory.');
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  // Reset modal state on open
  useEffect(() => {
    if (!isOpen) return;
    setSearchText('');
    setAttrFilters({
      companyName: '',
      productType: '',
      size: '',
      colour: '',
      clothingCategory: '',
    });
    setShowAttributeFilters(false);
    setSubmitError('');
    setSubmitting(false);
    setIdempotencyKey(createIdempotencyKey());

    if (initialProduct && initialProduct.quantity > 0) {
      setSelectedProduct(initialProduct);
      setQuantityInput('1');
    } else {
      setSelectedProduct(null);
      setQuantityInput('1');
    }
  }, [isOpen, initialProduct]);

  // Debounced search when modal is open and no product is locked in
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      fetchMatchingProducts(searchText, attrFilters);
    }, 180);
    return () => clearTimeout(timer);
  }, [isOpen, searchText, attrFilters, fetchMatchingProducts]);

  // Autofocus search box when returning to search view
  useEffect(() => {
    if (isOpen && !selectedProduct) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [isOpen, selectedProduct]);

  if (!isOpen) return null;

  const handleSelectVariant = (product) => {
    if (product.quantity <= 0) {
      toast.error('This product is out of stock and cannot be sold.');
      return;
    }
    setSelectedProduct(product);
    setQuantityInput('1');
    setSubmitError('');
    setIdempotencyKey(createIdempotencyKey());
  };

  const handleBackToSearch = () => {
    if (submitting) return;
    setSelectedProduct(null);
    setSubmitError('');
  };

  // Validate manual quantity entry strictly
  const rawTrimmed = String(quantityInput).trim();
  const isNumericInput = /^-?\d+$/.test(rawTrimmed);
  const parsedQty = isNumericInput ? parseInt(rawTrimmed, 10) : NaN;

  let quantityError = '';
  if (!selectedProduct) {
    quantityError = '';
  } else if (rawTrimmed === '') {
    quantityError = 'Please enter a quantity to sell.';
  } else if (!isNumericInput || Number.isNaN(parsedQty)) {
    quantityError = 'Quantity must be a whole number.';
  } else if (parsedQty <= 0) {
    quantityError = 'Quantity sold must be at least 1 (cannot be zero or negative).';
  } else if (parsedQty > selectedProduct.quantity) {
    quantityError = `Cannot sell ${parsedQty}. Only ${selectedProduct.quantity} available in stock.`;
  }

  const isQuantityValid = Boolean(selectedProduct) && !quantityError && parsedQty >= 1;
  const effectiveQty = isQuantityValid ? parsedQty : 0;
  const unitPrice = Number(selectedProduct?.price || 0);
  const totalAmount = unitPrice * effectiveQty;
  const expectedRemaining = selectedProduct
    ? isQuantityValid
      ? selectedProduct.quantity - parsedQty
      : selectedProduct.quantity
    : 0;

  const handleDecrement = () => {
    if (!selectedProduct || submitting) return;
    const current = Number.isInteger(parsedQty) ? parsedQty : 1;
    const next = Math.max(1, Math.min(selectedProduct.quantity, current - 1));
    setQuantityInput(String(next));
    setSubmitError('');
  };

  const handleIncrement = () => {
    if (!selectedProduct || submitting) return;
    const current = Number.isInteger(parsedQty) && parsedQty >= 0 ? parsedQty : 0;
    const next = Math.min(selectedProduct.quantity, Math.max(1, current + 1));
    setQuantityInput(String(next));
    setSubmitError('');
  };

  const handleConfirmSale = async () => {
    if (!selectedProduct || !isQuantityValid || submitting) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const { data } = await api.post('/sales', {
        productId: selectedProduct._id,
        quantitySold: parsedQty,
        saleSource: 'QUICK_SALE',
        idempotencyKey,
      });

      const remaining =
        typeof data?.remainingStock === 'number'
          ? data.remainingStock
          : selectedProduct.quantity - parsedQty;

      toast.success(
        `Sale completed successfully! ${parsedQty} ${parsedQty === 1 ? 'piece' : 'pieces'} sold. Remaining stock: ${remaining}.`
      );

      window.dispatchEvent(new CustomEvent('threads:inventory-updated'));
      if (onSaleComplete) {
        await onSaleComplete(data);
      }
      onClose();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.errors?.[0]?.msg ||
        'Failed to complete sale. No stock was deducted.';
      setSubmitError(msg);
      toast.error(msg);

      // Refresh product quantities in case stock changed concurrently
      if (err.response?.status === 400) {
        fetchMatchingProducts(searchText, attrFilters);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const hasActiveAttributeFilters = Object.values(attrFilters).some((v) => v.trim() !== '');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#292B2C]/50 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-sale-title"
    >
      <div className="bg-[#FAF9F6] border border-[#E9E8E3] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="bg-white border-b border-[#E9E8E3] px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-[#DCE4D8] text-[#4A553D] flex items-center justify-center">
              <Zap size={18} />
            </div>
            <div>
              <h3 id="quick-sale-title" className="text-base sm:text-lg font-bold text-[#292B2C] leading-tight">
                Quick Sale
              </h3>
              <p className="text-xs text-[#77736D]">
                {selectedProduct
                  ? 'Confirm quantity & review summary before deducting stock'
                  : 'Search and select exact garment variant to sell'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => !submitting && onClose()}
            disabled={submitting}
            className="p-2 rounded-lg text-[#77736D] hover:text-[#292B2C] hover:bg-[#F5F2EC] transition disabled:opacity-50"
            aria-label="Close Quick Sale"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {!selectedProduct ? (
            <>
              {/* Search Bar */}
              <div className="bg-white border border-[#E9E8E3] rounded-xl p-3.5 shadow-sm space-y-3">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#77736D]"
                    />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="Search company, product, size, colour, or category..."
                      className="w-full pl-10 pr-8 py-2.5 text-sm bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] placeholder-[#77736D] focus:outline-none focus:ring-2 focus:ring-[#879078]/40 focus:border-[#879078]"
                    />
                    {searchText && (
                      <button
                        type="button"
                        onClick={() => setSearchText('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#77736D] hover:text-[#292B2C]"
                        aria-label="Clear search"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAttributeFilters((v) => !v)}
                    className={`inline-flex items-center space-x-1.5 px-3 py-2.5 rounded-lg border text-xs font-medium transition shrink-0 ${
                      showAttributeFilters || hasActiveAttributeFilters
                        ? 'bg-[#DCE4D8] border-[#879078] text-[#292B2C]'
                        : 'bg-[#FAF9F6] border-[#E9E8E3] text-[#77736D] hover:text-[#292B2C]'
                    }`}
                  >
                    <SlidersHorizontal size={14} />
                    <span className="hidden sm:inline">Filters</span>
                  </button>
                </div>

                {showAttributeFilters && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-[#E9E8E3]">
                    <input
                      type="text"
                      placeholder="Company Name"
                      value={attrFilters.companyName}
                      onChange={(e) => setAttrFilters({ ...attrFilters, companyName: e.target.value })}
                      className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] focus:outline-none focus:border-[#879078]"
                    />
                    <input
                      type="text"
                      placeholder="Product Type"
                      value={attrFilters.productType}
                      onChange={(e) => setAttrFilters({ ...attrFilters, productType: e.target.value })}
                      className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] focus:outline-none focus:border-[#879078]"
                    />
                    <input
                      type="text"
                      placeholder="Size"
                      value={attrFilters.size}
                      onChange={(e) => setAttrFilters({ ...attrFilters, size: e.target.value })}
                      className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] focus:outline-none focus:border-[#879078]"
                    />
                    <input
                      type="text"
                      placeholder="Colour"
                      value={attrFilters.colour}
                      onChange={(e) => setAttrFilters({ ...attrFilters, colour: e.target.value })}
                      className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] focus:outline-none focus:border-[#879078]"
                    />
                    <input
                      type="text"
                      placeholder="Category"
                      value={attrFilters.clothingCategory}
                      onChange={(e) => setAttrFilters({ ...attrFilters, clothingCategory: e.target.value })}
                      className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg text-[#292B2C] focus:outline-none focus:border-[#879078]"
                    />
                    {hasActiveAttributeFilters && (
                      <button
                        type="button"
                        onClick={() =>
                          setAttrFilters({
                            companyName: '',
                            productType: '',
                            size: '',
                            colour: '',
                            clothingCategory: '',
                          })
                        }
                        className="px-2.5 py-1.5 text-xs font-medium text-[#77736D] hover:text-[#292B2C] bg-[#F5F2EC] rounded-lg"
                      >
                        Reset Filters
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Matching Products List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#77736D]">
                    {loadingProducts ? 'Searching inventory...' : `${products.length} Matching Variants`}
                  </span>
                </div>

                {searchError ? (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-xs text-red-700 flex items-center justify-between">
                    <span>{searchError}</span>
                    <button
                      type="button"
                      onClick={() => fetchMatchingProducts(searchText, attrFilters)}
                      className="px-2.5 py-1 bg-red-600 text-white rounded-md font-medium"
                    >
                      Retry
                    </button>
                  </div>
                ) : !loadingProducts && products.length === 0 ? (
                  <div className="bg-white border border-[#E9E8E3] rounded-xl p-8 text-center">
                    <Package size={28} className="mx-auto text-[#77736D] mb-2 opacity-60" />
                    <p className="text-sm font-medium text-[#292B2C]">No matching garments found</p>
                    <p className="text-xs text-[#77736D] mt-1">
                      Try another brand, product type, size, colour, or category.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {products.map((p) => {
                      const outOfStock = p.quantity <= 0;
                      return (
                        <button
                          key={p._id}
                          type="button"
                          onClick={() => handleSelectVariant(p)}
                          disabled={outOfStock}
                          className={`w-full text-left bg-white border rounded-xl p-3.5 transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                            outOfStock
                              ? 'border-[#E9E8E3] opacity-60 cursor-not-allowed'
                              : 'border-[#E9E8E3] hover:border-[#879078] hover:shadow-sm cursor-pointer'
                          }`}
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-[#292B2C]">
                                {p.companyName} — {p.productType}
                              </span>
                              {getStockBadge(p)}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#77736D]">
                              <span>
                                Size: <strong className="text-[#292B2C]">{p.size}</strong>
                              </span>
                              <span>•</span>
                              <span>
                                Colour: <strong className="text-[#292B2C]">{p.colour}</strong>
                              </span>
                              <span>•</span>
                              <span>
                                Category: <strong className="text-[#292B2C]">{p.clothingCategory}</strong>
                              </span>
                            </div>

                            {/* Prominent Rack Location */}
                            <div className="pt-0.5">
                              <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#F5F2EC] text-[#292B2C] border border-[#E9E8E3]">
                                <MapPin size={13} className="text-[#879078]" />
                                <span>Rack: {p.rackLocation || 'Unassigned'}</span>
                              </span>
                            </div>
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-[#E9E8E3] shrink-0">
                            <p className="text-base font-bold text-[#292B2C]">
                              ₹{Number(p.price || 0).toLocaleString('en-IN')}
                            </p>
                            <p
                              className={`text-xs font-semibold mt-0.5 ${
                                outOfStock ? 'text-red-600' : 'text-[#4A553D]'
                              }`}
                            >
                              {p.quantity} {p.quantity === 1 ? 'pc' : 'pcs'} left
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Change Product Link */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleBackToSearch}
                  disabled={submitting}
                  className="inline-flex items-center space-x-1.5 text-xs font-semibold text-[#77736D] hover:text-[#292B2C] transition disabled:opacity-50"
                >
                  <ArrowLeft size={14} />
                  <span>Select Different Product</span>
                </button>
                <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#F5F2EC] text-[#292B2C] border border-[#E9E8E3]">
                  <MapPin size={13} className="text-[#879078]" />
                  <span>Rack: {selectedProduct.rackLocation || 'Unassigned'}</span>
                </span>
              </div>

              {/* Selected Variant Details */}
              <div className="bg-white border border-[#E9E8E3] rounded-xl p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-base font-bold text-[#292B2C]">
                        {selectedProduct.companyName} {selectedProduct.productType}
                      </h4>
                      {getStockBadge(selectedProduct)}
                    </div>
                    <p className="text-xs text-[#77736D] mt-1">
                      Size <strong className="text-[#292B2C]">{selectedProduct.size}</strong> •{' '}
                      Colour <strong className="text-[#292B2C]">{selectedProduct.colour}</strong> •{' '}
                      {selectedProduct.clothingCategory}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-[#292B2C]">
                      ₹{unitPrice.toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs font-semibold text-[#4A553D]">
                      Available Stock: {selectedProduct.quantity}
                    </p>
                  </div>
                </div>
              </div>

              {/* Quantity Selector */}
              <div className="bg-white border border-[#E9E8E3] rounded-xl p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="quick-sale-qty"
                    className="text-xs font-bold uppercase tracking-wider text-[#77736D]"
                  >
                    Quantity Sold
                  </label>
                  <span className="text-xs text-[#77736D]">
                    Max available: <strong className="text-[#292B2C]">{selectedProduct.quantity}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDecrement}
                    disabled={submitting || (Number.isInteger(parsedQty) && parsedQty <= 1)}
                    aria-label="Decrease quantity"
                    className="w-11 h-11 rounded-xl border border-[#E9E8E3] bg-[#FAF9F6] hover:bg-[#F5F2EC] text-[#292B2C] flex items-center justify-center transition disabled:opacity-40"
                  >
                    <Minus size={18} />
                  </button>
                  <input
                    id="quick-sale-qty"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max={selectedProduct.quantity}
                    value={quantityInput}
                    onChange={(e) => {
                      setQuantityInput(e.target.value);
                      setSubmitError('');
                    }}
                    disabled={submitting}
                    className="flex-1 text-center text-lg font-bold py-2 bg-[#FAF9F6] border border-[#E9E8E3] rounded-xl text-[#292B2C] focus:outline-none focus:ring-2 focus:ring-[#879078]/40 focus:border-[#879078]"
                  />
                  <button
                    type="button"
                    onClick={handleIncrement}
                    disabled={submitting || (Number.isInteger(parsedQty) && parsedQty >= selectedProduct.quantity)}
                    aria-label="Increase quantity"
                    className="w-11 h-11 rounded-xl border border-[#E9E8E3] bg-[#FAF9F6] hover:bg-[#F5F2EC] text-[#292B2C] flex items-center justify-center transition disabled:opacity-40"
                  >
                    <Plus size={18} />
                  </button>
                </div>

                {quantityError ? (
                  <p className="text-xs font-medium text-red-600 flex items-center gap-1.5">
                    <AlertCircle size={14} />
                    <span>{quantityError}</span>
                  </p>
                ) : (
                  <div className="flex items-center justify-between text-xs bg-[#FAF9F6] border border-[#E9E8E3] rounded-lg px-3 py-2">
                    <span className="text-[#77736D]">Expected Remaining Stock:</span>
                    <span
                      className={`font-bold ${
                        expectedRemaining === 0
                          ? 'text-red-600'
                          : expectedRemaining <= (selectedProduct.minimumStockLevel ?? 5)
                          ? 'text-amber-700'
                          : 'text-[#4A553D]'
                      }`}
                    >
                      {expectedRemaining} {expectedRemaining === 0 ? '(Out of Stock)' : 'pcs'}
                    </span>
                  </div>
                )}
              </div>

              {/* Sale Confirmation Summary */}
              <div className="bg-[#F5F2EC] border border-[#E9E8E3] rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between pb-2 border-b border-[#E9E8E3]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#292B2C]">
                    Sale Confirmation Summary
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#DCE4D8] text-[#4A553D]">
                    QUICK_SALE
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-y-2 text-xs sm:text-sm">
                  <span className="text-[#77736D]">Selected Product</span>
                  <span className="text-right font-semibold text-[#292B2C]">
                    {selectedProduct.companyName} {selectedProduct.productType}
                  </span>

                  <span className="text-[#77736D]">Size &amp; Colour</span>
                  <span className="text-right font-medium text-[#292B2C]">
                    Size {selectedProduct.size} • {selectedProduct.colour}
                  </span>

                  <span className="text-[#77736D]">Quantity Sold</span>
                  <span className="text-right font-semibold text-[#292B2C]">
                    {isQuantityValid ? parsedQty : '—'}
                  </span>

                  <span className="text-[#77736D]">Unit Price</span>
                  <span className="text-right font-medium text-[#292B2C]">
                    ₹{unitPrice.toLocaleString('en-IN')}
                  </span>

                  <span className="text-[#77736D]">Remaining Stock</span>
                  <span className="text-right font-semibold text-[#292B2C]">
                    {isQuantityValid ? `${expectedRemaining}` : '—'}
                  </span>
                </div>

                <div className="pt-2.5 border-t border-[#E9E8E3] flex items-center justify-between">
                  <span className="text-sm font-bold text-[#292B2C]">Total Amount</span>
                  <span className="text-xl font-extrabold text-[#292B2C]">
                    ₹{totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {submitError && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-white border-t border-[#E9E8E3] px-5 py-3.5 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={() => !submitting && onClose()}
            disabled={submitting}
            className="px-4 py-2.5 rounded-xl border border-[#E9E8E3] bg-white hover:bg-[#F5F2EC] text-xs sm:text-sm font-semibold text-[#292B2C] transition disabled:opacity-50"
          >
            Cancel
          </button>

          {selectedProduct && (
            <button
              type="button"
              onClick={handleConfirmSale}
              disabled={submitting || !isQuantityValid}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#879078] hover:bg-[#747D66] text-white text-xs sm:text-sm font-semibold shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle2 size={16} />
              <span>{submitting ? 'Completing Sale...' : 'Confirm Sale'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
