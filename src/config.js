// Company-wide settings. Empty values stay hidden on the page.
export const shop = {
  name: 'Nicotine Wines',
  minimumAge: 18,
  email: 'hello@example.com', // orders and questions go here
  phone: '',
  address: '',
  hours: '',
  formUrl: '', // a form service that accepts JSON. While this is empty, the contact form opens an email instead.
  showPrices: false,
  currency: 'USD',
}

const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: shop.currency, maximumFractionDigits: 2, trailingZeroDisplay: 'stripIfInteger' })
// A wine's price with the words before it, or nothing at all when prices are hidden.
export const price = (w, before = '') => (shop.showPrices ? before + formatter.format(w.price) : '')
