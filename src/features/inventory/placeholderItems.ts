/**
 * Throwaway data so the grid and detail page have something to render during
 * Phase 0A. Phase 1 replaces this file with real Supabase queries.
 *
 * `tone` picks one of the placeholder gradient swatches in `index.css`; it
 * stands in for a photo, which is what the real cards will show.
 */
export type PlaceholderItem = {
  id: string
  title: string
  size: string
  brand: string
  askingPrice: number
  tone: number
}

export const PLACEHOLDER_ITEMS: PlaceholderItem[] = [
  {
    id: 'demo-1',
    title: "Levi's 501 straight jeans",
    size: 'W30 L32',
    brand: "Levi's",
    askingPrice: 45,
    tone: 1,
  },
  {
    id: 'demo-2',
    title: 'Wool blend midi skirt',
    size: 'M',
    brand: 'Zara',
    askingPrice: 28,
    tone: 2,
  },
  {
    id: 'demo-3',
    title: 'Leather ankle boots',
    size: '39',
    brand: 'Clarks',
    askingPrice: 55,
    tone: 3,
  },
  {
    id: 'demo-4',
    title: 'Oversized linen shirt',
    size: 'L',
    brand: 'COS',
    askingPrice: 32,
    tone: 4,
  },
  {
    id: 'demo-5',
    title: 'Quilted field jacket',
    size: 'S',
    brand: 'Barbour',
    askingPrice: 90,
    tone: 5,
  },
  {
    id: 'demo-6',
    title: 'Silk scarf',
    size: 'One size',
    brand: 'Hermès',
    askingPrice: 70,
    tone: 6,
  },
  {
    id: 'demo-7',
    title: 'Ribbed knit cardigan',
    size: 'M',
    brand: 'Uniqlo',
    askingPrice: 22,
    tone: 7,
  },
  {
    id: 'demo-8',
    title: 'Suede shoulder bag',
    size: 'One size',
    brand: 'Mango',
    askingPrice: 38,
    tone: 8,
  },
]
