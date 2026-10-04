import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'

import { AppLayout } from './components/AppLayout'
import { AddItemPage } from './features/inventory/AddItemPage'
import { EditItemPage } from './features/inventory/EditItemPage'
import { InventoryPage } from './features/inventory/InventoryPage'
import { ItemDetailPage } from './features/inventory/ItemDetailPage'
import { BulkSellPage } from './features/sales/BulkSellPage'
import { SoldPage } from './features/sales/SoldPage'
import { StatsPage } from './features/stats/StatsPage'

/**
 * Routing, defined in code rather than by file convention.
 *
 * Code-based routes avoid a code-generation step, so there is no hidden
 * `routeTree.gen.ts` that has to be rebuilt before the app will compile.
 */

const rootRoute = createRootRoute({ component: AppLayout })

const inventoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: InventoryPage,
})

const itemDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/items/$itemId',
  component: ItemDetailPage,
})

// A third segment, so it can never collide with the two-segment item route.
const editItemRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/items/$itemId/edit',
  component: EditItemPage,
})

// `/add` rather than `/items/new`, so a static path can never be mistaken for an
// item id by the dynamic route above.
const addItemRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/add',
  component: AddItemPage,
})

const soldRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/sold',
  component: SoldPage,
})

const bulkSellRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/sell',
  component: BulkSellPage,
})

const statsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/stats',
  component: StatsPage,
})

const routeTree = rootRoute.addChildren([
  inventoryRoute,
  itemDetailRoute,
  editItemRoute,
  addItemRoute,
  soldRoute,
  bulkSellRoute,
  statsRoute,
])

export const router = createRouter({ routeTree })

// Teaches TypeScript the shape of our routes, so `to="/sold"` is checked and
// typos like `to="/soldd"` are caught at build time instead of at runtime.
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
