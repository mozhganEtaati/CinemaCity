export default function CatalogLoading() {
  return (
    <main className="wrap catalog-page" aria-busy="true">
      <p role="status">در حال دریافت آثار…</p>
      <div className="results-grid" aria-hidden="true">
        {[0, 1, 2, 3, 4].map(index => <div className="poster skeleton" key={index} />)}
      </div>
    </main>
  );
}
