/**
 * The Sold section.
 *
 * Deliberately empty. The Sold button, the sale price prompt and the sale
 * record are all Phase 3 work; this exists so the navigation is real and you
 * can click through the whole shell.
 */
export function SoldPage() {
  return (
    <section className="page">
      <header className="page__head">
        <h1 className="page__title">Sold</h1>
        <p className="page__subtitle">Items you have sold</p>
      </header>

      <div className="empty">
        <div className="empty__art" aria-hidden="true" />
        <h2 className="empty__title">Nothing sold yet</h2>
        <p className="empty__text">
          Once you sell an item and record the sale price, it moves here and leaves
          your in-stock list. That flow arrives in Phase 3.
        </p>
      </div>
    </section>
  )
}
