'use client';

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';

const parseNumber = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return value;
  const match = String(value).match(/[\d.]+/);
  return match ? Number(match[0]) : null;
};

const buildRows = () => [
  {
    label: 'Price',
    better: 'lower',
    get: (item) => ({
      display: item?.price ? `${item.price} DZD` : '-',
      numeric: item?.price ?? null
    })
  },
  {
    label: 'RAM',
    better: 'higher',
    get: (item) => ({
      display: item?.specs?.ram || '-',
      numeric: parseNumber(item?.specs?.ram)
    })
  },
  {
    label: 'Storage',
    better: 'higher',
    get: (item) => {
      const list = item?.specs?.storage || [];
      const numericValues = list.map(parseNumber).filter((value) => value !== null);
      return {
        display: list.length ? list.join(', ') : '-',
        numeric: numericValues.length ? Math.max(...numericValues) : null
      };
    }
  },
  {
    label: 'Battery',
    better: 'higher',
    get: (item) => ({
      display: item?.specs?.battery || '-',
      numeric: parseNumber(item?.specs?.battery)
    })
  },
  {
    label: 'Display',
    better: 'higher',
    get: (item) => ({
      display: item?.specs?.display || '-',
      numeric: parseNumber(item?.specs?.display)
    })
  },
  {
    label: 'Camera',
    better: 'higher',
    get: (item) => ({
      display: item?.specs?.camera || '-',
      numeric: parseNumber(item?.specs?.camera)
    })
  },
  {
    label: 'Rating',
    better: 'higher',
    get: (item) => ({
      display: item?.rating?.avg ? `${item.rating.avg} / 5` : '-',
      numeric: item?.rating?.avg ?? null
    })
  },
  {
    label: 'Stock',
    better: 'higher',
    get: (item) => ({
      display: item?.stock ?? '-',
      numeric: item?.stock ?? null
    })
  },
  {
    label: 'Tags',
    better: null,
    get: (item) => ({
      display: item?.tags?.length ? item.tags.join(', ') : '-',
      numeric: null
    })
  }
];

const pickHighlightIndex = (values, better) => {
  const numericValues = values.map((value, index) => ({ value, index })).filter((entry) => entry.value !== null);
  if (numericValues.length < 2 || !better) {
    return { best: null, worst: null };
  }

  const sorted = [...numericValues].sort((a, b) => a.value - b.value);
  if (better === 'higher') {
    return { best: sorted[sorted.length - 1].index, worst: sorted[0].index };
  }

  return { best: sorted[0].index, worst: sorted[sorted.length - 1].index };
};

export default function CompareDialog({ open, onClose, items }) {
  const rows = buildRows();

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Compare Smartphones</DialogTitle>
      <DialogContent>
        {items.length < 2 ? (
          <Typography variant="body2" color="text.secondary">
            Select at least two products to compare.
          </Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: '22%' }}>Spec</TableCell>
                {items.map((item) => (
                  <TableCell key={item._id} align="center">
                    {item.name}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => {
                const rowValues = items.map((item) => row.get(item));
                const numericValues = rowValues.map((value) => value.numeric);
                const { best, worst } = pickHighlightIndex(numericValues, row.better);

                return (
                  <TableRow key={row.label} hover>
                    <TableCell sx={{ color: 'text.secondary' }}>{row.label}</TableCell>
                    {rowValues.map((value, index) => (
                      <TableCell
                        key={`${row.label}-${index}`}
                        align="center"
                        sx={{
                          bgcolor:
                            best === index
                              ? 'rgba(41,214,155,0.18)'
                              : worst === index
                                ? 'rgba(255,99,99,0.15)'
                                : 'transparent'
                        }}
                      >
                        {value.display}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
