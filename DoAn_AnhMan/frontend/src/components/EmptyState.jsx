/**
 * EmptyState — hiển thị khi không có dữ liệu.
 * Có icon, tiêu đề, mô tả, và nút hành động tuỳ chọn.
 */
export default function EmptyState({ icon = '📭', title, description, actionLabel, onAction }) {
  return (
    <div className="empty-state fade-in">
      <div className="empty-state__icon">{icon}</div>
      <h3 className="empty-state__title">{title}</h3>
      {description && <p className="empty-state__desc">{description}</p>}
      {actionLabel && onAction && (
        <button className="btn btn-primary" onClick={onAction} style={{ marginTop: '1rem' }}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
