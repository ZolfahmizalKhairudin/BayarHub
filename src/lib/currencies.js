// Receipt and conversion currencies. Asia first, then a few majors travellers carry.
// `decimals` is the smallest unit people actually pay in (Rp, ₫, ¥ have no sen).
export const CURRENCIES = [
  { code: 'MYR', name: 'Malaysian ringgit', symbol: 'RM', decimals: 2, region: 'Southeast Asia' },
  { code: 'SGD', name: 'Singapore dollar', symbol: 'S$', decimals: 2, region: 'Southeast Asia' },
  { code: 'IDR', name: 'Indonesian rupiah', symbol: 'Rp', decimals: 0, region: 'Southeast Asia' },
  { code: 'THB', name: 'Thai baht', symbol: '฿', decimals: 2, region: 'Southeast Asia' },
  { code: 'PHP', name: 'Philippine peso', symbol: '₱', decimals: 2, region: 'Southeast Asia' },
  { code: 'VND', name: 'Vietnamese dong', symbol: '₫', decimals: 0, region: 'Southeast Asia' },
  { code: 'BND', name: 'Brunei dollar', symbol: 'B$', decimals: 2, region: 'Southeast Asia' },
  { code: 'KHR', name: 'Cambodian riel', symbol: '៛', decimals: 0, region: 'Southeast Asia' },
  { code: 'LAK', name: 'Lao kip', symbol: '₭', decimals: 0, region: 'Southeast Asia' },
  { code: 'MMK', name: 'Myanmar kyat', symbol: 'K', decimals: 0, region: 'Southeast Asia' },
  { code: 'CNY', name: 'Chinese yuan', symbol: 'CN¥', decimals: 2, region: 'East Asia' },
  { code: 'HKD', name: 'Hong Kong dollar', symbol: 'HK$', decimals: 2, region: 'East Asia' },
  { code: 'MOP', name: 'Macanese pataca', symbol: 'MOP$', decimals: 2, region: 'East Asia' },
  { code: 'TWD', name: 'New Taiwan dollar', symbol: 'NT$', decimals: 0, region: 'East Asia' },
  { code: 'JPY', name: 'Japanese yen', symbol: '¥', decimals: 0, region: 'East Asia' },
  { code: 'KRW', name: 'South Korean won', symbol: '₩', decimals: 0, region: 'East Asia' },
  { code: 'INR', name: 'Indian rupee', symbol: '₹', decimals: 2, region: 'South Asia' },
  { code: 'PKR', name: 'Pakistani rupee', symbol: 'Rs', decimals: 0, region: 'South Asia' },
  { code: 'BDT', name: 'Bangladeshi taka', symbol: '৳', decimals: 2, region: 'South Asia' },
  { code: 'LKR', name: 'Sri Lankan rupee', symbol: 'Rs', decimals: 2, region: 'South Asia' },
  { code: 'NPR', name: 'Nepalese rupee', symbol: 'रू', decimals: 2, region: 'South Asia' },
  { code: 'MVR', name: 'Maldivian rufiyaa', symbol: 'Rf', decimals: 2, region: 'South Asia' },
  { code: 'AED', name: 'UAE dirham', symbol: 'AED', decimals: 2, region: 'West Asia' },
  { code: 'SAR', name: 'Saudi riyal', symbol: 'SAR', decimals: 2, region: 'West Asia' },
  { code: 'USD', name: 'US dollar', symbol: 'US$', decimals: 2, region: 'Other' },
  { code: 'EUR', name: 'Euro', symbol: '€', decimals: 2, region: 'Other' },
  { code: 'GBP', name: 'British pound', symbol: '£', decimals: 2, region: 'Other' },
  { code: 'AUD', name: 'Australian dollar', symbol: 'A$', decimals: 2, region: 'Other' },
];

const BY_CODE = new Map(CURRENCIES.map((c) => [c.code, c]));

export const currency = (code) => BY_CODE.get(code) ?? BY_CODE.get('MYR');
export const isCurrency = (code) => BY_CODE.has(code);

/** Smallest payable step, in hundredths of the main unit (1 = sen, 100 = whole units). */
export const stepOf = (code) => 10 ** (2 - currency(code).decimals);

export const QUICK_CONVERT = ['SGD', 'IDR', 'THB', 'PHP', 'VND', 'CNY', 'JPY', 'KRW', 'INR', 'USD'];
