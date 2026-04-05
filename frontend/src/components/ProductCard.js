'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Card,
  CardActionArea,
  CardContent,
  Typography,
  Chip,
  Box,
  Rating,
  Button,
  Tooltip,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  ToggleButton,
  ToggleButtonGroup
} from '@mui/material';
import Link from 'next/link';

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const renderHighlighted = (text, terms) => {
  if (!text) return null;
  if (!terms || terms.length === 0) return text;
  const normalized = terms.map((term) => term.trim()).filter(Boolean);
  if (!normalized.length) return text;
  const cleaned = normalized.map(escapeRegExp);
  const regex = new RegExp(`(${cleaned.join('|')})`, 'gi');
  const matches = new Set(normalized.map((t) => t.toLowerCase()));

  return text.split(regex).map((part, index) =>
    matches.has(part.toLowerCase()) ? (
      <Box key={`${part}-${index}`} component="mark" className="highlight">
        {part}
      </Box>
    ) : (
      <Box key={`${part}-${index}`} component="span">
        {part}
      </Box>
    )
  );
};

const getPriceChangePct = (history = []) => {
  if (history.length < 2) return 0;
  const last = history[history.length - 1]?.price;
  const prev = history[history.length - 2]?.price;
  if (!prev) return 0;
  return ((last - prev) / prev) * 100;
};

const getSevenDayDrop = (history = [], currentPrice) => {
  const now = Date.now();
  const recent = history.filter((item) => {
    if (!item?.date) return false;
    return new Date(item.date).getTime() >= now - 7 * 24 * 60 * 60 * 1000;
  });

  if (recent.length < 2 || !currentPrice) return null;
  const avg = recent.reduce((sum, item) => sum + (item.price || 0), 0) / recent.length;
  if (!avg || currentPrice >= avg) return null;
  return ((avg - currentPrice) / avg) * 100;
};

const getStockStatus = (stock) => {
  if (stock === 0) {
    return { label: 'Out of stock', color: 'text.secondary', pulse: false };
  }
  if (stock < 5) {
    return { label: `Only ${stock} left - Order soon!`, color: 'warning.main', pulse: true };
  }
  if (stock > 10) {
    return { label: 'In stock', color: 'success.main', pulse: false };
  }
  return { label: 'Limited stock', color: 'warning.main', pulse: false };
};

