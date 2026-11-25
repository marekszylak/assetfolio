'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Button,
  Autocomplete,
  CircularProgress,
} from '@mui/material';
import { useTranslation } from '@/hooks/useTranslation';
import { useSearchSymbolsQuery, type AssetType, type SymbolInfo } from '@/store/apiSlice';
import type { TranslationKey } from '@/i18n/en';

export interface AssetFormState {
  type: AssetType;
  symbol: string;
  amount: string;
  purchaseDate: string;
  description: string;
}

const today = () => new Date().toISOString().slice(0, 10);

const DEFAULT_FORM: AssetFormState = {
  type: 'STOCK',
  symbol: '',
  amount: '',
  purchaseDate: today(),
  description: '',
};

interface AssetFormProps {
  form: AssetFormState;
  onChange: (form: AssetFormState) => void;
  onSubmit: () => void;
  disabled?: boolean;
  isEditing?: boolean;
}

export const DEFAULT_ASSET_FORM = DEFAULT_FORM;

const ASSET_TYPE_KEYS: { value: AssetType; labelKey: TranslationKey }[] = [
  { value: 'STOCK', labelKey: 'assetStock' },
  { value: 'CRYPTO', labelKey: 'assetCrypto' },
  { value: 'CASH', labelKey: 'assetCash' },
  { value: 'METAL', labelKey: 'assetMetal' },
];

function useDebounce(value: string, delay: number): string {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

export function AssetForm({ form, onChange, onSubmit, disabled, isEditing }: AssetFormProps) {
  const { t } = useTranslation();
  const [inputValue, setInputValue] = useState('');
  const debouncedSearch = useDebounce(inputValue, 300);

  // For small lists (CASH, METAL) load immediately; for STOCK/CRYPTO require at least 1 char
  const smallList = form.type === 'CASH' || form.type === 'METAL';
  const { data: symbols, isFetching } = useSearchSymbolsQuery(
    { type: form.type, search: debouncedSearch },
    { skip: !smallList && debouncedSearch.length < 1 },
  );

  // Reset symbol when type changes
  const handleTypeChange = (type: AssetType) => {
    onChange({ ...form, type, symbol: '' });
    setInputValue('');
  };

  const options: SymbolInfo[] = useMemo(() => symbols ?? [], [symbols]);

  const canSubmit = form.symbol.trim() && form.amount.trim();

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 3 }}>
        <FormControl fullWidth size="small">
          <InputLabel id="asset-type-label">{t('typeLabel')}</InputLabel>
          <Select
            labelId="asset-type-label"
            id="asset-type"
            value={form.type}
            label={t('typeLabel')}
            onChange={(e) => handleTypeChange(e.target.value as AssetType)}
          >
            {ASSET_TYPE_KEYS.map((at) => (
              <MenuItem key={at.value} value={at.value}>
                {t(at.labelKey)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Grid>
      <Grid size={{ xs: 12, sm: 3 }}>
        <Autocomplete
          size="small"
          freeSolo={false}
          options={options}
          getOptionLabel={(option) =>
            typeof option === 'string' ? option : `${option.symbol} – ${option.name}`
          }
          isOptionEqualToValue={(opt, val) => opt.symbol === val.symbol}
          inputValue={inputValue}
          onInputChange={(_e, value) => setInputValue(value)}
          value={
            form.symbol
              ? options.find((o) => o.symbol === form.symbol) ?? { symbol: form.symbol, name: '' }
              : null
          }
          onChange={(_e, newValue) => {
            if (newValue && typeof newValue !== 'string') {
              onChange({ ...form, symbol: newValue.symbol });
            } else {
              onChange({ ...form, symbol: '' });
            }
          }}
          loading={isFetching}
          renderInput={(params) => (
            <TextField
              {...params}
              required
              label={t('symbolLabel')}
              placeholder={t('symbolPlaceholder')}
              slotProps={{
                input: {
                  ...params.InputProps,
                  endAdornment: (
                    <>
                      {isFetching ? <CircularProgress color="inherit" size={18} /> : null}
                      {params.InputProps.endAdornment}
                    </>
                  ),
                },
              }}
            />
          )}
        />
      </Grid>
      <Grid size={{ xs: 6, sm: 2 }}>
        <TextField
          size="small"
          type="number"
          required
          label={t('amountLabel')}
          value={form.amount}
          onChange={(e) => onChange({ ...form, amount: e.target.value })}
          fullWidth
          slotProps={{ htmlInput: { min: 0, step: 'any', inputMode: 'decimal' } }}
        />
      </Grid>
      <Grid size={{ xs: 6, sm: 2 }}>
        <TextField
          size="small"
          type="date"
          label={t('dateLabel')}
          value={form.purchaseDate}
          onChange={(e) => onChange({ ...form, purchaseDate: e.target.value })}
          fullWidth
          slotProps={{ inputLabel: { shrink: true } }}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 2 }}>
        <Button
          variant="contained"
          onClick={onSubmit}
          disabled={!canSubmit || disabled}
          fullWidth
          sx={{ height: 40 }}
        >
          {isEditing ? t('updateButton') : t('addButton')}
        </Button>
      </Grid>
      <Grid size={{ xs: 12 }}>
        <TextField
          size="small"
          label={t('descriptionLabel')}
          placeholder={t('descriptionPlaceholder')}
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
