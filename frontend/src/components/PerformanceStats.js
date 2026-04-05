'use client';

import { Box, Typography, Paper } from '@mui/material';

export default function PerformanceStats({ stats = [] }) {
  const maxSold = Math.max(...stats.map((s) => s.totalSold || 0), 1);
  const maxPrice = Math.max(...stats.map((s) => s.avgPrice || 0), 1);

  return (
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Most Popular Brands
        </Typography>
        {stats.slice(0, 5).map((item) => (
          <Box key={item.brand} sx={{ mb: 1.5 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="body2">{item.brand}</Typography>
              <Typography variant="caption" color="text.secondary">
                {item.totalSold} sold
              </Typography>
            </Box>
            <Box
              sx={{
                height: 8,
                borderRadius: 8,
                bgcolor: 'rgba(255,255,255,0.1)',
                overflow: 'hidden'
              }}
            >
              <Box
                sx={{
                  height: '100%',
                  width: `${(item.totalSold / maxSold) * 100}%`,
                  bgcolor: 'primary.main'
                }}
              />
            </Box>
          </Box>
        ))}
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Average Price by Brand
        </Typography>
        {stats.slice(0, 5).map((item) => (
          <Box key={`${item.brand}-price`} sx={{ mb: 1.5 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="body2">{item.brand}</Typography>
              <Typography variant="caption" color="text.secondary">
                {item.avgPrice} DZD
              </Typography>
            </Box>
            <Box
              sx={{
                height: 8,
                borderRadius: 8,
                bgcolor: 'rgba(255,255,255,0.1)',
                overflow: 'hidden'
              }}
            >
              <Box
                sx={{
                  height: '100%',
                  width: `${(item.avgPrice / maxPrice) * 100}%`,
                  bgcolor: 'secondary.main'
                }}
              />
            </Box>
          </Box>
        ))}
      </Paper>
    </Box>
  );
}

