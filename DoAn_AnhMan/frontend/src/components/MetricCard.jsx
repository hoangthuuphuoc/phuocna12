import './MetricCard.css';

/**
 * MetricCard — reusable card hiển thị số liệu.
 * @param {string} label - tiêu đề nhỏ
 * @param {string|number} value - giá trị chính
 * @param {string} note - ghi chú phụ
 * @param {string} accent - màu accent tuỳ chọn
 */
export default function MetricCard({ label, value, note, accent }) {
  return (
    <div className="metric-card fade-in" style={accent ? { borderTopColor: accent } : undefined}>
      <div className="metric-card__label">{label}</div>
      <div className="metric-card__value">{value}</div>
      {note && <div className="metric-card__note">{note}</div>}
    </div>
  );
}
