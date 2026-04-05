'use client';

import { Box, Slider, Typography, FormGroup, FormControlLabel, Checkbox, Paper, TextField } from '@mui/material';

export default function FilterSidebar({
  price,
  setPrice,
  brands,
  selectedBrands,
  setSelectedBrands,
  tag,
  setTag,
  inStockOnly,
  setInStockOnly
}) {
  return (
    <Paper sx={{ p: 3, position: 'sticky', top: 20 }}>
      <Typography variant="h6" fontWeight="700" gutterBottom color="primary">
        Filters
      </Typography>

      <Box sx={{ mb: 4 }}>
        <Typography gutterBottom>Max Price: {price} DZD</Typography>
        <Slider
          value={price}
          onChange={(e, val) => setPrice(Array.isArray(val) ? val[0] : val)}
          max={300000}
          step={5000}
          valueLabelDisplay="auto"
        />
      </Box>

      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle1" fontWeight="600" gutterBottom>
          Brand
        </Typography>
        <FormGroup>
          {brands.map((brand) => (
            <FormControlLabel
              key={brand}
              control={
                <Checkbox
                  checked={selectedBrands.includes(brand)}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...selectedBrands, brand]
                      : selectedBrands.filter((b) => b !== brand);
                    setSelectedBrands(next);
                  }}
                />
              }
              label={brand}
            />
          ))}
        </FormGroup>
      </Box>

      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle1" fontWeight="600" gutterBottom>
          Tag
        </Typography>
        <TextField
          fullWidth
          size="small"
          placeholder="e.g. camera"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
        />
      </Box>

      <FormControlLabel
        control={<Checkbox checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />}
        label="In stock only"
      />
    </Paper>
  );
}

