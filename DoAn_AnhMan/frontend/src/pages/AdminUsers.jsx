import { useState, useEffect } from 'react';
import { fetchUsers, createUser, deleteUser } from '../api/client';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { SkeletonTable } from '../components/Skeleton';
import { useToast } from '../context/ToastContext';
import './pages.css';

/**
 * AdminUsers — trang quản lý user (chỉ admin).
 * Tạo mới, xem danh sách, xoá user.
 */
export default function AdminUsers() {
  const toast = useToast();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    username: '',
    password: '',
    display_name: '',
    role: 'user',
  });

  const load = () => {
    fetchUsers()
      .then((d) => setUsers(d.users))
      .catch((e) => setError(e.message));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.password) {
      toast.warning('Vui lòng điền đầy đủ username và password');
      return;
    }
    setCreating(true);
    try {
      await createUser(form);
      toast.success(`Đã tạo tài khoản "${form.username}"`);
      setForm({ username: '', password: '', display_name: '', role: 'user' });
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUser(deleteTarget);
      toast.success('Đã xoá tài khoản');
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
        <h1 className="page-header__title">Quản lý Users</h1>
        <p className="page-header__subtitle">
          Tạo và quản lý tài khoản người dùng hệ thống.
        </p>
      </div>

      {/* Create button */}
      <div className="section">
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Đóng' : '+ Tạo tài khoản mới'}
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="panel section fade-in">
          <div className="panel-header">Tạo tài khoản mới</div>
          <form onSubmit={handleCreate}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="adm-user">Username *</label>
                <input
                  id="adm-user"
                  type="text"
                  placeholder="Ít nhất 3 ký tự"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="adm-pass">Password *</label>
                <input
                  id="adm-pass"
                  type="password"
                  placeholder="Ít nhất 6 ký tự"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="adm-display">Tên hiển thị</label>
                <input
                  id="adm-display"
                  type="text"
                  placeholder="Tuỳ chọn"
                  value={form.display_name}
                  onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="adm-role">Role</label>
                <select
                  id="adm-role"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? '⏳ Đang tạo...' : '✓ Tạo tài khoản'}
            </button>
          </form>
        </div>
      )}

      {/* Users table */}
      <div className="panel">
        <div className="panel-header">Danh sách tài khoản</div>
        {!users ? (
          <SkeletonTable rows={4} cols={5} />
        ) : users.length === 0 ? (
          <EmptyState icon="👥" title="Chưa có user nào" />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Tên hiển thị</th>
                  <th>Role</th>
                  <th>Ngày tạo</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td><strong>{u.username}</strong></td>
                    <td>{u.display_name}</td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'badge--in-progress' : 'badge--estimated'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td>{u.created_at}</td>
                    <td>
                      {u.role !== 'admin' && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setDeleteTarget(u.id)}
                          title="Xoá tài khoản"
                        >
                          🗑️
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Xoá tài khoản?"
        message="Tài khoản sẽ bị xoá vĩnh viễn. Hành động này không thể hoàn tác."
        confirmLabel="Xoá"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
