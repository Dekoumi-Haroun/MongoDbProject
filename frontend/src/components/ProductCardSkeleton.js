'use client';

import { Card, CardContent, Skeleton, Box } from '@mui/material';

export default function ProductCardSkeleton() {
  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Skeleton variant="rectangular" height={180} />
      <CardContent>
        <Skeleton height={28} width="70%" />
        <Skeleton height={18} width="50%" />
        <Skeleton height={60} />
        <Box display="flex" gap={1} mt={2}>
          <Skeleton variant="rounded" height={24} width={60} />
          <Skeleton variant="rounded" height={24} width={60} />
          <Skeleton variant="rounded" height={24} width={60} />
        </Box>
      </CardContent>
    </Card>
  );
}
