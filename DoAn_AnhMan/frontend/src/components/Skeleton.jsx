import './Skeleton.css';

/**
 * Skeleton — shimmer loading placeholder.
 * Thay thế nội dung khi đang tải để tránh layout shift.
 *
 * @param {string} variant - 'text' | 'card' | 'chart' | 'circle'
 * @param {number} count - số lượng skeleton lặp lại
 * @param {string} width - CSS width tuỳ chỉnh
 * @param {string} height - CSS height tuỳ chỉnh
 */
export default function Skeleton({ variant = 'text', count = 1, width, height, style }) {
  const items = Array.from({ length: count }, (_, i) => i);

  return (
    <>
      {items.map((i) => (
        <div
          key={i}
          className={`skeleton skeleton--${variant}`}
          style={{ width, height, ...style }}
          aria-hidden="true"
        />
      ))}
    </>
  );
}

/**
 * SkeletonCard — placeholder cho MetricCard.
 */
export function SkeletonCard() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <Skeleton variant="text" width="40%" height="0.75rem" />
      <Skeleton variant="text" width="60%" height="1.8rem" style={{ marginTop: '0.65rem' }} />
      <Skeleton variant="text" width="70%" height="0.75rem" style={{ marginTop: '0.65rem' }} />
    </div>
  );
}

/**
 * SkeletonTable — placeholder cho data table.
 */
export function SkeletonTable({ rows = 5, cols = 5 }) {
  return (
    <div className="skeleton-table" aria-hidden="true">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="skeleton-table__row">
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton
              key={c}
              variant="text"
              height="0.88rem"
              style={{ flex: 1 }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
