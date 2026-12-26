export function PageLoading() {
  return (
    <div aria-busy="true" className="page-loading">
      <span className="loading-indicator" />
      <span>Loading page…</span>
    </div>
  );
}
