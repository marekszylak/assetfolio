const en = {
  // App
  appName: 'AssetFolio',

  // Login
  loginWelcome: 'Welcome to AssetFolio',
  loginSubtitle: 'Sign in with email',
  loginSubtitleGoogle: 'Sign in with email or Google',
  loginRedirecting: 'Redirecting...',
  loginSubtitleLocal: 'Local development mode',
  loginLocalNotice: 'AWS Cognito is disabled (AUTH_MODE=local). You will use a single demo account stored in your local database.',
  loginLocalButton: 'Continue as demo user',

  // Dashboard
  myPortfolios: 'My Portfolios',
  newPortfolio: 'New Portfolio',

  // Portfolio
  portfolioAssets: 'asset(s)',
  portfolioManage: 'Manage',
  portfolioEmpty: "You don't have any portfolios yet",
  portfolioEmptyHint: 'Create your first portfolio and add assets (stocks, crypto, cash, metals)',
  portfolioCreate: 'Create portfolio',
  portfolioApiError: 'API connection error',

  // Create portfolio dialog
  newPortfolioTitle: 'New portfolio',
  portfolioNameLabel: 'Portfolio name',
  cancel: 'Cancel',
  create: 'Create',

  // Manage portfolio dialog
  manageAssets: 'assets',
  addAssetTitle: 'Add asset',
  close: 'Close',

  // Asset form
  typeLabel: 'Type',
  symbolLabel: 'Asset',
  symbolPlaceholder: 'Search...',
  amountLabel: 'Amount',
  dateLabel: 'Date',
  descriptionLabel: 'Description (optional)',
  descriptionPlaceholder: 'e.g. Long-term investment',
  addButton: 'Add',
  updateButton: 'Change',
  editAssetTitle: 'Edit asset',

  // Asset types
  assetStock: 'Stocks',
  assetCrypto: 'Crypto',
  assetCash: 'Cash',
  assetMetal: 'Metals',

  // Asset table
  tableAsset: 'Asset',
  tableType: 'Type',
  tableSymbol: 'Asset',
  tablePortfolio: 'Portfolio',
  tableAmount: 'Amount',
  tableDate: 'Date',
  tableDescription: 'Description',
  tablePrice: 'Price',
  tableValue: 'Value',
  tablePortfolioPercent: '% Portfolio',
  tableTotalPercent: '% Total',
  tableNoAssets: 'No assets yet. Add your first one above.',

  // Pie chart
  assetAllocation: 'Asset Allocation',
  chartTotal: 'Total',
  chartAssetOne: 'asset',
  chartAssetFew: 'assets',
  chartAssetMany: 'assets',

  // Settings
  settings: 'Settings',
  theme: 'Theme',
  themeSystem: 'System',
  themeLight: 'Light',
  themeDark: 'Dark',
  language: 'Language',
  currency: 'Currency',
  dateFormatLabel: 'Date format',
  panelOrderLabel: 'Panel order',
  panelChart: 'Chart',
  panelTable: 'Table',
  panelPortfolios: 'Portfolios',
  logout: 'Log out',
  deleteAccount: 'Delete account',
  deleteAccountConfirmTitle: 'Delete account?',
  deleteAccountConfirmMessage: 'This action is irreversible. All your data, portfolios and assets will be permanently deleted.',
  deleteAccountConfirmButton: 'Delete my account',

  // Confirm dialog
  confirmDeletePortfolioTitle: 'Delete portfolio?',
  confirmDeletePortfolioMessage: 'This portfolio and all its assets will be permanently deleted.',
  confirmDeleteAssetTitle: 'Delete asset?',
  confirmDeleteAssetMessage: 'This asset will be permanently removed from the portfolio.',
  confirm: 'Confirm',

  // Portfolio filter
  filterPortfolios: 'Portfolios',
  allPortfolios: 'All portfolios',

  // Notifications
  portfolioCreated: 'Portfolio created',
  portfolioDeleted: 'Portfolio deleted',
  assetAdded: 'Asset added',
  assetUpdated: 'Asset updated',
  assetDeleted: 'Asset deleted',
  accountDeleted: 'Account deleted',
  errorOccurred: 'Something went wrong',

  // Accessibility (screen-reader labels, page titles)
  pageTitleDashboard: 'Dashboard – AssetFolio',
  pageTitleLogin: 'Sign in – AssetFolio',
  skipToContent: 'Skip to main content',
  loading: 'Loading…',
  openSettings: 'Open settings',
  closeSettings: 'Close settings',
  actionEdit: 'Edit',
  actionDelete: 'Delete',
  actionsColumn: 'Actions',
  deletePortfolioLabel: 'Delete portfolio',
  columnSettings: 'Choose visible columns',
  chartViewLabel: 'Chart type',
  chartPie: 'Pie chart',
  chartBar: 'Bar chart',
  chartDescription: 'Asset allocation chart. Use Tab to move between assets and Enter to edit one.',
  chartOfTotal: 'of total',
  moveUp: 'Move up',
  moveDown: 'Move down',
  assetsTableLabel: 'All assets',
  portfolioAssetsTableLabel: 'Assets in portfolio',
} as const;

export type TranslationKey = keyof typeof en;
export type TranslationDict = Record<TranslationKey, string>;
export default en;
