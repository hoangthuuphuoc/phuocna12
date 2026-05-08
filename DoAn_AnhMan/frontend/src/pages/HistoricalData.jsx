import { useState, useEffect, useCallback } from 'react';
import { fetchHistoricalData, uploadData } from '../api/client';
import Pagination from '../components/Pagination';
import { SkeletonTable } from '../components/Skeleton';
import { useToast } from '../context/ToastContext';
import './pages.css';

const ALL_COMPLEXITIES = ['Low', 'Medium', 'High'];

/**
 * HistoricalData — bảng dữ liệu kiểm thử lịch sử,
 * hỗ trợ filter theo complexity, search project ID, phân trang, và upload file mới.
 */
export default function HistoricalData() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState(ALL_COMPLEXITIES);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(() => {
    fetchHistoricalData({
      complexity: filter.join(','),
      search,
      page,
      per_page: 20,
    })
      .then(setData)
      .catch((e) => setError(e.message));
  }, [filter, search, page]);

  useEffect(() => { load(); }, [load]);

  const toggleComplexity = (c) => {
    setFilter((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
    );
    setPage(1);
  };

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadData(file);
      toast.success('File uploaded thành công. Dữ liệu đã được cập nhật.');
      load();
    } catch (err) {
      toast.error(`Upload thất bại: ${err.message}`);
    } finally {
      setUploading(false);
      e.target.value = ''; // Reset input
    }
  };

  if (error) return <div className="alert alert-danger">{error}</div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 className="page-header__title">Dữ liệu kiểm thử lịch sử</h1>
        <p className="page-header__subtitle">
          Dữ liệu Excel dùng để huấn luyện mô hình AI ước lượng effort.
        </p>
      </div>

      {/* Upload */}
      <div className="panel section">
        <div className="panel-header">Upload dữ liệu mới</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
            📂 Chọn file Excel/CSV
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleUpload}
              style={{ display: 'none' }}
              disabled={uploading}
            />
          </label>
          {uploading && <span className="muted loading-pulse">Đang upload...</span>}
        </div>
      </div>

      {/* Filters */}
      <div className="filter-row">
        <div className="form-group">
          <label>Filter by Complexity</label>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {ALL_COMPLEXITIES.map((c) => (
              <button
                key={c}
                className={`btn btn-sm ${filter.includes(c) ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => toggleComplexity(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="hist-search">Search Project ID</label>
          <input
            id="hist-search"
            type="text"
            placeholder="Nhập project ID..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
      </div>

      {/* Data table */}
      <div className="panel">
        <div className="panel-header">
          Dữ liệu ({data?.total || 0} dòng)
        </div>

        {!data ? (
          <SkeletonTable rows={8} cols={6} />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    {data.data.length > 0 &&
                      Object.keys(data.data[0]).map((col) => (
                        <th key={col}>{col}</th>
                      ))
                    }
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((row, i) => (
                    <tr key={i}>
                      {Object.values(row).map((val, j) => (
                        <td key={j}>{val}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={data.page}
              totalPages={data.total_pages}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
