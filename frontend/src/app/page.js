'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Box,
  Container,
  Grid,
  Typography,
  Button,
  Paper,
  Chip,
  Pagination,
  Switch,
  FormControlLabel,
  Badge,
  Popover,
  Avatar,
  Stack,
  Divider
} from '@mui/material';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import FilterSidebar from '@/components/FilterSidebar';
import ProductCard from '@/components/ProductCard';
import ProductCardSkeleton from '@/components/ProductCardSkeleton';
import SearchBar from '@/components/SearchBar';
import { AdminDashboard } from '@/components/AdminDashboard';
import PerformanceStats from '@/components/PerformanceStats';
import CompareDialog from '@/components/CompareDialog';
import CompareDrawer from '@/components/CompareDrawer';
import { useThemeMode } from '@/theme/ThemeModeProvider';
import useDebounce from '@/lib/useDebounce';
import { getCart, listenToCart } from '@/lib/cart';
import {
  getProducts,
  searchProducts,
  getTopProducts,
  getTopRated,
  getLowStock,
  getBrandStats,
  getRevenueStats,
  setAuthToken,
  addProduct,
  updateProduct,
  deleteProduct,
  login
} from '@/lib/api';

const unwrap = (response) => {
  if (response?.data?.data) {
    return { items: response.data.data, meta: response.data.meta };
  }
  return { items: response.data, meta: null };
};

