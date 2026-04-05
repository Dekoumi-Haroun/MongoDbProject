'use client';

import { useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
  Stack,
  Alert,
  Divider,
  LinearProgress
} from '@mui/material';
import { PieChart } from '@mui/x-charts/PieChart';
import AddIcon from '@mui/icons-material/Add';
import UploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';
import { uploadToCloudinary } from '@/lib/cloudinary';

const emptyForm = {
  name: '',
  brand: '',
  price: '',
  stock: '',
  description: '',
  tags: '',
  imageUrl: '',
  ram: '',
  storage: '',
  battery: '',
  display: '',
  chipset: '',
  camera: '',
  variants: []
};

export function AdminDashboard({
  products,
  lowStock,
  brandStats,
  revenue,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onLogin,
  onLogout,
  loginError,
  loginLoading,
  authUser
}) {
  const [openAdd, setOpenAdd] = useState(false);
  const [openEdit, setOpenEdit] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [uploading, setUploading] = useState(false);

  const lowStockIds = useMemo(() => new Set(lowStock.map((item) => item._id)), [lowStock]);
  const pieColors = [
    '#00D2FF',
    '#FF6B6B',
    '#FFD166',
    '#06D6A0',
    '#118AB2',
    '#9B5DE5',
    '#F15BB5',
    '#FEE440',
    '#00BBF9',
    '#00F5D4'
  ];

  const pieData = useMemo(
    () =>
      brandStats.map((item, index) => ({
        id: index,
        value: item.count,
        label: item.brand,
        color: pieColors[index % pieColors.length]
      })),
    [brandStats]
  );

  const resetForm = () => {
    setForm(emptyForm);
    setEditId(null);
  };

  const handleSave = async () => {
    const cleanedVariants = (form.variants || [])
      .map((variant) => ({
        color: variant.color?.trim(),
        storage: variant.storage?.trim(),
        stock: Number(variant.stock),
        imageUrl: variant.imageUrl?.trim()
      }))
      .filter((variant) => variant.color && variant.storage && Number.isFinite(variant.stock));

    const variantStorages = [
      ...new Set(cleanedVariants.map((variant) => variant.storage))
    ];
    const storageFromForm = form.storage
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const storageOptions = storageFromForm.length ? storageFromForm : variantStorages;

    const payload = {
      name: form.name,
      brand: form.brand,
      price: Number(form.price),
      stock: Number(form.stock),
      description: form.description,
      imageUrl: form.imageUrl,
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      variants: cleanedVariants,
      specs: {
        ram: form.ram,
        storage: storageOptions,
        battery: form.battery,
        display: form.display,
        chipset: form.chipset,
        camera: form.camera
      }
    };

    if (editId) {
      await onUpdateProduct(editId, payload);
      setOpenEdit(false);
    } else {
      await onAddProduct(payload);
      setOpenAdd(false);
    }

    resetForm();
  };

  const openEditDialog = (product) => {
    setEditId(product._id);
    setForm({
      name: product.name || '',
      brand: product.brand || '',
      price: product.price || '',
      stock: product.stock || '',
      description: product.description || '',
      imageUrl: product.imageUrl || '',
      tags: (product.tags || []).join(', '),
      ram: product.specs?.ram || '',
      storage: (product.specs?.storage || []).join(', '),
      battery: product.specs?.battery || '',
      display: product.specs?.display || '',
      chipset: product.specs?.chipset || '',
      camera: product.specs?.camera || '',
      variants: (product.variants || []).map((variant) => ({
        color: variant.color || '',
        storage: variant.storage || '',
        stock: variant.stock ?? 0,
        imageUrl: variant.imageUrl || ''
      }))
    });
    setOpenEdit(true);
  };

  const handleImageUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadToCloudinary(file);
      setForm((prev) => ({ ...prev, imageUrl: url }));
    } catch (error) {
      console.error(error);
    } finally {
      setUploading(false);
    }
  };

  if (!authUser) {
    return (
      <Paper sx={{ p: 4 }}>
        <Typography variant="h5" fontWeight="700" gutterBottom>
          Admin Sign In
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Use your admin credentials to unlock inventory tools.
        </Typography>
        <Stack spacing={2} maxWidth={360}>
          {loginError && <Alert severity="error">{loginError}</Alert>}
          <TextField
            label="Email"
            value={loginForm.email}
            onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
          />
          <TextField
            label="Password"
            type="password"
            value={loginForm.password}
            onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
          />
          <Button variant="contained" onClick={() => onLogin(loginForm)}>
            {loginLoading ? 'Signing In...' : 'Sign In'}
          </Button>
        </Stack>
      </Paper>
    );
  }

  if (authUser.role !== 'admin') {
    return (
      <Paper sx={{ p: 4 }}>
        <Typography variant="h6" gutterBottom>
          Access denied
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Your account does not have admin permissions.
        </Typography>
        <Button variant="outlined" onClick={onLogout}>
          Sign Out
        </Button>
      </Paper>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h5" fontWeight="bold">
            Inventory Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Welcome back, {authUser.name} ({authUser.role}).
          </Typography>
        </Box>
        <Box display="flex" gap={2} alignItems="center">
          <Chip
            label="Admin"
            color="secondary"
            variant="outlined"
            sx={{ fontWeight: 600, letterSpacing: 0.3 }}
          />
          <Button variant="outlined" onClick={onLogout}>
            Sign Out
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} sx={{ borderRadius: 10 }} onClick={() => setOpenAdd(true)}>
            Add Smartphone
          </Button>
        </Box>
      </Box>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Divider sx={{ mb: 2 }} />
        <Box display="grid" gap={3} gridTemplateColumns={{ xs: '1fr', md: '1fr 1fr' }}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Revenue Potential
            </Typography>
            <Typography variant="h4" fontWeight={700}>
              {revenue?.totalValue?.toLocaleString() || 0} DZD
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {revenue?.totalStock || 0} units across {revenue?.totalProducts || 0} products
            </Typography>
          </Paper>
          <Paper sx={{ p: 2 }}>
            {pieData.length === 0 ? (
              <Typography variant="caption" color="text.secondary">
                No brand data yet.
              </Typography>
            ) : (
              <PieChart
                series={[
                  {
                    data: pieData,
                    innerRadius: 30,
                    outerRadius: 90,
                    paddingAngle: 2,
                    arcLabel: (item) => item.label,
                    arcLabelMinAngle: 5
                  }
                ]}
                height={180}
              />
            )}
          </Paper>
        </Box>
      </Paper>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="subtitle1" fontWeight={600} gutterBottom>
          Low Stock Alerts
        </Typography>
        <Box display="flex" gap={1} flexWrap="wrap">
          {lowStock.length === 0 && <Chip label="All good" color="success" variant="outlined" />}
          {lowStock.map((item) => (
            <Chip key={item._id} label={`${item.name} (${item.stock})`} color="warning" />
          ))}
        </Box>
      </Paper>

      <Paper sx={{ overflow: 'hidden' }}>
        <Table>
          <TableHead sx={{ bgcolor: 'rgba(255,255,255,0.05)' }}>
            <TableRow>
              <TableCell>Model</TableCell>
              <TableCell>Brand</TableCell>
              <TableCell>Price</TableCell>
              <TableCell>Stock</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {products.map((p) => (
              <TableRow key={p._id} hover>
                <TableCell>{p.name}</TableCell>
                <TableCell>{p.brand}</TableCell>
                <TableCell>{p.price} DZD</TableCell>
                <TableCell>{p.stock}</TableCell>
                <TableCell>
                  {lowStockIds.has(p._id) ? (
                    <Typography color="error" variant="caption">
                      LOW STOCK
                    </Typography>
                  ) : (
                    <Typography color="success.main" variant="caption">
                      HEALTHY
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="right">
                  <Box display="flex" gap={1} justifyContent="flex-end">
                    <Button size="small" variant="outlined" onClick={() => openEditDialog(p)}>
                      Edit
                    </Button>
                    <Button
                      size="small"
                      color="error"
                      variant="outlined"
                      onClick={() => {
                        if (window.confirm(`Delete ${p.name}?`)) {
                          onDeleteProduct(p);
                        }
                      }}
                    >
                      Delete
                    </Button>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={openAdd} onClose={() => setOpenAdd(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Smartphone</DialogTitle>
        <DialogContent>
          <FormFields form={form} setForm={setForm} uploading={uploading} onUpload={handleImageUpload} />
          {uploading && <LinearProgress sx={{ mt: 2 }} />}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenAdd(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openEdit} onClose={() => setOpenEdit(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Smartphone</DialogTitle>
        <DialogContent>
          <FormFields form={form} setForm={setForm} uploading={uploading} onUpload={handleImageUpload} />
          {uploading && <LinearProgress sx={{ mt: 2 }} />}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenEdit(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave}>
            Update
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function FormFields({ form, setForm, uploading, onUpload }) {
  const variants = form.variants || [];
  const [bulkText, setBulkText] = useState('');

  const updateVariant = (index, key, value) => {
    const next = variants.map((variant, idx) =>
      idx === index ? { ...variant, [key]: value } : variant
    );
    setForm({ ...form, variants: next });
  };

  const addVariant = () => {
    setForm({
      ...form,
      variants: [...variants, { color: '', storage: '', stock: 0, imageUrl: '' }]
    });
  };

  const removeVariant = (index) => {
    setForm({
      ...form,
      variants: variants.filter((_, idx) => idx !== index)
    });
  };

  const totalVariantStock = variants.reduce(
    (sum, variant) => sum + (Number(variant.stock) || 0),
    0
  );

  const handleBulkImport = () => {
    const lines = bulkText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const imported = lines
      .map((line) => line.split(',').map((part) => part.trim()))
      .map(([color, storage, stock, imageUrl]) => ({
        color,
        storage,
        stock: Number(stock),
        imageUrl: imageUrl || ''
      }))
      .filter((variant) => variant.color && variant.storage && Number.isFinite(variant.stock));

    if (imported.length === 0) return;

    setForm({ ...form, variants: [...variants, ...imported] });
    setBulkText('');
  };

  return (
    <Box sx={{ display: 'grid', gap: 2, mt: 1 }}>
      <TextField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <TextField label="Brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
      <TextField label="Price" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
      <TextField
        label="Stock"
        type="number"
        value={form.stock}
        onChange={(e) => setForm({ ...form, stock: e.target.value })}
        helperText={
          variants.length > 0
            ? `Variants total: ${totalVariantStock} (stock will auto-sync)`
            : 'Used when no variants are provided'
        }
      />
      <TextField
        label="Description"
        multiline
        minRows={2}
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
      />
      <TextField
        label="Tags (comma separated)"
        value={form.tags}
        onChange={(e) => setForm({ ...form, tags: e.target.value })}
      />

      <Box>
        <TextField
          label="Image URL"
          value={form.imageUrl}
          onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
          fullWidth
        />
        <Button
          component="label"
          variant="outlined"
          startIcon={<UploadIcon />}
          sx={{ mt: 1 }}
          disabled={uploading}
        >
          Upload Image
          <input
            hidden
            type="file"
            accept="image/*"
            onChange={(e) => onUpload(e.target.files?.[0])}
          />
        </Button>
      </Box>

      <TextField label="RAM" value={form.ram} onChange={(e) => setForm({ ...form, ram: e.target.value })} />
      <TextField
        label="Storage (comma separated)"
        value={form.storage}
        onChange={(e) => setForm({ ...form, storage: e.target.value })}
      />
      <TextField label="Battery" value={form.battery} onChange={(e) => setForm({ ...form, battery: e.target.value })} />
      <TextField label="Display" value={form.display} onChange={(e) => setForm({ ...form, display: e.target.value })} />
      <TextField label="Chipset" value={form.chipset} onChange={(e) => setForm({ ...form, chipset: e.target.value })} />
      <TextField label="Camera" value={form.camera} onChange={(e) => setForm({ ...form, camera: e.target.value })} />

      <Divider sx={{ my: 1 }} />
      <Typography variant="subtitle2">Variants (color + storage + stock)</Typography>
      <Typography variant="caption" color="text.secondary">
        Add as many variants as you need. Stock will be summed automatically.
      </Typography>
      {variants.map((variant, index) => (
        <Box
          key={`variant-${index}`}
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 120px 1fr auto' },
            gap: 1
          }}
        >
          <TextField
            label="Color"
            value={variant.color}
            onChange={(e) => updateVariant(index, 'color', e.target.value)}
          />
          <TextField
            label="Storage"
            value={variant.storage}
            onChange={(e) => updateVariant(index, 'storage', e.target.value)}
          />
          <TextField
            label="Stock"
            type="number"
            value={variant.stock}
            onChange={(e) => updateVariant(index, 'stock', e.target.value)}
          />
          <TextField
            label="Image URL"
            value={variant.imageUrl || ''}
            onChange={(e) => updateVariant(index, 'imageUrl', e.target.value)}
          />
          <Button
            color="error"
            variant="outlined"
            onClick={() => removeVariant(index)}
            sx={{ minWidth: 48 }}
          >
            <DeleteIcon fontSize="small" />
          </Button>
        </Box>
      ))}
      <Button variant="outlined" onClick={addVariant}>
        Add Variant
      </Button>

      <Divider sx={{ my: 1 }} />
      <Typography variant="subtitle2">Bulk Import Variants</Typography>
      <Typography variant="caption" color="text.secondary">
        Paste one variant per line: color, storage, stock, imageUrl (imageUrl optional).
      </Typography>
      <TextField
        multiline
        minRows={3}
        placeholder="Midnight, 128GB, 5, https://...jpg"
        value={bulkText}
        onChange={(e) => setBulkText(e.target.value)}
      />
      <Button variant="outlined" onClick={handleBulkImport}>
        Import Variants
      </Button>
    </Box>
  );
}
