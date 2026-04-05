'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Box,
  Container,
  Grid,
  Typography,
  Button,
  Chip,
  Rating,
  Divider,
  Paper,
  IconButton,
  TextField,
  Stack,
  Skeleton,
  ToggleButton,
  ToggleButtonGroup,
  FormControl,
  InputLabel,
  MenuItem,
  Select
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import FavoriteIcon from '@mui/icons-material/Favorite';
import ShareIcon from '@mui/icons-material/Share';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import { useQuery } from '@tanstack/react-query';
import { checkout, getProductById, getProducts } from '@/lib/api';
import { addToCart } from '@/lib/cart';

const unwrap = (response) => {
  if (response?.data?.data) {
    return { items: response.data.data, meta: response.data.meta };
  }
  return { items: response.data, meta: null };
};

const getStockStatus = (stock) => {
  if (stock === 0) {
    return { label: 'Out of stock', color: 'text.secondary' };
  }
  if (stock < 5) {
    return { label: `Only ${stock} left - Order soon!`, color: 'warning.main' };
  }
  if (stock > 10) {
    return { label: 'In stock', color: 'success.main' };
  }
  return { label: 'Limited stock', color: 'warning.main' };
};

export default function ProductDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const { id } = params;

  const [quantity, setQuantity] = useState(1);
  const [favorite, setFavorite] = useState(false);
  const [message, setMessage] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedStorage, setSelectedStorage] = useState('');

  const productQuery = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const response = await getProductById(id);
      return response.data;
    },
    enabled: Boolean(id)
  });

  const product = productQuery.data;
  const variants = product?.variants || [];
  const hasVariants = variants.length > 0;
  const fallbackStorages = product?.specs?.storage || [];

  const colors = useMemo(() => {
    return [...new Set(variants.map((variant) => variant.color))];
  }, [variants]);

  const storagesForColor = useMemo(() => {
    if (!selectedColor) {
      return [...new Set(variants.map((variant) => variant.storage))];
    }
    return [
      ...new Set(
        variants.filter((variant) => variant.color === selectedColor).map((variant) => variant.storage)
      )
    ];
  }, [variants, selectedColor]);

  useEffect(() => {
    if (hasVariants && variants[0] && !selectedColor) {
      setSelectedColor(variants[0].color);
      setSelectedStorage(variants[0].storage);
    }
  }, [hasVariants, selectedColor, variants]);

  useEffect(() => {
    if (storagesForColor.length && !storagesForColor.includes(selectedStorage)) {
      setSelectedStorage(storagesForColor[0]);
    }
  }, [storagesForColor, selectedStorage]);

  const activeVariant =
    variants.find((variant) => variant.color === selectedColor && variant.storage === selectedStorage) || null;
  const variantStock = hasVariants ? activeVariant?.stock ?? 0 : product?.stock || 0;
  const stockStatus = getStockStatus(hasVariants ? variantStock : product?.stock || 0);
  const outOfStock = variantStock === 0;
  const imageSrc =
    activeVariant?.imageUrl ||
    product?.imageUrl ||
    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1000&q=80';

  const relatedQuery = useQuery({
    queryKey: ['related', product?.brand],
    queryFn: async () => {
      const response = await getProducts({
        brand: product?.brand,
        includeOutOfStock: 'false',
        page: 1,
        limit: 4
      });
      return unwrap(response).items.filter((item) => item._id !== product?._id);
    },
    enabled: Boolean(product?.brand)
  });

  const related = relatedQuery.data || [];

  const priceDisplay = useMemo(() => {
    if (!product?.price) return '-';
    return `${product.price.toLocaleString()} DZD`;
  }, [product?.price]);

  useEffect(() => {
    const max = variantStock ? Math.min(variantStock, 10) : 10;
    setQuantity((prev) => Math.max(1, Math.min(prev, max)));
  }, [variantStock]);

  if (productQuery.isLoading) {
    return (
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Skeleton height={48} width="40%" />
        <Grid container spacing={4} sx={{ mt: 1 }}>
          <Grid item xs={12} md={6}>
            <Skeleton variant="rectangular" height={360} />
          </Grid>
          <Grid item xs={12} md={6}>
            <Skeleton height={32} width="60%" />
            <Skeleton height={24} width="40%" />
            <Skeleton height={80} />
            <Skeleton height={48} width="80%" />
          </Grid>
        </Grid>
      </Container>
    );
  }

  if (!product) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Typography variant="h6" gutterBottom>
          Product not found.
        </Typography>
        <Button variant="outlined" component={Link} href="/">
          Back to catalog
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Button startIcon={<ArrowBackIcon />} variant="text" onClick={() => router.back()}>
        Back
      </Button>

      <Grid container spacing={4} sx={{ mt: 1 }}>
        <Grid item xs={12} md={6}>
          <Box
            component="img"
            src={imageSrc}
            alt={product.name}
            sx={{
              width: '100%',
              height: 420,
              objectFit: 'cover',
              borderRadius: 4,
              background: 'linear-gradient(135deg, rgba(0,210,255,0.15), rgba(157,80,187,0.15))'
            }}
          />
          <Stack direction="row" spacing={1} mt={2}>
            {(product.tags || []).slice(0, 3).map((tag) => (
              <Chip key={tag} label={tag} />
            ))}
          </Stack>
        </Grid>

        <Grid item xs={12} md={6}>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            {product.name}
          </Typography>
          <Typography variant="subtitle1" color="text.secondary" gutterBottom>
            {product.brand} - {priceDisplay}
          </Typography>
          <Box display="flex" alignItems="center" gap={1} mb={2}>
            <Rating value={product.rating?.avg || 0} precision={0.1} readOnly />
            <Typography variant="caption" color="text.secondary">
              {product.rating?.count || 0} reviews
            </Typography>
          </Box>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
            {product.description}
          </Typography>

          <Paper sx={{ p: 2, mb: 3 }}>
            <Typography variant="subtitle2" color={stockStatus.color} gutterBottom>
              {stockStatus.label}
            </Typography>
            {hasVariants && (
              <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                Variant stock: {variantStock}
              </Typography>
            )}
            <Divider sx={{ my: 1 }} />
            {hasVariants && (
              <Stack spacing={2} sx={{ mb: 2 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                    Choose color
                  </Typography>
                  {colors.length > 4 ? (
                    <FormControl size="small" sx={{ minWidth: 200 }}>
                      <InputLabel>Color</InputLabel>
                      <Select
                        label="Color"
                        value={selectedColor}
                        onChange={(event) => setSelectedColor(event.target.value)}
                      >
                        {colors.map((color) => (
                          <MenuItem key={color} value={color}>
                            {color}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  ) : (
                    <ToggleButtonGroup
                      value={selectedColor}
                      exclusive
                      onChange={(event, value) => {
                        if (value) setSelectedColor(value);
                      }}
                      size="small"
                    >
                      {colors.map((color) => (
                        <ToggleButton key={color} value={color}>
                          {color}
                        </ToggleButton>
                      ))}
                    </ToggleButtonGroup>
                  )}
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                    Choose storage
                  </Typography>
                  {storagesForColor.length > 4 ? (
                    <FormControl size="small" sx={{ minWidth: 200 }}>
                      <InputLabel>Storage</InputLabel>
                      <Select
                        label="Storage"
                        value={selectedStorage}
                        onChange={(event) => setSelectedStorage(event.target.value)}
                      >
                        {storagesForColor.map((storage) => {
                          const matching = variants.find(
                            (variant) => variant.color === selectedColor && variant.storage === storage
                          );
                          const stockLabel = matching ? ` (${matching.stock})` : '';
                          return (
                            <MenuItem key={storage} value={storage}>
                              {storage}
                              {stockLabel}
                            </MenuItem>
                          );
                        })}
                      </Select>
                    </FormControl>
                  ) : (
                    <ToggleButtonGroup
                      value={selectedStorage}
                      exclusive
                      onChange={(event, value) => {
                        if (value) setSelectedStorage(value);
                      }}
                      size="small"
                    >
                      {storagesForColor.map((storage) => {
                        const matching = variants.find(
                          (variant) => variant.color === selectedColor && variant.storage === storage
                        );
                        const stockLabel = matching ? ` (${matching.stock})` : '';
                        return (
                          <ToggleButton key={storage} value={storage}>
                            {storage}
                            {stockLabel}
                          </ToggleButton>
                        );
                      })}
                    </ToggleButtonGroup>
                  )}
                </Box>
              </Stack>
            )}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
              <TextField
                label="Quantity"
                type="number"
                size="small"
                value={quantity}
                onChange={(e) => {
                  const raw = Number(e.target.value);
                  const max = variantStock ? Math.min(variantStock, 10) : 10;
                  const next = Number.isNaN(raw) ? 1 : Math.max(1, Math.min(raw, max));
                  setQuantity(next);
                }}
                sx={{ maxWidth: 120 }}
                inputProps={{ min: 1, max: variantStock ? Math.min(variantStock, 10) : 10 }}
              />
              <Button
                variant="contained"
                startIcon={<ShoppingCartIcon />}
                disabled={outOfStock}
                onClick={() => {
                  if (hasVariants && !activeVariant) {
                    setMessage('Please select a variant.');
                    return;
                  }
                  addToCart(product, quantity, activeVariant);
                  setMessage(`Added ${quantity} item(s) to cart.`);
                }}
              >
                Add to cart
              </Button>
              <Button
                variant="outlined"
                disabled={outOfStock}
                onClick={async () => {
                  if (hasVariants && !activeVariant) {
                    setMessage('Please select a variant.');
                    return;
                  }
                  try {
                    const payload = {
                      items: [
                        {
                          productId: product._id,
                          variantId: activeVariant?._id,
                          quantity
                        }
                      ]
                    };
                    const response = await checkout(payload);
                    const subtotal = response.data?.total ?? (product?.price || 0) * quantity;
                    setMessage(`Purchase confirmed: ${subtotal.toLocaleString()} DZD (DAHABIYA).`);
                    productQuery.refetch();
                  } catch (error) {
                    setMessage(error?.response?.data?.message || 'Checkout failed. Please try again.');
                  }
                }}
              >
                Buy now
              </Button>
              <IconButton onClick={() => setFavorite((prev) => !prev)} color="secondary">
                {favorite ? <FavoriteIcon /> : <FavoriteBorderIcon />}
              </IconButton>
              <IconButton
                onClick={() => {
                  if (navigator?.clipboard) {
                    navigator.clipboard.writeText(window.location.href);
                  }
                  setMessage('Share link copied.');
                }}
              >
                <ShareIcon />
              </IconButton>
            </Stack>
            {message && (
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                {message}
              </Typography>
            )}
          </Paper>

          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
              Specifications
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">
                  RAM
                </Typography>
                <Typography>{product.specs?.ram || '-'}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">
                  Storage
                </Typography>
                <Typography>{(product.specs?.storage || []).join(', ') || '-'}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">
                  Battery
                </Typography>
                <Typography>{product.specs?.battery || '-'}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">
                  Display
                </Typography>
                <Typography>{product.specs?.display || '-'}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">
                  Chipset
                </Typography>
                <Typography>{product.specs?.chipset || '-'}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">
                  Camera
                </Typography>
                <Typography>{product.specs?.camera || '-'}</Typography>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>

      <Box mt={6}>
        <Typography variant="h5" fontWeight={600} gutterBottom>
          Related Smartphones
        </Typography>
        {related.length === 0 ? (
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle1" gutterBottom>
              No related smartphones found.
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Browse the catalog to discover more models.
            </Typography>
            <Button component={Link} href="/" variant="outlined">
              Back to catalog
            </Button>
          </Paper>
        ) : (
          <Grid container spacing={3}>
            {related.map((item) => (
              <Grid item xs={12} sm={6} md={3} key={item._id}>
                <Paper sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <Box
                    component="img"
                    src={
                      item.imageUrl ||
                      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80'
                    }
                    alt={item.name}
                    sx={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 2, mb: 1.5 }}
                  />
                  <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                    {item.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {item.brand} - {item.price} DZD
                  </Typography>
                  <Button component={Link} href={`/product/${item._id}`} size="small" variant="outlined" sx={{ mt: 'auto' }}>
                    View details
                  </Button>
                </Paper>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    </Container>
  );
}