const extractTerms = (query) => {
  if (!query) return [];
  return query
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term && !term.startsWith('-'))
    .map((term) => term.replace(/^["']|["']$/g, ''))
    .filter(Boolean);
};

const vibrate = (duration = 10) => {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(duration);
  }
};

export default function MainPage() {
  const { mode, toggleMode } = useThemeMode();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState(0);
  const [query, setQuery] = useState('');
  const [devMode, setDevMode] = useState(true);
  const [strictMode, setStrictMode] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const [price, setPrice] = useState(300000);
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [tag, setTag] = useState('');
  const [inStockOnly, setInStockOnly] = useState(true);

  const [compare, setCompare] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [authUser, setAuthUser] = useState(null);
  const [authToken, setAuthTokenState] = useState(null);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [roleAnchor, setRoleAnchor] = useState(null);

  const debouncedQuery = useDebounce(query, 300);
  const highlightTerms = useMemo(() => extractTerms(debouncedQuery), [debouncedQuery]);

  const lastVibratedQuery = useRef(null);

  useEffect(() => {
    const storedToken = localStorage.getItem('authToken');
    const storedUser = localStorage.getItem('authUser');
    if (storedToken) {
      setAuthTokenState(storedToken);
      setAuthToken(storedToken);
    }
    if (storedUser) {
      setAuthUser(JSON.parse(storedUser));
    }
  }, []);

  useEffect(() => {
    const updateCount = () => {
      const cart = getCart();
      const count = cart.reduce((sum, item) => sum + (item.quantity || 0), 0);
      setCartCount(count);
    };
    updateCount();
    return listenToCart(updateCount);
  }, []);

  useEffect(() => {
    setPage(1);
  }, [query, price, selectedBrands, tag, inStockOnly]);

  const searchParams = useMemo(() => {
    const params = {
      maxPrice: price,
      tag: tag || undefined,
      dev: devMode,
      strict: strictMode,
      includeOutOfStock: inStockOnly ? 'false' : 'true',
      page,
      limit: pageSize
    };
    if (selectedBrands.length) {
      params.brands = selectedBrands.join(',');
    }
    return params;
  }, [price, tag, devMode, inStockOnly, selectedBrands, page]);

  const productsQuery = useQuery({
    queryKey: ['products', debouncedQuery, searchParams],
    queryFn: async () => {
      const response = debouncedQuery
        ? await searchProducts(debouncedQuery, searchParams)
        : await getProducts(searchParams);
      return unwrap(response);
    }
  });

  const topProductsQuery = useQuery({
    queryKey: ['top-products'],
    queryFn: async () => {
      const response = await getTopProducts();
      return unwrap(response).items;
    }
  });

  const topRatedQuery = useQuery({
    queryKey: ['top-rated'],
    queryFn: async () => {
      const response = await getTopRated();
      return unwrap(response).items;
    }
  });

  const brandStatsQuery = useQuery({
    queryKey: ['brand-stats', devMode],
    queryFn: async () => {
      const response = await getBrandStats({ dev: devMode });
      return unwrap(response).items;
    }
  });

  const revenueQuery = useQuery({
    queryKey: ['revenue', authToken],
    queryFn: async () => {
      const response = await getRevenueStats();
      return unwrap(response).items;
    },
    enabled: tab === 1 && !!authToken
  });

  const inventoryQuery = useQuery({
    queryKey: ['inventory', authToken],
    queryFn: async () => {
      const response = await getProducts({ includeOutOfStock: 'true' });
      return unwrap(response).items;
    },
    enabled: tab === 1 && !!authToken
  });

  const lowStockQuery = useQuery({
    queryKey: ['low-stock', authToken],
    queryFn: async () => {
      const response = await getLowStock();
      return unwrap(response).items;
    },
    enabled: tab === 1 && !!authToken
  });

  const addMutation = useMutation({
    mutationFn: addProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['low-stock'] });
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateProduct(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['low-stock'] });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['low-stock'] });
    }
  });

  useEffect(() => {
    if (debouncedQuery && productsQuery.isSuccess && lastVibratedQuery.current !== debouncedQuery) {
      vibrate(8);
      lastVibratedQuery.current = debouncedQuery;
    }
  }, [debouncedQuery, productsQuery.isSuccess]);

  const handleLogin = async ({ email, password }) => {
    setLoginError('');
    setLoginLoading(true);
    try {
      const response = await login({ email, password });
      const { token, user } = response.data;
      setAuthUser(user);
      setAuthTokenState(token);
      setAuthToken(token);
      localStorage.setItem('authToken', token);
      localStorage.setItem('authUser', JSON.stringify(user));
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['low-stock'] });
      queryClient.invalidateQueries({ queryKey: ['revenue'] });
    } catch (error) {
      console.error(error);
      if (error?.message === 'Network Error') {
        setLoginError('Cannot reach the API. Make sure the backend is running on http://localhost:5000.');
      } else {
        setLoginError(error?.response?.data?.message || 'Login failed. Please check your credentials.');
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setAuthUser(null);
    setAuthTokenState(null);
    setAuthToken(null);
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
  };

  const handleAddProduct = async (payload) => {
    await addMutation.mutateAsync(payload);
  };

  const handleUpdateProduct = async (id, payload) => {
    await updateMutation.mutateAsync({ id, payload });
  };

  const handleDeleteProduct = async (product) => {
    await deleteMutation.mutateAsync(product._id);
  };

  const toggleCompare = (product) => {
    setCompare((prev) => {
      const exists = prev.find((item) => item._id === product._id);
      if (exists) {
        return prev.filter((item) => item._id !== product._id);
      }
      const next = prev.length >= 3 ? [...prev.slice(1), product] : [...prev, product];
      vibrate(5);
      setDrawerOpen(true);
      return next;
    });
  };

  const removeCompare = (product) => {
    setCompare((prev) => prev.filter((item) => item._id !== product._id));
  };

  const products = productsQuery.data?.items || [];
  const meta = productsQuery.data?.meta || null;
  const totalMatches = meta?.total ?? meta?.count ?? products.length;
  const totalPages = meta?.totalPages || 1;
  const topProducts = topProductsQuery.data || [];
  const topRated = topRatedQuery.data || [];
  const brandStats = brandStatsQuery.data || [];
  const inventory = inventoryQuery.data || [];
  const lowStock = lowStockQuery.data || [];
  const revenue = revenueQuery.data || {};

  const brandOptions = useMemo(() => brandStats.map((item) => item.brand), [brandStats]);

  return (
    <Container maxWidth="xl" sx={{ py: 5 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2} mb={3}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            px: 1,
            py: 0.5,
            flex: 1,
            minWidth: 220
          }}
        >
          <Box
            component="span"
            sx={{
              fontSize: { xs: 28, md: 34 },
              fontWeight: 800,
              letterSpacing: 1,
              textTransform: 'uppercase',
              color: 'transparent',
              backgroundImage: 'linear-gradient(120deg, #00D2FF, #9B5DE5, #F15BB5)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              position: 'relative',
              '@keyframes titleGlow': {
                '0%': { textShadow: '0 0 0 rgba(0,210,255,0)' },
                '50%': { textShadow: '0 0 18px rgba(0,210,255,0.35)' },
                '100%': { textShadow: '0 0 0 rgba(0,210,255,0)' }
              },
              animation: 'titleGlow 3s ease-in-out infinite'
            }}
          >
            PhoneZone
          </Box>
          <Box
            sx={{
              height: 6,
              flexGrow: 1,
              minWidth: 60,
              borderRadius: 999,
              background: 'linear-gradient(120deg, #00D2FF, #9B5DE5)',
              boxShadow: '0 0 12px rgba(0,210,255,0.4)'
            }}
          />
        </Box>
        <Box display="flex" alignItems="center" gap={2}>
          <FormControlLabel
            control={<Switch checked={mode === 'midnight'} onChange={toggleMode} />}
            label={mode === 'midnight' ? 'Midnight Mode' : 'Dark Mode'}
          />
          <Button component={Link} href="/cart" variant="outlined" sx={{ borderRadius: 999 }}>
            <Badge color="secondary" badgeContent={cartCount} max={99}>
              <Box component="span">Cart</Box>
            </Badge>
          </Button>
          <Button
            onClick={(event) => setRoleAnchor(event.currentTarget)}
            sx={{
              textTransform: 'none',
              px: 2,
              py: 0.75,
              borderRadius: 999,
              border: '1px solid rgba(0, 210, 255, 0.35)',
              bgcolor: 'rgba(0, 210, 255, 0.08)',
              color: 'text.primary',
              boxShadow: '0 12px 24px rgba(0,0,0,0.25)',
              position: 'relative',
              overflow: 'hidden',
              transition: 'transform 200ms ease, box-shadow 200ms ease',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: '0 18px 30px rgba(0,0,0,0.35)'
              }
            }}
            startIcon={
              <Avatar
                sx={{
                  width: 28,
                  height: 28,
                  bgcolor: tab === 1 ? 'secondary.main' : 'primary.main',
                  fontSize: 12,
                  fontWeight: 700
                }}
              >
                {tab === 1 ? 'A' : 'V'}
              </Avatar>
            }
          >
            {tab === 1 ? 'Admin Console' : 'Visitor Mode'}
          </Button>
        </Box>
      </Box>

      <Popover
        open={Boolean(roleAnchor)}
        anchorEl={roleAnchor}
        onClose={() => setRoleAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          sx: {
            p: 2,
            borderRadius: 3,
            minWidth: 260,
            bgcolor: 'rgba(10, 15, 28, 0.95)',
            border: '1px solid rgba(255,255,255,0.08)',
            backdropFilter: 'blur(12px)'
          }
        }}
      >
        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          Role Banner
        </Typography>
        <Typography variant="h6" fontWeight={700} gutterBottom>
          {tab === 1 ? 'Admin' : 'Visitor'}
        </Typography>
        {tab === 1 && authUser ? (
          <Typography variant="body2" color="text.secondary">
            Signed in as {authUser.name} ({authUser.email})
          </Typography>
        ) : (
          <Typography variant="body2" color="text.secondary">
            You are browsing the catalog as a visitor.
          </Typography>
        )}
        <Divider sx={{ my: 1.5 }} />
        <Stack spacing={1}>
          <Button
            variant={tab === 0 ? 'contained' : 'outlined'}
            onClick={() => {
              setTab(0);
              setRoleAnchor(null);
            }}
            disabled={tab === 0}
          >
            Switch to Visitor
          </Button>
          <Button
            variant={tab === 1 ? 'contained' : 'outlined'}
            onClick={() => {
              setTab(1);
              setRoleAnchor(null);
            }}
            disabled={tab === 1}
          >
            Switch to Admin
          </Button>
          {tab !== 1 && !authUser && (
            <Typography variant="caption" color="text.secondary">
              Admin mode requires login.
            </Typography>
          )}
        </Stack>
      </Popover>

      {tab === 0 ? (
        <>
          <SearchBar
            query={query}
            setQuery={setQuery}
            devMode={devMode}
            setDevMode={setDevMode}
            strictMode={strictMode}
            setStrictMode={setStrictMode}
            meta={meta}
            loading={productsQuery.isLoading}
          />

          <Grid container spacing={4}>
            <Grid item xs={12} md={3}>
              <FilterSidebar
                price={price}
                setPrice={setPrice}
                brands={brandOptions.length ? brandOptions : ['Apple', 'Samsung', 'Xiaomi', 'Google']}
                selectedBrands={selectedBrands}
                setSelectedBrands={setSelectedBrands}
                tag={tag}
                setTag={setTag}
                inStockOnly={inStockOnly}
                setInStockOnly={setInStockOnly}
              />
            </Grid>
            <Grid item xs={12} md={9}>
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={2} flexWrap="wrap" gap={2}>
                <Typography variant="h6">Showing results for your catalog</Typography>
                {meta?.executionTimeMs !== undefined && (
                  <Chip
                    label={`Found ${totalMatches} matches in ${meta.executionTimeMs.toFixed(1)} ms`}
                    color="secondary"
                    variant="outlined"
                  />
                )}
              </Box>

              {productsQuery.isLoading ? (
                <Grid container spacing={3}>
                  {Array.from({ length: 6 }).map((_, index) => (
                    <Grid item xs={12} sm={6} md={4} key={`skeleton-${index}`}>
                      <ProductCardSkeleton />
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Grid container spacing={3}>
                  {products.map((product) => (
                    <Grid item xs={12} sm={6} md={4} key={product._id}>
                      <ProductCard
                        product={product}
                        onToggleCompare={toggleCompare}
                        isCompared={compare.some((item) => item._id === product._id)}
                        highlightTerms={highlightTerms}
                      />
                    </Grid>
                  ))}
                </Grid>
              )}

              {products.length === 0 && !productsQuery.isLoading && (
                <Box mt={6}>
                  <Paper sx={{ p: 3, textAlign: 'center', mb: 3 }}>
                    <Typography variant="h6" gutterBottom>
                      No smartphones found
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Try these trending picks instead.
                    </Typography>
                  </Paper>
                  <Grid container spacing={3}>
                    {(topRated.length ? topRated : topProducts).slice(0, 6).map((product) => (
                      <Grid item xs={12} sm={6} md={4} key={product._id}>
                        <ProductCard
                          product={product}
                          onToggleCompare={toggleCompare}
                          isCompared={compare.some((item) => item._id === product._id)}
                        />
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              )}

              {totalPages > 1 && (
                <Box display="flex" justifyContent="center" mt={4}>
                  <Pagination
                    count={totalPages}
                    page={page}
                    onChange={(event, value) => setPage(value)}
                    color="primary"
                  />
                </Box>
              )}
            </Grid>
          </Grid>

          <Box mt={6}>
            <Typography variant="h5" fontWeight={600} gutterBottom>
              Top Products
            </Typography>
            <Grid container spacing={3}>
              {topProducts.map((product) => (
                <Grid item xs={12} sm={6} md={3} key={product._id}>
                  <ProductCard
                    product={product}
                    onToggleCompare={toggleCompare}
                    isCompared={compare.some((item) => item._id === product._id)}
                  />
                </Grid>
              ))}
            </Grid>
          </Box>

          <Box mt={6}>
            <Typography variant="h5" fontWeight={600} gutterBottom>
              Performance Statistics
            </Typography>
            <PerformanceStats stats={brandStats} />
          </Box>
        </>
      ) : (
        <AdminDashboard
          products={inventory}
          lowStock={lowStock}
          brandStats={brandStats}
          revenue={revenue}
          onAddProduct={handleAddProduct}
          onUpdateProduct={handleUpdateProduct}
          onDeleteProduct={handleDeleteProduct}
          onLogin={handleLogin}
          onLogout={handleLogout}
          loginError={loginError}
          loginLoading={loginLoading}
          authUser={authUser}
        />
      )}

      <CompareDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        items={compare}
        onRemove={removeCompare}
        onOpenCompare={() => {
          setCompareOpen(true);
          setDrawerOpen(false);
        }}
      />

      {compare.length > 0 && !drawerOpen && (
        <Paper
          sx={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            p: 1.5,
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <Button variant="contained" onClick={() => setDrawerOpen(true)}>
            Compare ({compare.length})
          </Button>
        </Paper>
      )}

      <CompareDialog open={compareOpen} onClose={() => setCompareOpen(false)} items={compare} />
    </Container>
  );
}
