import { useState, useEffect, useCallback } from 'react';
import { fetchProjects, deleteProject, updateProjectStatus } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import { SkeletonTable } from '../components/Skeleton';
import { useToast } from '../context/ToastContext';
import './pages.css';

const STATUSES = ['', 'Estimated', 'Planning', 'In Progress', 'Completed', 'Cancelled'];

/**
 * Projects — danh sách dự án với search, filter, phân trang,
 * đổi trạng thái, xoá (soft delete).
 */
export default function Projects() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(() => {
    fetchProjects(page, 15, search, statusFilter)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [page, search, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleStatusFilter = (e) => {
    setStatusFilter(e.target.value);
    setPage(1);
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await updateProjectStatus(id, newStatus);
      toast.success('Đã cập nhật trạng thái');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProject(deleteTarget);
      toast.success('Đã xoá dự án (có thể khôi phục)');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (error) return <div className="alert alert-danger">{error}</div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 className="page-header__title">Dự án</h1>
        <p className="page-header__subtitle">
          Quản lý các dự án đã được ước lượng effort kiểm thử.
        </p>
      </div>

      {/* Filters */}
      <div className="filter-row">
        <div className="form-group">
          <label htmlFor="proj-search">Tìm kiếm</label>
          <input
            id="proj-search"
            type="text"
            placeholder="Tên dự án..."
            value={search}
            onChange={handleSearch}
          />
        </div>
        <div className="form-group">
          <label htmlFor="proj-status">Trạng thái</label>
          <select id="proj-status" value={statusFilter} onChange={handleStatusFilter}>
            <option value="">Tất cả</option>
            {STATUSES.filter(Boolean).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="panel">
        {!data ? (
          <SkeletonTable rows={5} cols={7} />
        ) : data.projects.length === 0 ? (
          <EmptyState
            icon="📁"
            title="Không tìm thấy dự án"
            description="Tạo ước lượng mới và bấm Lưu kết quả."
          />
        ) : (
          <>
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
                    <th>Team</th>
                    <th>Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {data.projects.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.project_name}</strong></td>
                      <td>{p.project_type}</td>
                      <td>{p.created_date}</td>
                      <td>
                        <select
                          className="btn-sm"
                          value={p.status}
                          onChange={(e) => handleStatusChange(p.id, e.target.value)}
                          style={{
                            border: '1px solid var(--line)',
                            borderRadius: 'var(--radius-sm)',
                            padding: '0.2rem 0.4rem',
                            fontSize: '0.78rem',
                            background: 'var(--panel)',
                            color: 'var(--ink)',
                            cursor: 'pointer',
                          }}
                        >
                          {STATUSES.filter(Boolean).map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td>{p.estimated_test_cases}</td>
                      <td>{p.estimated_effort_person_days}</td>
                      <td>{p.recommended_team_size}</td>
                      <td>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setDeleteTarget(p.id)}
                          title="Xoá dự án"
                          aria-label={`Xoá ${p.project_name}`}
                        >
                          🗑️
                        </button>
                      </td>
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

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Xoá dự án?"
        message="Dự án sẽ bị xoá mềm và có thể khôi phục sau. Bạn có chắc chắn?"
        confirmLabel="Xoá"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
