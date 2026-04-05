'use client';

import { Space_Grotesk, IBM_Plex_Sans } from 'next/font/google';
import { ThemeModeProvider } from '@/theme/ThemeModeProvider';
import QueryProvider from '@/lib/QueryProvider';
import '@/styles/globals.css';

const displayFont = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-display'
});

const bodyFont = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-body'
});

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${displayFont.variable} ${bodyFont.variable}`}>
        <div className="app-ambient glass-grid" />
        <ThemeModeProvider>
          <QueryProvider>{children}</QueryProvider>
        </ThemeModeProvider>
      </body>
    </html>
  );
}
