'use client';

import { Drawer, Box, Typography, Chip, Button, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

export default function CompareDrawer({ open, onClose, items, onRemove, onOpenCompare }) {
  return (
    <Drawer anchor="bottom" open={open} onClose={onClose} PaperProps={{ sx: { p: 2 } }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6">Comparison Drawer</Typography>
        <IconButton onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Add up to 3 smartphones for a detailed spec comparison.
      </Typography>

      <Box display="flex" gap={1} flexWrap="wrap" mb={3}>
        {items.length === 0 && <Chip label="No items selected" variant="outlined" />}
        {items.map((item) => (
          <Chip
            key={item._id}
            label={item.name}
            onDelete={() => onRemove(item)}
            color="primary"
            variant="outlined"
          />
        ))}
      </Box>

      <Box display="flex" justifyContent="flex-end" gap={2}>
        <Button variant="outlined" onClick={onClose}>
          Keep Browsing
        </Button>
        <Button variant="contained" disabled={items.length < 2} onClick={onOpenCompare}>
          Compare Now
        </Button>
      </Box>
    </Drawer>
  );
}
