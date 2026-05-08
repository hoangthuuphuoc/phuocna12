import { useState, useRef } from 'react';
import { submitEstimation, fetchGithubData, fetchGithubDeepScan, parseProjectFile } from '../api/client';
import { useToast } from '../context/ToastContext';
import './pages.css';

const COMPLEXITIES = ['Low', 'Medium', 'High'];

/**
 * Estimation — form nhập thông số dự án để ước lượng effort.
 * Tích hợp:
 *   - GitHub Quick Fetch: LOC (byte/35) + open issues
 *   - GitHub Deep SLOC Scan: đếm dòng lệnh thực sự từng file
 */
export default function Estimation({ onResult }) {
  const toast = useToast();

  // ── Form chính ──────────────────────────────────────────────
  const [form, setForm] = useState({
    project_name: '',
    function_points: 320,
    loc: 18500,
    requirements: 75,
    complexity: 'Medium',
    planned_duration_days: 0,
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // ── GitHub panel ─────────────────────────────────────────────
  const [ghOpen, setGhOpen] = useState(false);
  const [ghForm, setGhForm] = useState({ repo_url: '', token: '' });

  // Quick fetch state
  const [ghLoading, setGhLoading] = useState(false);
  const [ghResult, setGhResult] = useState(null);

  // Deep scan state
  const [scanLoading, setScanLoading] = useState(false);
  const [scanResult, setScanResult] = useState(null);

  // tracks which source filled LOC/Requirements last
  const [locSource, setLocSource] = useState(null); // 'quick' | 'deep'

  // ── Import File panel ────────────────────────────────────────
  const [importOpen, setImportOpen] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [importedProjects, setImportedProjects] = useState(null); // { filename, total, projects[] }
  const [importSearch, setImportSearch] = useState('');
  const fileInputRef = useRef(null);

  // ── Handlers form chính ──────────────────────────────────────
  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!form.project_name.trim()) e.project_name = 'Vui lòng nhập tên dự án';
    if (form.function_points < 0) e.function_points = 'Không được âm';
    if (form.loc < 0) e.loc = 'Không được âm';
    if (form.requirements < 0) e.requirements = 'Không được âm';
    if (form.function_points === 0 && form.loc === 0 && form.requirements === 0)
      e.function_points = 'Ít nhất một giá trị phải lớn hơn 0';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const input = {
        ...form,
        project_name: form.project_name.trim() || 'Untitled',
        planned_duration_days: form.planned_duration_days > 0 ? form.planned_duration_days : null,
      };
      const result = await submitEstimation(input);
      toast.success('Ước lượng thành công!');
      onResult(result);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm({ project_name: '', function_points: 0, loc: 0, requirements: 0, complexity: 'Medium', planned_duration_days: 0 });
    setErrors({});
    setGhResult(null);
    setScanResult(null);
    setLocSource(null);
  };

  // ── Import File handlers ──────────────────────────────────────
  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportLoading(true);
    setImportedProjects(null);
    setImportSearch('');
    try {
      const data = await parseProjectFile(file);
      setImportedProjects(data);
      toast.success(`✅ Đọc thành công ${data.total} dự án từ "${data.filename}"`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setImportLoading(false);
      // Reset input để có thể chọn lại cùng file
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSelectProject = (project) => {
    setForm((prev) => ({
      ...prev,
      project_name: project.project_name || prev.project_name,
      function_points: project.function_points,
      loc: project.loc,
      requirements: project.requirements,
      complexity: project.complexity,
    }));
    setLocSource(null);
    setImportOpen(false);
    toast.success(`📋 Đã điền thông số của "${project.project_name}"`);
  };

  // ── Quick Fetch ──────────────────────────────────────────────
  const handleGhFetch = async () => {
    if (!ghForm.repo_url.trim()) { toast.error('Vui lòng nhập URL GitHub repo'); return; }
    setGhLoading(true);
    setGhResult(null);
    try {
      const data = await fetchGithubData({ repo_url: ghForm.repo_url.trim(), token: ghForm.token.trim() });
      setGhResult(data);
      setForm((prev) => ({ ...prev, loc: data.estimated_loc, requirements: data.open_issues }));
      setLocSource('quick');
      toast.success(`✅ LOC ≈ ${data.estimated_loc.toLocaleString()} | Issues: ${data.open_issues}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGhLoading(false);
    }
  };

  // ── Deep SLOC Scan ───────────────────────────────────────────
  const handleDeepScan = async () => {
    if (!ghForm.repo_url.trim()) { toast.error('Vui lòng nhập URL GitHub repo'); return; }
    setScanLoading(true);
    setScanResult(null);
    try {
      const data = await fetchGithubDeepScan({
        repo_url: ghForm.repo_url.trim(),
        token: ghForm.token.trim(),
        max_files: ghForm.token.trim() ? 500 : 150,
      });
      setScanResult(data);
      // Deep scan điền LOC chính xác hơn — ghi đè quick fetch
      setForm((prev) => ({ ...prev, loc: data.total_sloc }));
      setLocSource('deep');
      toast.success(`🔬 Deep Scan: ${data.total_sloc.toLocaleString()} SLOC từ ${data.files_scanned} file`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setScanLoading(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────
  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 className="page-header__title" style={{ color: '#ee0a0a' }}>Ước lượng Effort</h1>
        <p className="page-header__subtitle">
          Nhập quy mô và độ phức tạp dự án để ước lượng tài nguyên kiểm thử cần thiết.
        </p>
      </div>

      {/* ── Panel Import Excel/CSV ── */}
      <div className="panel" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          onClick={() => setImportOpen((o) => !o)}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: 0, width: '100%', textAlign: 'left',
          }}
        >
          <span style={{ fontSize: '1.2rem' }}>📂</span>
          <span style={{ fontWeight: 600, fontSize: '1rem' }}>Import dự án từ Excel / CSV</span>
          <span style={{ marginLeft: 'auto', fontSize: '0.85rem', color: 'var(--muted)', fontWeight: 400 }}>
            {importOpen ? '▲ Thu gọn' : '▼ Mở rộng'}
          </span>
        </button>

        {importOpen && (
          <div style={{ marginTop: '1rem' }}>
            <p className="muted" style={{ fontSize: '0.875rem', marginBottom: '0.75rem' }}>
              Upload file <strong>Excel (.xlsx)</strong> hoặc <strong>CSV</strong> chứa danh sách dự án.
              Hệ thống sẽ tự động đọc thông số và liệt kê bên dưới — click vào một dự án để điền vào form ước lượng.
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <label
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.5rem 1.2rem', borderRadius: 8, cursor: 'pointer',
                  background: 'var(--primary, #6366f1)', color: '#fff',
                  fontWeight: 600, fontSize: '0.9rem',
                  opacity: importLoading ? 0.6 : 1,
                  pointerEvents: importLoading ? 'none' : 'auto',
                }}
              >
                {importLoading ? '⏳ Đang đọc...' : '📂 Chọn file'}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleImportFile}
                  style={{ display: 'none' }}
                />
              </label>
              {importedProjects && (
                <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                  📄 <strong>{importedProjects.filename}</strong> — {importedProjects.total} dự án
                </span>
              )}
            </div>

            {/* Danh sách dự án từ file */}
            {importedProjects && importedProjects.projects.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                {importedProjects.total > 10 && (
                  <input
                    type="text"
                    placeholder="🔍 Tìm tên dự án..."
                    value={importSearch}
                    onChange={(e) => setImportSearch(e.target.value)}
                    style={{ marginBottom: '0.75rem', maxWidth: 320, width: '100%' }}
                  />
                )}
                <div style={{ maxHeight: 320, overflowY: 'auto', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                    <thead style={{ position: 'sticky', top: 0, background: 'var(--bg-panel, #1e1e2e)', zIndex: 1 }}>
                      <tr style={{ borderBottom: '1px solid var(--border)' }}>
                        <th style={thStyle}>Tên dự án</th>
                        <th style={{ ...thStyle, textAlign: 'right' }}>FP</th>
                        <th style={{ ...thStyle, textAlign: 'right' }}>LOC</th>
                        <th style={{ ...thStyle, textAlign: 'right' }}>Req.</th>
                        <th style={{ ...thStyle, textAlign: 'center' }}>Complexity</th>
                        <th style={thStyle}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {importedProjects.projects
                        .filter((p) =>
                          !importSearch || p.project_name.toLowerCase().includes(importSearch.toLowerCase())
                        )
                        .map((p) => (
                          <tr
                            key={p.index}
                            style={{ borderBottom: '1px solid var(--border-subtle, rgba(255,255,255,0.05))' }}
                          >
                            <td style={tdStyle}>{p.project_name}</td>
                            <td style={{ ...tdStyle, textAlign: 'right', color: 'var(--muted)' }}>{p.function_points.toLocaleString()}</td>
                            <td style={{ ...tdStyle, textAlign: 'right', color: 'var(--muted)' }}>{p.loc.toLocaleString()}</td>
                            <td style={{ ...tdStyle, textAlign: 'right', color: 'var(--muted)' }}>{p.requirements}</td>
                            <td style={{ ...tdStyle, textAlign: 'center' }}>
                              <span style={{
                                display: 'inline-block', padding: '0.1rem 0.6rem', borderRadius: 99,
                                fontSize: '0.75rem', fontWeight: 600,
                                background: p.complexity === 'High' ? 'rgba(239,68,68,0.15)' :
                                  p.complexity === 'Low' ? 'rgba(34,197,94,0.15)' : 'rgba(234,179,8,0.15)',
                                color: p.complexity === 'High' ? '#ef4444' :
                                  p.complexity === 'Low' ? '#22c55e' : '#eab308',
                              }}>
                                {p.complexity}
                              </span>
                            </td>
                            <td style={tdStyle}>
                              <button
                                type="button"
                                onClick={() => handleSelectProject(p)}
                                style={{
                                  padding: '0.25rem 0.75rem', borderRadius: 6, cursor: 'pointer',
                                  background: 'var(--primary, #6366f1)', color: '#fff',
                                  border: 'none', fontSize: '0.78rem', fontWeight: 600,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                Chọn →
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Panel GitHub ── */}
      <div className="panel" style={{ marginBottom: '1rem' }}>
        {/* Header accordion */}
        <button
          type="button"
          onClick={() => setGhOpen((o) => !o)}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: 0, width: '100%', textAlign: 'left',
          }}
        >
          <span style={{ fontSize: '1.2rem' }}>🔗</span>
          <span style={{ fontWeight: 600, fontSize: '1rem' }}>Tự động lấy dữ liệu từ GitHub</span>
          <span style={{ marginLeft: 'auto', fontSize: '0.85rem', color: 'var(--muted)', fontWeight: 400 }}>
            {ghOpen ? '▲ Thu gọn' : '▼ Mở rộng'}
          </span>
        </button>

        {ghOpen && (
          <div style={{ marginTop: '1rem' }}>
            <p className="muted" style={{ fontSize: '0.875rem', marginBottom: '0.75rem' }}>
              Nhập URL repo GitHub. Có 2 chế độ lấy LOC:
              <strong> Quick Fetch</strong> (ước tính nhanh từ bytes) và{' '}
              <strong> 🔬 Deep Scan</strong> (đọc từng file, đếm dòng lệnh thực sự, loại bỏ comment).
            </p>

            {/* Input URL + Token */}
            <div className="form-row">
              <div className="form-group" style={{ flex: 2 }}>
                <label htmlFor="gh-url">URL GitHub Repo *</label>
                <input
                  id="gh-url"
                  type="text"
                  placeholder="https://github.com/owner/repo-name"
                  value={ghForm.repo_url}
                  onChange={(e) => setGhForm((p) => ({ ...p, repo_url: e.target.value }))}
                />
              </div>
              <div className="form-group" style={{ flex: 2 }}>
                <label htmlFor="gh-token">
                  Personal Access Token{' '}
                  <span className="muted" style={{ fontWeight: 400 }}>(tuỳ chọn — repo private)</span>
                </label>
                <input
                  id="gh-token"
                  type="password"
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                  value={ghForm.token}
                  onChange={(e) => setGhForm((p) => ({ ...p, token: e.target.value }))}
                />
              </div>
            </div>

            {/* Nút hành động */}
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleGhFetch}
                disabled={ghLoading || scanLoading}
                title="Ước tính nhanh LOC từ bytes ngôn ngữ và lấy số Issues mở"
              >
                {ghLoading ? '⏳ Đang lấy...' : '⚡ Quick Fetch (LOC + Issues)'}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleDeepScan}
                disabled={ghLoading || scanLoading}
                title="Tải từng file nguồn, loại bỏ comment và dòng trống, đếm SLOC chính xác"
              >
                {scanLoading ? '⏳ Đang quét...' : '🔬 Deep Scan SLOC (Chính xác)'}
              </button>
              {scanLoading && (
                <span className="muted" style={{ alignSelf: 'center', fontSize: '0.8rem' }}>
                  Đang tải {'\u2026'} ({ghForm.repo_url.includes('github') ? 'có thể mất 10–30 giây cho repo lớn' : ''})
                </span>
              )}
            </div>

            {/* Kết quả Quick Fetch */}
            {ghResult && !scanResult && (
              <div style={resultBoxStyle('quick')}>
                <strong>⚡ Quick Fetch — {ghResult.owner}/{ghResult.repo}</strong>
                {ghResult.description && <span className="muted"> — {ghResult.description}</span>}
                <br />
                <span>Ngôn ngữ: {Object.keys(ghResult.languages || {}).join(', ') || '—'}</span>
                {'  '}|{'  '}
                <span>Tổng bytes: {(ghResult.total_bytes || 0).toLocaleString()}</span>
                <br />
                <strong style={{ color: 'var(--success, #22c55e)' }}>
                  ✅ LOC ước tính: {(ghResult.estimated_loc || 0).toLocaleString()} dòng
                </strong>
                {'  |  '}
                <strong style={{ color: 'var(--success, #22c55e)' }}>
                  Issues mở: {ghResult.open_issues || 0}
                </strong>
              </div>
            )}

            {/* Kết quả Deep Scan */}
            {scanResult && (
              <div style={resultBoxStyle('deep')}>
                <div style={{ marginBottom: '0.5rem' }}>
                  <strong>🔬 Deep Scan — {scanResult.owner}/{scanResult.repo}</strong>
                  {scanResult.description && <span className="muted"> — {scanResult.description}</span>}
                  {'  '}
                  <span className="muted" style={{ fontSize: '0.8rem' }}>
                    (branch: {scanResult.branch})
                  </span>
                </div>

                {scanResult.is_truncated && (
                  <div style={{ color: 'var(--warning, #f59e0b)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
                    ⚠️ Repo lớn — chỉ quét {scanResult.files_scanned}/{scanResult.total_source_files} file.
                    Nhập Personal Access Token để tăng giới hạn.
                  </div>
                )}

                <div style={{ marginBottom: '0.5rem' }}>
                  <strong style={{ color: 'var(--success, #22c55e)', fontSize: '1.05rem' }}>
                    ✅ Tổng SLOC chính xác: {scanResult.total_sloc.toLocaleString()} dòng lệnh thực sự
                  </strong>
                  {'  '}
                  <span className="muted" style={{ fontSize: '0.8rem' }}>
                    (từ {scanResult.files_scanned} file nguồn, loại bỏ comment + dòng trống)
                  </span>
                </div>

                {/* Bảng phân tích theo ngôn ngữ */}
                {scanResult.breakdown && scanResult.breakdown.length > 0 && (
                  <table style={tableStyle}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border)' }}>
                        <th style={thStyle}>Ngôn ngữ</th>
                        <th style={{ ...thStyle, textAlign: 'right' }}>Files</th>
                        <th style={{ ...thStyle, textAlign: 'right' }}>SLOC</th>
                        <th style={{ ...thStyle, textAlign: 'right' }}>%</th>
                        <th style={{ ...thStyle, paddingLeft: '0.5rem' }}>Tỷ lệ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scanResult.breakdown.map((row) => (
                        <tr key={row.ext} style={{ borderBottom: '1px solid var(--border-subtle, rgba(255,255,255,0.06))' }}>
                          <td style={tdStyle}>{row.language}</td>
                          <td style={{ ...tdStyle, textAlign: 'right', color: 'var(--muted)' }}>{row.files}</td>
                          <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 600 }}>{row.sloc.toLocaleString()}</td>
                          <td style={{ ...tdStyle, textAlign: 'right', color: 'var(--muted)' }}>{row.percent}%</td>
                          <td style={{ ...tdStyle, paddingLeft: '0.5rem', width: 120 }}>
                            <div style={{
                              height: 8, borderRadius: 4, background: 'var(--border)',
                              overflow: 'hidden',
                            }}>
                              <div style={{
                                height: '100%', borderRadius: 4,
                                width: `${row.percent}%`,
                                background: 'var(--primary, #6366f1)',
                              }} />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Form chính ── */}
      <div className="panel">
        <form onSubmit={handleSubmit}>
          <h3 style={{ marginBottom: '0.75rem' }}>Thông tin dự án</h3>
          <div className="form-group" style={{ maxWidth: 500 }}>
            <label htmlFor="est-name">Tên dự án *</label>
            <input
              id="est-name"
              type="text"
              placeholder="VD: Apollo Migration QA"
              value={form.project_name}
              onChange={(e) => handleChange('project_name', e.target.value)}
              style={errors.project_name ? { borderColor: 'var(--danger)' } : undefined}
            />
            {errors.project_name && (
              <small style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.project_name}</small>
            )}
          </div>

          <hr className="divider" />

          <h3 style={{ marginBottom: '0.5rem' }}>Kích thước &amp; Độ phức tạp</h3>

          {locSource && (
            <p style={{ fontSize: '0.8rem', marginBottom: '0.5rem', color: 'var(--success, #22c55e)' }}>
              {locSource === 'deep'
                ? '🔬 LOC đã được Deep Scan điền chính xác từ GitHub. Bạn có thể chỉnh thêm nếu cần.'
                : '⚡ LOC và Requirements đã được Quick Fetch điền từ GitHub.'}
            </p>
          )}

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="est-fp">Function Points</label>
              <input
                id="est-fp"
                type="number" min="0" step="any"
                value={form.function_points}
                onChange={(e) => handleChange('function_points', Number(e.target.value))}
                style={errors.function_points ? { borderColor: 'var(--danger)' } : undefined}
              />
              {errors.function_points && (
                <small style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.function_points}</small>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="est-loc">
                LOC (Lines of Code)
                {locSource === 'deep' && <span style={{ color: 'var(--success, #22c55e)', marginLeft: 6, fontSize: '0.75rem' }}>🔬 Deep Scan</span>}
                {locSource === 'quick' && <span style={{ color: 'var(--success, #22c55e)', marginLeft: 6, fontSize: '0.75rem' }}>⚡ Quick Fetch</span>}
              </label>
              <input
                id="est-loc"
                type="number" min="0" step="any"
                value={form.loc}
                onChange={(e) => handleChange('loc', Number(e.target.value))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="est-req">
                Số lượng Requirements
                {locSource === 'quick' && ghResult && (
                  <span style={{ color: 'var(--success, #22c55e)', marginLeft: 6, fontSize: '0.75rem' }}>⚡ GitHub Issues</span>
                )}
              </label>
              <input
                id="est-req"
                type="number" min="0" step="any"
                value={form.requirements}
                onChange={(e) => handleChange('requirements', Number(e.target.value))}
              />
            </div>
          </div>

          <div className="form-row" style={{ marginTop: '0.5rem' }}>
            <div className="form-group">
              <label htmlFor="est-complexity">Complexity</label>
              <select
                id="est-complexity"
                value={form.complexity}
                onChange={(e) => handleChange('complexity', e.target.value)}
              >
                {COMPLEXITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="est-duration">Thời gian dự kiến (ngày, tuỳ chọn)</label>
              <input
                id="est-duration"
                type="number" min="0" step="1"
                value={form.planned_duration_days}
                onChange={(e) => handleChange('planned_duration_days', Number(e.target.value))}
              />
              <small className="muted">Đặt 0 để AI tự ước lượng lịch trình.</small>
            </div>
          </div>

          <div className="btn-row" style={{ marginTop: '1.25rem' }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? '⏳ Đang xử lý...' : '🧮 Ước lượng'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              Đặt lại
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Style helpers ─────────────────────────────────────────────
const resultBoxStyle = (type) => ({
  marginTop: '0.75rem',
  padding: '0.75rem 1rem',
  borderRadius: 8,
  background: type === 'deep'
    ? 'rgba(99,102,241,0.08)'
    : 'rgba(34,197,94,0.08)',
  border: `1px solid ${type === 'deep' ? 'var(--primary, #6366f1)' : 'var(--success, #22c55e)'}`,
  fontSize: '0.875rem',
  lineHeight: 1.7,
});

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  marginTop: '0.5rem',
  fontSize: '0.82rem',
};

const thStyle = {
  textAlign: 'left',
  padding: '0.3rem 0.5rem',
  color: 'var(--muted)',
  fontWeight: 600,
  fontSize: '0.75rem',
  textTransform: 'uppercase',
  letterSpacing: '0.03em',
};

const tdStyle = {
  padding: '0.3rem 0.5rem',
};
