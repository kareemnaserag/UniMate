export function PageLoading() {
  return (
    <div aria-busy="true" className="page-loading">
      <span className="loading-indicator" />
      <span>جارٍ تحميل الصفحة…</span>
    </div>
  );
}
