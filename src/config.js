// Shop-wide settings. Policies and prices here are placeholders until the company confirms them.
export const shop = {
  name: 'Nicotine Wines',
  currency: 'USD',
  caseSize: 6,
  caseDiscount: 0.1,
  freeDeliveryFrom: 150,
  deliveryFee: 12,
  email: 'hello@example.com',
  checkoutUrl: '', // Set this to connect a real checkout.
}

const formatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: shop.currency,
  maximumFractionDigits: 2,
  trailingZeroDisplay: 'stripIfInteger',
})
export const money = (n) => formatter.format(n)
