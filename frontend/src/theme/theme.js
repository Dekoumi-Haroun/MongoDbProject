import { createTheme } from '@mui/material/styles';

const baseTheme = {
  shape: { borderRadius: 16 },
  typography: {
    fontFamily: 'var(--font-body)',
    h1: { fontFamily: 'var(--font-display)' },
    h2: { fontFamily: 'var(--font-display)' },
    h3: { fontFamily: 'var(--font-display)' },
    h4: { fontFamily: 'var(--font-display)' },
    h5: { fontFamily: 'var(--font-display)' },
    h6: { fontFamily: 'var(--font-display)' }
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          minHeight: '100vh'
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backdropFilter: 'blur(12px)',
          backgroundImage: 'linear-gradient(135deg, rgba(0,210,255,0.12), rgba(157,80,187,0.08))',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
          boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
          '&:hover': {
            transform: 'translateY(-8px)',
            boxShadow: '0 12px 30px rgba(0, 210, 255, 0.2)'
          }
        }
      }
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backdropFilter: 'blur(10px)',
          backgroundImage: 'linear-gradient(135deg, rgba(15, 25, 45, 0.85), rgba(15, 25, 45, 0.6))',
          border: '1px solid rgba(255, 255, 255, 0.08)'
        }
      }
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600
        }
      }
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 10
        }
      }
    }
  }
};

export const buildTheme = (mode = 'dark') =>
  createTheme({
    ...baseTheme,
    palette: {
      mode: 'dark',
      primary: { main: '#00d2ff' },
      secondary: { main: '#9d50bb' },
      background: {
        default: mode === 'midnight' ? '#0f1b2d' : '#0a192f',
        paper: mode === 'midnight' ? 'rgba(24, 30, 44, 0.85)' : 'rgba(16, 20, 35, 0.75)'
      },
      success: { main: '#29d69b' },
      warning: { main: '#ffb547' }
    }
  });
