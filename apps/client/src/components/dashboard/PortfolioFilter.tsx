'use client';

import { Autocomplete, Checkbox, TextField, useTheme } from '@mui/material';
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank';
import CheckBoxIcon from '@mui/icons-material/CheckBox';
import { useTranslation } from '@/hooks/useTranslation';
import type { Portfolio } from '@/store/apiSlice';

interface PortfolioFilterProps {
  portfolios: Portfolio[];
  value: Portfolio[];
  onChange: (selected: Portfolio[]) => void;
}

export function PortfolioFilter({ portfolios, value, onChange }: PortfolioFilterProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const primaryColor = theme.palette.primary.main;

  return (
    <Autocomplete
      multiple
      disableCloseOnSelect
      options={portfolios}
      getOptionLabel={(opt) => opt.name}
      value={value}
      onChange={(_e, newVal) => onChange(newVal)}
      isOptionEqualToValue={(opt, val) => opt.id === val.id}
      renderOption={(props, option, { selected }) => {
        // MUI passes React's `key` on props; we key by portfolio id
        const { key: _muiKey, ...optionProps } = props;
        void _muiKey;
        return (
        <li key={option.id} {...optionProps} style={{ fontSize: '0.95rem' }}>
          <Checkbox
            icon={<CheckBoxOutlineBlankIcon fontSize="small" />}
            checkedIcon={<CheckBoxIcon fontSize="small" />}
            checked={selected}
            sx={{ mr: 1 }}
          />
          {option.name}
        </li>
        );
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label={t('filterPortfolios')}
        />
      )}
      sx={{
        minWidth: 300,
        maxWidth: 520,
        flexGrow: 1,
        '& .MuiOutlinedInput-root': {
          fontSize: '1rem',
          '& .MuiOutlinedInput-notchedOutline': {
            borderWidth: 2,
            borderColor: primaryColor,
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderWidth: 2,
            borderColor: primaryColor,
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderWidth: 2.5,
            borderColor: primaryColor,
          },
        },
        '& .MuiInputLabel-root': {
          fontSize: '1rem',
          fontWeight: 600,
          color: theme.palette.text.primary,
          '&.Mui-focused': {
            color: primaryColor,
          },
        },
        '& .MuiChip-root': {
          fontSize: '0.88rem',
          fontWeight: 500,
        },
      }}
    />
  );
}
