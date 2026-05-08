import { useState, useEffect } from 'react';
import { fetchModelInfo, retrainModel } from '../api/client';
import MetricCard from '../components/MetricCard';
import { SkeletonCard } from '../components/Skeleton';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import './pages.css';

/**
 * AIModel — hiển thị model type, evaluation metrics (MAE, R2).
 * Nút "Train lại Model" chỉ hiển thị với Admin.
 */
export default function AIModel() {
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [retraining, setRetraining] = useState(false);

  useEffect(() => {
    fetchModelInfo()
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  const handleRetrain = async () => {
    setRetraining(true);
    try {
      const result = await retrainModel();
      toast.success(`Model đã train lại thành công: ${result.model_type}`);
      const fresh = await fetchModelInfo();
      setData(fresh);
    } catch (err) {
      toast.error(`Retrain thất bại: ${err.message}`);
    } finally {
      setRetraining(false);
    }
  };

  if (error) return <div className="alert alert-danger">{error}</div>;

  if (!data) {
    return (
      <div className="fade-in">
        <div className="page-header">
          <h1 className="page-header__title">AI Model Training</h1>
          <p className="page-header__subtitle">Đang tải thông tin model...</p>
        </div>
        <div className="grid-4 section">
          <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
        </div>
      </div>
    );
  }

  const m = data.metrics;

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 className="page-header__title">AI Model Training</h1>
        <p className="page-header__subtitle">
          Trạng thái model và evaluation metrics từ dữ liệu kiểm thử lịch sử.
        </p>
      </div>

      {/* Overview cards */}
      <div className="grid-4 section">
        <MetricCard label="Dòng dữ liệu" value={data.historical_rows} note="Training data size" />
        <MetricCard label="Model" value={data.model_type} note="Prediction engine" accent="#7c3aed" />
        <MetricCard label="Effort MAE" value={m.effort_mae} note="Person-days" accent="#b45309" />
        <MetricCard label="Test Case R²" value={m.test_cases_r2} note="Cao hơn là tốt hơn" accent="#0d7a3f" />
      </div>

      {/* Detailed metrics table */}
      <div className="panel section">
        <div className="panel-header">Evaluation Metrics</div>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Target</th>
                <th>MAE</th>
                <th>R²</th>
                <th>Đánh giá</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Test Cases</strong></td>
                <td>{m.test_cases_mae}</td>
                <td>{m.test_cases_r2}</td>
                <td><R2Badge value={m.test_cases_r2} /></td>
              </tr>
              <tr>
                <td><strong>Testing Effort</strong></td>
                <td>{m.effort_mae}</td>
                <td>{m.effort_r2}</td>
                <td><R2Badge value={m.effort_r2} /></td>
              </tr>
              <tr>
                <td><strong>Testing Duration</strong></td>
                <td>{m.duration_mae}</td>
                <td>{m.duration_r2}</td>
                <td><R2Badge value={m.duration_r2} /></td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Nút Train — chỉ hiển thị cho Admin */}
        <div style={{ marginTop: '1.25rem' }}>
          {isAdmin ? (
            <button className="btn btn-primary" onClick={handleRetrain} disabled={retraining}>
              {retraining ? '🔄 Đang train...' : '🤖 Train lại Model'}
            </button>
          ) : (
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.6rem',
              padding: '0.55rem 1.1rem', borderRadius: 8,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--border)',
              color: 'var(--muted)', fontSize: '0.875rem',
            }}>
              🔒 Chỉ Admin mới có thể Train lại Model
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Badge đánh giá chất lượng R² */
function R2Badge({ value }) {
  const v = parseFloat(value);
  if (v >= 0.8) return <span className="badge badge--completed">Tốt</span>;
  if (v >= 0.5) return <span className="badge badge--planning">Khá</span>;
  return <span className="badge badge--cancelled">Cần cải thiện</span>;
}
