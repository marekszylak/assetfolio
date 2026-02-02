'use client';

import {
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Button,
} from '@mui/material';
import { ASSET_TYPES } from '@/constants/assetTypes';
import type { AssetType } from '@/store/apiSlice';

export interface AssetFormState {
  type: AssetType;
  symbol: string;
  amount: string;
  currency: string;
  description: string;
}

const DEFAULT_FORM: AssetFormState = {
  type: 'STOCK',
  symbol: '',
  amount: '',
  currency: 'USD',
  description: '',
};

interface AssetFormProps {
  form: AssetFormState;
  onChange: (form: AssetFormState) => void;
  onSubmit: () => void;
  disabled?: boolean;
}

export const DEFAULT_ASSET_FORM = DEFAULT_FORM;

export function AssetForm({ form, onChange, onSubmit, disabled }: AssetFormProps) {
  const canSubmit = form.symbol.trim() && form.amount.trim();

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 3 }}>
        <FormControl fullWidth size="small">
          <InputLabel>Type</InputLabel>
          <Select
            value={form.type}
            label="Type"
            onChange={(e) => onChange({ ...form, type: e.target.value as AssetType })}
          >
            {ASSET_TYPES.map((t) => (
              <MenuItem key={t.value} value={t.value}>
                {t.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Grid>
      <Grid size={{ xs: 12, sm: 2 }}>
        <TextField
          size="small"
          label="Symbol"
          placeholder="AAPL, BTC, XAU, XAG"
          value={form.symbol}
          onChange={(e) => onChange({ ...form, symbol: e.target.value })}
          fullWidth
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 2 }}>
        <TextField
          size="small"
          type="number"
          label="Amount"
          value={form.amount}
          onChange={(e) => onChange({ ...form, amount: e.target.value })}
          fullWidth
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 2 }}>
        <TextField
          size="small"
          label="Currency"
          value={form.currency}
          onChange={(e) => onChange({ ...form, currency: e.target.value })}
          fullWidth
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 2 }}>
        <Button
          variant="contained"
          onClick={onSubmit}
          disabled={!canSubmit || disabled}
          fullWidth
        >
          Add
        </Button>
      </Grid>
      <Grid size={{ xs: 12 }}>
        <TextField
          size="small"
          label="Description (optional)"
          placeholder="e.g. Long-term investment"
          value={form.description}
          onChange={(e) => onChange({ ...form, description: e.target.value })}
          fullWidth
          multiline
          maxRows={2}
        />
      </Grid>
    </Grid>
  );
}