export default function ProductCard({ product, onToggleCompare, isCompared, highlightTerms = [] }) {
  const variants = product.variants || [];
  const hasVariants = variants.length > 0;
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedStorage, setSelectedStorage] = useState('');

  const colors = useMemo(() => [...new Set(variants.map((variant) => variant.color))], [variants]);
  const storagesForColor = useMemo(() => {
    if (!selectedColor) {
      return [...new Set(variants.map((variant) => variant.storage))];
    }
    return [
      ...new Set(variants.filter((variant) => variant.color === selectedColor).map((variant) => variant.storage))
    ];
  }, [variants, selectedColor]);

  useEffect(() => {
    if (hasVariants && variants[0] && !selectedColor) {
      setSelectedColor(variants[0].color);
      setSelectedStorage(variants[0].storage);
    }
  }, [hasVariants, variants, selectedColor]);

  useEffect(() => {
    if (storagesForColor.length && !storagesForColor.includes(selectedStorage)) {
      setSelectedStorage(storagesForColor[0]);
    }
  }, [storagesForColor, selectedStorage]);

  const activeVariant =
    variants.find((variant) => variant.color === selectedColor && variant.storage === selectedStorage) || null;
  const variantStock = hasVariants ? activeVariant?.stock ?? 0 : product.stock || 0;
  const priceChangePct = getPriceChangePct(product.priceHistory || []);
  const sevenDayDrop = getSevenDayDrop(product.priceHistory || [], product.price);
  const stockStatus = getStockStatus(variantStock);
  const imageUrl = activeVariant?.imageUrl || product.imageUrl;

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardActionArea
        component={Link}
        href={`/product/${product._id}`}
        sx={{ alignItems: 'stretch' }}
      >
        <Box
          sx={{
            height: 180,
            borderRadius: '16px 16px 0 0',
            background: imageUrl
              ? `url(${imageUrl}) center/cover no-repeat`
              : 'linear-gradient(135deg, rgba(0,210,255,0.25), rgba(157,80,187,0.25))'
          }}
        />
        <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Box display="flex" justifyContent="space-between" alignItems="start" gap={1}>
          <Typography variant="h6" component="div" fontWeight={600}>
            {renderHighlighted(product.name, highlightTerms)}
          </Typography>
          {product.score !== undefined && (
            <Tooltip title="This score is calculated based on keyword density in the title and description." arrow>
              <Chip
                label={`Match: ${Number(product.score).toFixed(2)}`}
                size="small"
                color="primary"
                variant="outlined"
              />
            </Tooltip>
          )}
        </Box>
        <Typography color="text.secondary" variant="body2">
          {product.brand} • {product.price} DZD
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {renderHighlighted(product.description, highlightTerms)}
        </Typography>

        {hasVariants && (
          <Box
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            <Stack spacing={1}>
              {colors.length > 4 ? (
                <FormControl size="small" fullWidth>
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
                  size="small"
                  value={selectedColor}
                  exclusive
                  onChange={(event, value) => {
                    if (value) setSelectedColor(value);
                  }}
                >
                  {colors.map((color) => (
                    <ToggleButton key={color} value={color}>
                      {color}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
              )}

              {storagesForColor.length > 4 ? (
                <FormControl size="small" fullWidth>
                  <InputLabel>Storage</InputLabel>
                  <Select
                    label="Storage"
                    value={selectedStorage}
                    onChange={(event) => setSelectedStorage(event.target.value)}
                  >
                    {storagesForColor.map((storage) => (
                      <MenuItem key={storage} value={storage}>
                        {storage}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              ) : (
                <ToggleButtonGroup
                  size="small"
                  value={selectedStorage}
                  exclusive
                  onChange={(event, value) => {
                    if (value) setSelectedStorage(value);
                  }}
                >
                  {storagesForColor.map((storage) => (
                    <ToggleButton key={storage} value={storage}>
                      {storage}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
              )}
            </Stack>
          </Box>
        )}
        <Box display="flex" alignItems="center" gap={1}>
          <Rating size="small" value={product.rating?.avg || 0} precision={0.1} readOnly />
          <Typography variant="caption" color="text.secondary">
            {product.rating?.count || 0} reviews
          </Typography>
        </Box>

        <Box mt={1} display="flex" flexWrap="wrap" gap={0.5}>
          {product.specs?.storage?.map((s) => (
            <Chip key={s} label={s} size="small" sx={{ mr: 0.5 }} />
          ))}
          {product.tags?.slice(0, 2).map((tag) => (
            <Chip key={tag} label={tag} size="small" variant="outlined" />
          ))}
          {sevenDayDrop !== null && (
            <Chip
              label={`? ${sevenDayDrop.toFixed(1)}% (7d avg)`}
              size="small"
              color="secondary"
              variant="filled"
            />
          )}
          {sevenDayDrop === null && priceChangePct < 0 && (
            <Chip
              label={`Price Drop ${Math.abs(priceChangePct).toFixed(1)}%`}
              size="small"
              color="secondary"
              variant="filled"
            />
          )}
        </Box>

        <Box mt="auto" display="flex" justifyContent="space-between" alignItems="center" gap={2}>
          <Typography
            variant="caption"
            color={stockStatus.color}
            className={stockStatus.pulse ? 'stock-pulse' : undefined}
          >
            {stockStatus.label}
          </Typography>
          <Button
            size="small"
            variant={isCompared ? 'contained' : 'outlined'}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onToggleCompare(product);
            }}
          >
            {isCompared ? 'Selected' : 'Compare'}
          </Button>
        </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

