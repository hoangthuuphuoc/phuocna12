/**
 * StatusBadge — badge hiển thị trạng thái project.
 * Dùng chung cho Dashboard, Projects, và các trang khác.
 */
export default function StatusBadge({ status }) {
  const classMap = {
    Completed: 'badge--completed',
    Planning: 'badge--planning',
    Estimated: 'badge--estimated',
    'In Progress': 'badge--in-progress',
    Cancelled: 'badge--cancelled',
  };
  const cls = classMap[status] || 'badge--estimated';
  return <span className={`badge ${cls}`}>{status}</span>;
}
