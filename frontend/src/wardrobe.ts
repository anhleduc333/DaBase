export const tiers = [
  { name: 'Affordable', price: 'Dưới 500.000 ₫', min: 0 },
  {
    name: 'Contemporary',
    price: 'Từ 500.000 đến dưới 2.000.000 ₫',
    min: 500000,
  },
  { name: 'Premium', price: 'Từ 2.000.000 ₫', min: 2000000 },
]
export const link = (i: number) => '#/shop/' + tiers[i].name.toLowerCase()
export const photo = (n: number) => '/runway/' + n + '.webp'
export const products = [
  ['Áo khoác xanh denim', 429000],
  ['Sơ mi kẻ ô', 289000],
  ['Áo nỉ đỏ', 359000],
  ['Áo khoác bomber', 489000],
  ['Áo khoác bouclé', 1590000],
  ['Blazer nâu', 1750000],
  ['Áo polo dệt kim', 890000],
  ['Trench coat kaki', 1990000],
  ['Đầm cam bất đối xứng', 5900000],
  ['Suit kem', 6800000],
  ['Đầm dạ hội ánh kim', 12500000],
  ['Măng tô đen', 8900000],
].map(([name, price], id) => ({
  name: String(name),
  price: Number(price),
  id,
  look: Math.floor(id / 2),
  tier: tiers.filter((t) => Number(price) >= t.min).length - 1,
}))
