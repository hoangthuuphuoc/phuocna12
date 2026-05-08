import { saveResult } from '../api/client';
import { useState } from 'react';
import MetricCard from '../components/MetricCard';
import EmptyState from '../components/EmptyState';
import { useToast } from '../context/ToastContext';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line
} from 'recharts';
import './pages.css';

/**
 * Results — hiển thị kết quả estimation: metric cards, chart tóm tắt,
 * input parameters, và nút Save / Export.
 */
export default function Results({ estimationResult }) {
  const toast = useToast();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!estimationResult) {
    return (
      <div className="fade-in">
        <div className="page-header">
          <h1 className="page-header__title">Kết quả ước lượng</h1>
          <p className="page-header__subtitle">
            Kết quả được tạo từ dữ liệu kiểm thử lịch sử và thông số dự án.
          </p>
        </div>
        <EmptyState
          icon="📈"
          title="Chưa có kết quả"
          description="Vào trang Ước lượng để nhập thông số dự án và chạy estimation."
        />
      </div>
    );
  }

  const { prediction, report, project_input } = estimationResult;

  const chartData = [
    { name: 'Test Cases', value: prediction.estimated_test_cases },
    { name: 'Effort (PD)', value: prediction.estimated_effort_person_days },
    { name: 'Duration', value: prediction.estimated_duration_days },
    { name: 'Team Size', value: prediction.recommended_team_size },
  ];

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveResult({
        project_name: project_input.project_name,
        ...prediction,
        input_params: project_input,
      });
      setSaved(true);
      toast.success('Đã lưu kết quả vào database');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'testing_estimation_report.txt';
    a.click();
    URL.revokeObjectURL(url);
    toast.info('Đã tải xuống report');
  };

  const fmt = (v, suffix = '') => {
    if (typeof v === 'number') {
      return v % 1 === 0
        ? `${v.toLocaleString()}${suffix}`
        : `${v.toLocaleString(undefined, { maximumFractionDigits: 1 })}${suffix}`;
    }
    return `${v}${suffix}`;
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 className="page-header__title">Kết quả ước lượng</h1>
        <p className="page-header__subtitle">
          Kết quả được tạo từ dữ liệu kiểm thử lịch sử và thông số dự án.
        </p>
      </div>

      {/* Metric cards */}
      <div className="grid-4 section">
        <MetricCard
          label="Test Cases dự kiến"
          value={fmt(prediction.estimated_test_cases)}
          note="AI prediction"
        />
        <MetricCard
          label="Tổng Effort"
          value={fmt(prediction.estimated_effort_person_days, ' PD')}
          note="Person-days"
          accent="#1d4ed8"
        />
        <MetricCard
          label="Duration dự kiến"
          value={fmt(prediction.estimated_duration_days, ' ngày')}
          note={prediction.duration_source}
          accent="#b45309"
        />
        <MetricCard
          label="Đề xuất Testers"
          value={fmt(prediction.recommended_team_size)}
          note="Team size khuyến nghị"
          accent="#7c3aed"
        />
      </div>

      {/* Chart + Input params */}
      <div className="grid-2-1 section">
        <div className="panel">
          <div className="panel-header">Biểu đồ Cột (Tóm tắt)</div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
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
                  dataKey="value"
                  name="Giá trị"
                  fill="var(--accent)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="method-panel">
          <h3 style={{ marginBottom: '0.75rem' }}>Thông số đầu vào</h3>
          <InfoRow label="Dự án" value={project_input.project_name} />
          <InfoRow label="Function Points" value={project_input.function_points} />
          <InfoRow label="LOC" value={project_input.loc} />
          <InfoRow label="Requirements" value={project_input.requirements} />
          <InfoRow label="Complexity" value={project_input.complexity} />
          <InfoRow label="Planned Duration" value={project_input.planned_duration_days || 'AI model'} />
        </div>
      </div>

      {/* Biểu đồ Đường (Line Chart) theo yêu cầu */}
      <div className="panel section" style={{ marginTop: '1.5rem' }}>
        <div className="panel-header">Biểu đồ Đường (Xu hướng Kết quả)</div>
        <div className="chart-container" style={{ height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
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
              <Line 
                type="monotone" 
                dataKey="value" 
                name="Giá trị"
                stroke="#7c3aed" 
                strokeWidth={3} 
                activeDot={{ r: 8 }} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Actions */}
      <div className="btn-row" style={{ marginTop: '1.5rem' }}>
        <button
          className="btn btn-primary"
          onClick={handleSave}
          disabled={saved || saving}
        >
          {saved ? '✓ Đã lưu' : saving ? '⏳ Đang lưu...' : '💾 Lưu kết quả'}
        </button>
        <button className="btn btn-secondary" onClick={handleExport}>
          📥 Xuất Report
        </button>
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between',
      padding: '0.4rem 0', borderBottom: '1px solid var(--info-border)',
      fontSize: '0.88rem',
    }}>
      <span className="muted">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
