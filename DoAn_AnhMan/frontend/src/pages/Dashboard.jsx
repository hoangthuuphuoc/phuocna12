import { useState, useEffect } from 'react';
import { fetchDashboard } from '../api/client';
import MetricCard from '../components/MetricCard';
import { SkeletonCard, SkeletonTable } from '../components/Skeleton';
import Skeleton from '../components/Skeleton';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import './pages.css';

/**
 * Dashboard — tổng quan dữ liệu, biểu đồ effort theo complexity,
 * quick analytics, và bảng recent projects.
 */
export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboard()
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert alert-danger">{error}</div>;

  // Skeleton loading
  if (!data) {
    return (
      <div className="fade-in">
        <div className="page-header">
          <Skeleton variant="text" width="50%" height="2rem" />
          <Skeleton variant="text" width="70%" height="0.95rem" style={{ marginTop: '0.5rem' }} />
        </div>
        <div className="grid-3 section">
          <SkeletonCard /><SkeletonCard /><SkeletonCard />
        </div>
        <div className="grid-2-1 section">
          <Skeleton variant="chart" />
          <Skeleton variant="card" height="320px" />
        </div>
      </div>
    );
  }

  const chartData = data.effort_by_complexity.labels.map((label, i) => ({
    complexity: label,
    effort: data.effort_by_complexity.values[i],
  }));

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 className="page-header__title">Dashboard</h1>
        <p className="page-header__subtitle">
          Tổng quan dữ liệu ước lượng effort kiểm thử từ dự án lịch sử và đã lưu.
        </p>
      </div>

      {/* Metric cards */}
      <div className="grid-3 section">
        <MetricCard
          label="Tổng dự án"
          value={data.total_projects}
          note={`${data.historical_rows} dòng dữ liệu lịch sử`}
        />
        <MetricCard
          label="Đã ước lượng"
          value={data.estimated_count}
          note="Lưu từ màn hình Estimation"
          accent="#0d7a3f"
        />
        <MetricCard
          label="Đã hoàn thành"
          value={data.completed_count}
          note="Dự án completed"
          accent="#1d4ed8"
        />
      </div>

      {/* Chart + Analytics */}
      <div className="grid-2-1 section">
        <div className="panel">
          <div className="panel-header">Effort kiểm thử theo Complexity</div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="complexity" tick={{ fontSize: 13, fill: 'var(--muted)' }} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--panel)',
                    border: '1px solid var(--line)',
                    borderRadius: 6,
                    fontSize: '0.88rem',
                    color: 'var(--ink)',
                  }}
                />
                <Bar
                  dataKey="effort"
                  name="Avg Effort (PD)"
                  fill="var(--accent)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">Quick Analytics</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <AnalyticsMetric label="Test Case R²" value={data.metrics.test_cases_r2} />
            <AnalyticsMetric label="Effort R²" value={data.metrics.effort_r2} />
            <AnalyticsMetric label="Duration R²" value={data.metrics.duration_r2} />
          </div>
          <p className="muted" style={{ marginTop: '1rem', fontSize: '0.82rem' }}>
            Model: {data.metrics.model_type}
          </p>
        </div>
      </div>

      {/* Recent projects */}
      <div className="panel section">
        <div className="panel-header">Dự án gần đây</div>
        {data.recent_projects.length === 0 ? (
          <EmptyState
            icon="📁"
            title="Chưa có dự án nào"
            description="Tạo ước lượng mới và bấm Lưu kết quả để thấy dự án ở đây."
          />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tên dự án</th>
                  <th>Loại</th>
                  <th>Ngày tạo</th>
                  <th>Trạng thái</th>
                  <th>Test Cases</th>
                  <th>Effort (PD)</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_projects.map((p, i) => (
                  <tr key={p.id || i}>
                    <td><strong>{p.project_name}</strong></td>
                    <td>{p.project_type}</td>
                    <td>{p.created_date}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td>{p.estimated_test_cases}</td>
                    <td>{p.estimated_effort_person_days}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* Sub-component nội bộ */
function AnalyticsMetric({ label, value }) {
  const numValue = parseFloat(value);
  const color = numValue >= 0.7 ? 'var(--success)' : numValue >= 0.4 ? 'var(--warning)' : 'var(--danger)';
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span className="muted" style={{ fontSize: '0.88rem' }}>{label}</span>
      <span style={{ fontSize: '1.35rem', fontWeight: 700, color }}>{value}</span>
    </div>
  );
}
