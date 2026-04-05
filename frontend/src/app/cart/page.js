'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Grid,
  IconButton,
  Paper,
  TextField,
  Typography,
  Alert,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import { checkout } from '@/lib/api';
import { clearCart, getCart, listenToCart, removeFromCart, updateCartItem } from '@/lib/cart';

export default function CartPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('success');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('DAHABIYA');
  const [orderSummary, setOrderSummary] = useState(null);

  useEffect(() => {
    const load = () => setItems(getCart());
    load();
    return listenToCart(load);
  }, []);

  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const handleRemove = (item) => {
    const next = removeFromCart(item.id, item.variantId);
    setItems(next);
    setNoticeType('success');
    setNotice(`Removed ${item.name} from your cart.`);
  };

  const handleQuantityChange = (item, value) => {
    const raw = Number.parseInt(value, 10);
    const max = item.variantStock ? Math.max(1, item.variantStock) : null;
    const nextQty = Math.max(1, Number.isNaN(raw) ? 1 : raw);
    const clampedQty = max ? Math.min(nextQty, max) : nextQty;
    const next = updateCartItem(item.id, item.variantId, clampedQty);
    setItems(next);
    if (max && nextQty > max) {
      setNoticeType('warning');
      setNotice(`Update cart: ${item.name} max stock is ${max}. Quantity adjusted.`);
    }
  };

  const generatePdf = async (summary) => {
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text('SmartLab Order Summary', 14, 20);
      doc.setFontSize(10);
      doc.text(`Date: ${summary.date.toLocaleString()}`, 14, 28);
      doc.text(`Payment: ${summary.paymentMethod}`, 14, 34);
      doc.text(`Total: ${summary.total.toLocaleString()} DZD`, 14, 40);

      let y = 52;
      doc.setFontSize(12);
      doc.text('Items', 14, y);
      y += 8;
      doc.setFontSize(10);
      summary.items.forEach((item) => {
        const variantLabel = [item.color, item.storage].filter(Boolean).join(' / ');
        const line = `${item.quantity} x ${item.name} ${variantLabel ? `(${variantLabel})` : ''}`;
        doc.text(line, 14, y);
        doc.text(`${item.lineTotal.toLocaleString()} DZD`, 160, y, { align: 'right' });
        y += 6;
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
      });

      doc.save(`order-summary-${Date.now()}.pdf`);
    } catch (pdfError) {
      console.error('PDF generation failed', pdfError);
      setError('Could not generate PDF summary. Please try again.');
    }
  };

  const handleCheckout = async () => {
    setLoading(true);
    setError('');
    setNotice('');
    setReceipt([]);
    try {
      const summaryItems = items.map((item) => ({
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        color: item.color,
        storage: item.storage,
        lineTotal: item.price * item.quantity
      }));
      const payload = {
        items: items.map((item) => ({
          productId: item.id,
          variantId: item.variantId,
          quantity: item.quantity
        }))
      };
      const response = await checkout(payload);
      const totalPaid = response?.data?.total ?? total;
      setReceipt(response?.data?.items || []);
      const summary = {
        items: summaryItems,
        total: totalPaid,
        paymentMethod,
        date: new Date()
      };
      setOrderSummary(summary);
      clearCart();
      setItems([]);
      setNoticeType('success');
      setNotice(
        `${paymentMethod} payment confirmed: ${totalPaid.toLocaleString()} DZD is now cleared from your cart.`
      );
      await generatePdf(summary);
    } catch (checkoutError) {
      setError(checkoutError?.response?.data?.message || 'Checkout failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2} mb={3}>
        <Box>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            Your Cart
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Review, edit, and checkout your selected smartphones.
          </Typography>
        </Box>
        <Button component={Link} href="/" variant="outlined">
          Back to catalog
        </Button>
      </Box>

      {notice && (
        <Alert
          severity={noticeType}
          sx={{
            mb: 3,
            borderRadius: 3,
            background: 'linear-gradient(120deg, rgba(0,210,255,0.2), rgba(157,80,187,0.2))'
          }}
        >
          {notice}
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
          {error}
        </Alert>
      )}

      {items.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" gutterBottom>
            Your cart is empty.
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Browse the catalog and add a few phones to get started.
          </Typography>
          <Button component={Link} href="/" variant="contained">
            Explore store
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                Items
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Box display="flex" flexDirection="column" gap={2}>
                {items.map((item) => (
                  <Paper key={`${item.id}-${item.variantId || 'default'}`} sx={{ p: 2 }}>
                    <Grid container spacing={2} alignItems="center">
                      <Grid item xs={12} sm={3}>
                        <Box
                          component="img"
                          src={
                            item.imageUrl ||
                            'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80'
                          }
                          alt={item.name}
                          sx={{
                            width: '100%',
                            height: 120,
                            objectFit: 'cover',
                            borderRadius: 2
                          }}
                        />
                      </Grid>
                      <Grid item xs={12} sm={5}>
                        <Typography variant="subtitle1" fontWeight={600}>
                          {item.name}
                        </Typography>
                        {(item.color || item.storage) && (
                          <Box display="flex" gap={1} flexWrap="wrap" mt={1}>
                            {item.color && <Chip label={item.color} size="small" />}
                            {item.storage && <Chip label={item.storage} size="small" variant="outlined" />}
                          </Box>
                        )}
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                          Price: {item.price.toLocaleString()} DZD
                        </Typography>
                      </Grid>
                      <Grid item xs={6} sm={2}>
                        <TextField
                          label="Qty"
                          size="small"
                          type="number"
                          value={item.quantity}
                          onChange={(event) => handleQuantityChange(item, event.target.value)}
                          inputProps={{ min: 1, max: item.variantStock || undefined }}
                        />
                        {item.variantStock && (
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                            Max {item.variantStock}
                          </Typography>
                        )}
                      </Grid>
                      <Grid item xs={6} sm={2} display="flex" flexDirection="column" alignItems="flex-end">
                        <Typography variant="subtitle1" fontWeight={600}>
                          {(item.price * item.quantity).toLocaleString()} DZD
                        </Typography>
                        <IconButton onClick={() => handleRemove(item)} aria-label="remove">
                          <DeleteIcon />
                        </IconButton>
                      </Grid>
                    </Grid>
                  </Paper>
                ))}
              </Box>
            </Paper>
          </Grid>
          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 3, position: 'sticky', top: 24 }}>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                Order Summary
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Box sx={{ mb: 2 }}>
                <FormLabel sx={{ fontSize: 12, color: 'text.secondary' }}>Payment method</FormLabel>
                <RadioGroup
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                >
                  <FormControlLabel value="DAHABIYA" control={<Radio />} label="DAHABIYA" />
                </RadioGroup>
                <Typography variant="caption" color="text.secondary">
                  More payment methods coming soon.
                </Typography>
              </Box>
              <Box display="flex" justifyContent="space-between" mb={1}>
                <Typography variant="body2" color="text.secondary">
                  Items
                </Typography>
                <Typography variant="body2">{items.length}</Typography>
              </Box>
              <Box display="flex" justifyContent="space-between" mb={2}>
                <Typography variant="body1" fontWeight={600}>
                  Total
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {total.toLocaleString()} DZD
                </Typography>
              </Box>
              <Button
                variant="contained"
                startIcon={<ShoppingBagIcon />}
                fullWidth
                onClick={handleCheckout}
                disabled={loading}
              >
                {loading ? 'Processing...' : 'Checkout'}
              </Button>
            </Paper>
          </Grid>
        </Grid>
      )}

      {receipt.length > 0 && (
        <Paper sx={{ mt: 4, p: 3 }}>
          <Typography variant="h6" fontWeight={600} gutterBottom>
            Receipt Details
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Box display="flex" flexDirection="column" gap={1}>
            {receipt.map((item, index) => (
              <Box key={`${item.productId}-${index}`} display="flex" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  {item.quantity} × {item.price.toLocaleString()} DZD
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {item.lineTotal.toLocaleString()} DZD
                </Typography>
              </Box>
            ))}
          </Box>
          {orderSummary && (
            <Box mt={2}>
              <Button variant="outlined" onClick={() => generatePdf(orderSummary)}>
                Download PDF summary
              </Button>
            </Box>
          )}
        </Paper>
      )}
    </Container>
  );
}
