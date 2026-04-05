'use client';

const STORAGE_KEY = 'cart';
const CART_EVENT = 'cart:update';

export const getCart = () => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Failed to read cart', error);
    return [];
  }
};

export const saveCart = (items) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CART_EVENT));
};

const findItemIndex = (cart, productId, variantId) =>
  cart.findIndex((item) => item.id === productId && (item.variantId || null) === (variantId || null));

export const addToCart = (product, quantity = 1, variant = null) => {
  if (!product) return [];
  const cart = getCart();
  const variantId = variant?._id || null;
  const maxStock = variant?.stock ?? product.stock ?? 0;
  const existingIndex = findItemIndex(cart, product._id, variantId);

  if (existingIndex >= 0) {
    const nextQty = cart[existingIndex].quantity + quantity;
    cart[existingIndex].quantity = maxStock ? Math.min(nextQty, maxStock) : nextQty;
  } else {
    cart.push({
      id: product._id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
      quantity: maxStock ? Math.min(quantity, maxStock) : quantity,
      variantId,
      color: variant?.color || null,
      storage: variant?.storage || null,
      variantStock: maxStock || null
    });
  }

  saveCart(cart);
  return cart;
};

export const updateCartItem = (productId, variantId, quantity) => {
  const cart = getCart();
  const index = findItemIndex(cart, productId, variantId);
  if (index >= 0) {
    cart[index].quantity = Math.max(1, quantity);
  }
  saveCart(cart);
  return cart;
};

export const removeFromCart = (productId, variantId) => {
  const cart = getCart();
  const next = cart.filter(
    (item) => !(item.id === productId && (item.variantId || null) === (variantId || null))
  );
  saveCart(next);
  return next;
};

export const clearCart = () => {
  saveCart([]);
  return [];
};

export const buyNow = (product, quantity = 1, variant = null) => {
  const cart = addToCart(product, quantity, variant);
  const subtotal = (product?.price || 0) * quantity;
  return { cart, subtotal };
};

export const listenToCart = (handler) => {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(CART_EVENT, handler);
  return () => window.removeEventListener(CART_EVENT, handler);
};
