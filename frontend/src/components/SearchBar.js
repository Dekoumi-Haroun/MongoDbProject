'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Paper,
  TextField,
  Typography,
  InputAdornment,
  Switch,
  FormControlLabel,
  Chip,
  List,
  ListItemButton,
  ListItemText
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import useDebounce from '@/lib/useDebounce';
import { getSearchSuggestions } from '@/lib/api';

const normalizeQuery = (value) =>
  value
    .replace(/(\S)-(\w)/g, '$1 -$2')
    .replace(/\s+/g, ' ')
    .trim();

export default function SearchBar({
  query,
  setQuery,
  devMode,
  setDevMode,
  strictMode,
  setStrictMode,
  meta,
  loading
}) {
  const totalMatches = meta?.total ?? meta?.count;
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const blurTimeout = useRef(null);

  const debounced = useDebounce(query, 200);
  const suggestionKey = useMemo(() => {
    const trimmed = (debounced || '').trim();
    if (!trimmed) return '';
    const token = trimmed.split(/\s+/)[0];
    return token.replace(/^[-"]+|["]+$/g, '');
  }, [debounced]);

  useEffect(() => {
    if (suggestionKey.length < 2) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    const fetchSuggestions = async () => {
      setLoadingSuggestions(true);
      try {
        const response = await getSearchSuggestions(suggestionKey, { limit: 5 });
        const items = response?.data?.data || response?.data || [];
        setSuggestions(items);
        setOpen(items.length > 0);
      } catch (error) {
        console.error('Suggestion fetch failed', error);
        setSuggestions([]);
        setOpen(false);
      } finally {
        setLoadingSuggestions(false);
      }
    };

    fetchSuggestions();
  }, [suggestionKey]);

  const handleBlur = () => {
    blurTimeout.current = setTimeout(() => setOpen(false), 150);
  };

  const handleFocus = () => {
    if (suggestions.length > 0) setOpen(true);
    if (blurTimeout.current) {
      clearTimeout(blurTimeout.current);
      blurTimeout.current = null;
    }
  };

  return (
    <Paper elevation={0} sx={{ p: 3, mb: 4, position: 'relative', zIndex: 30, overflow: 'visible' }}>
      <Box display="flex" gap={2} flexWrap="wrap" alignItems="center" sx={{ overflow: 'visible' }}>
        <Box sx={{ position: 'relative', flex: 1, minWidth: 240 }}>
          <TextField
            fullWidth
            placeholder="Search smartphones (Use '-' to exclude, e.g., 'Samsung -Galaxy')"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setQuery(normalizeQuery(query));
                setOpen(false);
              }
            }}
            onBlur={handleBlur}
            onFocus={handleFocus}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              )
            }}
            sx={{ bgcolor: 'rgba(10, 15, 28, 0.6)', borderRadius: 2 }}
          />
          {open && (
            <Paper
              sx={{
                position: 'absolute',
                zIndex: 2000,
                left: 0,
                right: 0,
                mt: 1,
                borderRadius: 2,
                overflow: 'hidden',
                boxShadow: '0 20px 40px rgba(0,0,0,0.35)'
              }}
            >
              <List dense>
                {suggestions.map((item) => (
                  <ListItemButton
                    key={item._id || item.name}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setQuery(item.name);
                      setOpen(false);
                    }}
                  >
                    <ListItemText
                      primary={item.name}
                      secondary={`${item.brand} - ${item.price} DZD`}
                    />
                  </ListItemButton>
                ))}
                {suggestions.length === 0 && !loadingSuggestions && (
                  <ListItemButton disabled>
                    <ListItemText primary="No suggestions" />
                  </ListItemButton>
                )}
                {loadingSuggestions && (
                  <ListItemButton disabled>
                    <ListItemText primary="Loading suggestions..." />
                  </ListItemButton>
                )}
              </List>
            </Paper>
          )}
        </Box>
        <FormControlLabel
          control={<Switch checked={devMode} onChange={(e) => setDevMode(e.target.checked)} />}
          label="Dev Mode"
        />
        <FormControlLabel
          control={<Switch checked={strictMode} onChange={(e) => setStrictMode(e.target.checked)} />}
          label="Strict Mode"
        />
        {meta?.executionTimeMs !== undefined && (
          <Chip
            label={`Query: ${meta.executionTimeMs.toFixed(1)} ms`}
            color="secondary"
            variant="outlined"
          />
        )}
        {totalMatches !== undefined && !loading && (
          <Chip label={`${totalMatches} results`} color="primary" variant="outlined" />
        )}
      </Box>
      <Typography variant="caption" sx={{ mt: 1, display: 'block', color: 'text.secondary' }}>
        Tip: You can exclude specific words as required by the project instructions.
      </Typography>
    </Paper>
  );
}
