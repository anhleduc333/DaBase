export const tiers = [
  { name: 'Affordable', price: 'Dưới 1.000.000 ₫', min: 0 },
  {
    name: 'Contemporary',
    price: 'Từ 1.000.000 đến dưới 5.000.000 ₫',
    min: 1000000,
  },
  { name: 'Premium', price: 'Từ 5.000.000 ₫', min: 5000000 },
]
export const link = (i: number) => '#/shop/' + tiers[i].name.toLowerCase()
export const photo = (n: number) => '/runway/' + n + '.webp'

export type Product = {
  id: string
  name: string
  price: number
  list_price: number
  segment: string
  brand: { name: string }
  category: { name: string }
  look: number
  right: boolean
  variants: { id: string; size: string; color: string }[]
}
