'use client';

import { Card, CardContent, CardActions, Box, Typography, Button, IconButton } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import type { Portfolio } from '@/store/apiSlice';

interface PortfolioCardProps {
  portfolio: Portfolio;
  onManage: (portfolio: Portfolio) => void;
  onDelete: (id: string) => void;
}

export function PortfolioCard({ portfolio, onManage, onDelete }: PortfolioCardProps) {
  return (
    <Card>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography variant="h6">{portfolio.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {portfolio.assets.length} asset(s)
            </Typography>
          </Box>
          <CardActions>
            <Button size="small" onClick={() => onManage(portfolio)}>
              Manage
            </Button>
            <IconButton size="small" color="error" onClick={() => onDelete(portfolio.id)}>
              <DeleteIcon />
            </IconButton>
          </CardActions>
        </Box>
      </CardContent>
    </Card>
  );
}
