import type { TranslationDict } from './en';

const pl: TranslationDict = {
  // App
  appName: 'AssetFolio',

  // Login
  loginWelcome: 'Witaj w AssetFolio',
  loginSubtitle: 'Zaloguj się przez email',
  loginSubtitleGoogle: 'Zaloguj się przez email lub Google',
  loginRedirecting: 'Przekierowanie...',
  loginSubtitleLocal: 'Tryb lokalny (deweloperski)',
  loginLocalNotice: 'AWS Cognito jest wyłączone (AUTH_MODE=local). Korzystasz z jednego konta demo zapisanego w lokalnej bazie danych.',
  loginLocalButton: 'Kontynuuj jako użytkownik demo',

  // Dashboard
  myPortfolios: 'Moje portfele',
  newPortfolio: 'Nowy portfel',

  // Portfolio
  portfolioAssets: 'aktyw(ów)',
  portfolioManage: 'Zarządzaj',
  portfolioEmpty: 'Nie masz jeszcze żadnych portfeli',
  portfolioEmptyHint: 'Stwórz swój pierwszy portfel i dodaj aktywa (akcje, kryptowaluty, waluty, metale)',
  portfolioCreate: 'Utwórz portfel',
  portfolioApiError: 'Błąd połączenia z API',

  // Create portfolio dialog
  newPortfolioTitle: 'Nowy portfel',
  portfolioNameLabel: 'Nazwa portfela',
  cancel: 'Anuluj',
  create: 'Utwórz',

  // Manage portfolio dialog
  manageAssets: 'aktywa',
  addAssetTitle: 'Dodaj aktywo',
  close: 'Zamknij',

  // Asset form
  typeLabel: 'Typ',
  symbolLabel: 'Aktywo',
  symbolPlaceholder: 'Szukaj...',
  amountLabel: 'Ilość',
  dateLabel: 'Data',
  descriptionLabel: 'Opis (opcjonalnie)',
  descriptionPlaceholder: 'np. Inwestycja długoterminowa',
  addButton: 'Dodaj',
  updateButton: 'Zmień',
  editAssetTitle: 'Edytuj aktywo',

  // Asset types
  assetStock: 'Akcje',
  assetCrypto: 'Kryptowaluty',
  assetCash: 'Waluty',
  assetMetal: 'Metale',

  // Asset table
  tableAsset: 'Aktywo',
  tableType: 'Typ',
  tableSymbol: 'Aktywo',
  tablePortfolio: 'Portfel',
  tableAmount: 'Ilość',
  tableDate: 'Data',
  tableDescription: 'Opis',
  tablePrice: 'Cena',
  tableValue: 'Wartość',
  tablePortfolioPercent: '% Portfela',
  tableTotalPercent: '% Całości',
  tableNoAssets: 'Brak aktywów. Dodaj pierwsze powyżej.',

  // Pie chart
  assetAllocation: 'Alokacja aktywów',
  chartTotal: 'Suma',
  chartAssetOne: 'aktywo',
  chartAssetFew: 'aktywa',
  chartAssetMany: 'aktywów',

  // Settings
  settings: 'Ustawienia',
  theme: 'Motyw',
  themeSystem: 'Systemowy',
  themeLight: 'Jasny',
  themeDark: 'Ciemny',
  language: 'Język',
  currency: 'Waluta',
  dateFormatLabel: 'Format daty',
  panelOrderLabel: 'Kolejność okien',
  panelChart: 'Wykres',
  panelTable: 'Tabela',
  panelPortfolios: 'Portfele',
  logout: 'Wyloguj',
  deleteAccount: 'Usuń konto',
  deleteAccountConfirmTitle: 'Usunąć konto?',
  deleteAccountConfirmMessage: 'Ta operacja jest nieodwracalna. Wszystkie Twoje dane, portfele i aktywa zostaną trwale usunięte.',
  deleteAccountConfirmButton: 'Usuń moje konto',

  // Confirm dialog
  confirmDeletePortfolioTitle: 'Usunąć portfel?',
  confirmDeletePortfolioMessage: 'Ten portfel i wszystkie jego aktywa zostaną trwale usunięte.',
  confirmDeleteAssetTitle: 'Usunąć aktywo?',
  confirmDeleteAssetMessage: 'To aktywo zostanie trwale usunięte z portfela.',
  confirm: 'Potwierdź',

  // Portfolio filter
  filterPortfolios: 'Portfele',
  allPortfolios: 'Wszystkie portfele',

  // Notifications
  portfolioCreated: 'Portfel utworzony',
  portfolioDeleted: 'Portfel usunięty',
  assetAdded: 'Aktywo dodane',
  assetUpdated: 'Aktywo zaktualizowane',
  assetDeleted: 'Aktywo usunięte',
  accountDeleted: 'Konto usunięte',
  errorOccurred: 'Coś poszło nie tak',

  // Accessibility (screen-reader labels, page titles)
  pageTitleDashboard: 'Pulpit – AssetFolio',
  pageTitleLogin: 'Logowanie – AssetFolio',
  skipToContent: 'Przejdź do treści głównej',
  loading: 'Ładowanie…',
  openSettings: 'Otwórz ustawienia',
  closeSettings: 'Zamknij ustawienia',
  actionEdit: 'Edytuj',
  actionDelete: 'Usuń',
  actionsColumn: 'Akcje',
  deletePortfolioLabel: 'Usuń portfel',
  columnSettings: 'Wybierz widoczne kolumny',
  chartViewLabel: 'Typ wykresu',
  chartPie: 'Wykres kołowy',
  chartBar: 'Wykres słupkowy',
  chartDescription: 'Wykres alokacji aktywów. Użyj klawisza Tab, aby przechodzić między aktywami, i Enter, aby edytować.',
  chartOfTotal: 'całości',
  moveUp: 'Przesuń w górę',
  moveDown: 'Przesuń w dół',
  assetsTableLabel: 'Wszystkie aktywa',
  portfolioAssetsTableLabel: 'Aktywa w portfelu',
};

export default pl;
