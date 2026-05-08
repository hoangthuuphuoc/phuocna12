import EmptyState from '../components/EmptyState';
import './pages.css';

/**
 * Reports — báo cáo estimation chi tiết: project info, methodology,
 * bảng phân rã effort theo phase, personnel, và risk assessment.
 * Hỗ trợ in ấn (print styles).
 */
export default function Reports({ estimationResult }) {
  if (!estimationResult) {
    return (
      <div className="fade-in">
        <div className="page-header">
          <h1 className="page-header__title">Báo cáo ước lượng</h1>
          <p className="page-header__subtitle">
            Báo cáo effort kiểm thử để review và trình duyệt.
          </p>
        </div>
        <EmptyState
          icon="📋"
          title="Chưa có báo cáo"
          description="Chạy ước lượng trước để tạo báo cáo."
        />
      </div>
    );
  }

  const { prediction, project_input } = estimationResult;
  const effort = prediction.estimated_effort_person_days;
  const today = new Date().toISOString().split('T')[0];

  const phases = [
    { name: 'Test Planning', pct: 0.12, risk: 'Low' },
    { name: 'Test Case Design', pct: 0.25, risk: 'Medium' },
    { name: 'Test Execution', pct: 0.42, risk: 'Medium' },
    { name: 'Defect Verification', pct: 0.14, risk: 'Medium' },
    { name: 'Regression & Closure', pct: 0.07, risk: 'Low' },
  ];

  const isHighRisk = project_input.complexity === 'High' || effort >= 100;

  const handlePrint = () => window.print();

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 className="page-header__title">Báo cáo ước lượng</h1>
        <p className="page-header__subtitle">
          Báo cáo effort kiểm thử để review và trình duyệt.
        </p>
      </div>

      <div className="panel">
        {/* Project info */}
        <div className="panel-header">Thông tin dự án</div>
        <div className="grid-4" style={{ marginBottom: '1rem' }}>
          <div>
            <small className="muted">Dự án</small>
            <div><strong>{project_input.project_name}</strong></div>
          </div>
          <div>
            <small className="muted">Complexity</small>
            <div><strong>{project_input.complexity}</strong></div>
          </div>
          <div>
            <small className="muted">Ngày</small>
            <div><strong>{today}</strong></div>
          </div>
          <div>
            <small className="muted">Model</small>
            <div><strong>AI Prediction</strong></div>
          </div>
        </div>

        <hr className="divider" />

        {/* Methodology + Effort summary */}
        <div className="grid-2-1" style={{ marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ marginBottom: '0.5rem' }}>Phương pháp ước lượng</h3>
            <p>
              Ước lượng dựa trên dữ liệu kiểm thử lịch sử từ Excel, mô hình regression
              machine learning, và công thức Test Case Point baseline. Mô hình AI dự đoán
              số test cases cần thiết, effort kiểm thử theo person-days, và thời gian
              kiểm thử dự kiến.
            </p>
          </div>
          <div className="method-panel">
            <div style={{ marginBottom: '0.75rem' }}>
              <small className="muted">Tổng Effort ước lượng</small>
              <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{effort} PD</div>
            </div>
            <div>
              <small className="muted">Team Size khuyến nghị</small>
              <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                {prediction.recommended_team_size}
              </div>
            </div>
          </div>
        </div>

        {/* Phase breakdown */}
        <h3 style={{ marginBottom: '0.75rem' }}>Chi tiết effort theo Phase</h3>
        <div className="table-wrapper" style={{ marginBottom: '1.25rem' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Giai đoạn kiểm thử</th>
                <th>Effort (PD)</th>
                <th>Tỷ lệ</th>
                <th>Mức rủi ro</th>
              </tr>
            </thead>
            <tbody>
              {phases.map((phase) => (
                <tr key={phase.name}>
                  <td><strong>{phase.name}</strong></td>
                  <td>{(effort * phase.pct).toFixed(1)}</td>
                  <td>{(phase.pct * 100).toFixed(0)}%</td>
                  <td>
                    <span className={`badge ${phase.risk === 'Low' ? 'badge--completed' : 'badge--planning'}`}>
                      {phase.risk}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <hr className="divider" />

        {/* Personnel + Risks */}
        <div className="grid-2">
          <div>
            <h3 style={{ marginBottom: '0.5rem' }}>Đề xuất nhân sự</h3>
            <p>QA Lead: <strong>1</strong></p>
            <p>Manual/Functional Testers: <strong>{Math.max(1, prediction.recommended_team_size - 1)}</strong></p>
            <p>Automation Tester: <strong>tuỳ chọn</strong> (cho dự án nhiều regression)</p>
          </div>
          <div>
            <h3 style={{ marginBottom: '0.5rem' }}>Rủi ro & Ghi chú</h3>
            {isHighRisk ? (
              <div className="risk-panel">
                ⚠️ Phát hiện độ phức tạp cao hoặc effort lớn. Cần thêm buffer time,
                chuẩn bị test data sớm, và review phạm vi regression kỹ lưỡng.
              </div>
            ) : (
              <div className="alert alert-success">
                ✓ Không phát hiện rủi ro nghiêm trọng với input hiện tại.
              </div>
            )}
          </div>
        </div>

        <hr className="divider" />

        <div className="btn-row">
          <button className="btn btn-secondary" onClick={handlePrint}>
            🖨️ In báo cáo
          </button>
        </div>
      </div>
    </div>
  );
}
