# TestEstimate Pro

**AI-assisted Test Effort Estimation Tool** — Công cụ ước lượng effort kiểm thử phần mềm sử dụng Machine Learning.

Hệ thống sử dụng dữ liệu kiểm thử lịch sử kết hợp mô hình RandomForest để dự đoán:
- Số lượng test case cần thiết
- Effort kiểm thử (person-days)
- Thời gian kiểm thử dự kiến
- Quy mô team khuyến nghị

---

## Tính năng

| Tính năng | Mô tả |
|-----------|-------|
| 🔐 **Xác thực JWT** | Đăng nhập bảo mật, token persist, phân quyền admin/user |
| 📊 **Dashboard** | Tổng quan dữ liệu, biểu đồ effort theo complexity |
| 🧮 **Ước lượng AI** | Nhập FP, LOC, requirements, complexity → dự đoán effort |
| 📁 **Quản lý dự án** | CRUD, soft-delete (khôi phục được), đổi trạng thái, search, phân trang |
| 📋 **Báo cáo** | Phân rã effort theo phase, đề xuất nhân sự, đánh giá rủi ro |
| 🗂️ **Dữ liệu lịch sử** | Xem, filter, search, upload file Excel/CSV mới |
| 🤖 **AI Model** | Xem metrics (MAE, R²), train lại model |
| 👥 **Quản lý Users** | Admin tạo/xoá tài khoản |
| 🌙 **Dark mode** | Toggle giao diện sáng/tối |
| 📱 **Responsive** | Hoạt động tốt trên mobile, tablet, desktop |

---

## Kiến trúc hệ thống

```
React + Vite (Frontend)  ←→  Flask REST API (Backend)  ←→  PostgreSQL / SQLite
         :3000                       :5000                      Database
```

### Tech Stack

| Layer | Công nghệ |
|-------|-----------|
| Frontend | React 18, Vite 5, Recharts |
| Backend | Flask, Flask-CORS, Flask-Limiter |
| Auth | JWT (PyJWT), bcrypt |
| ML | scikit-learn RandomForest, KNN fallback |
| Database | PostgreSQL (production) / SQLite (dev) |
| Deploy | Docker, Gunicorn/Waitress |

---

## Cài đặt & Chạy Local

### Yêu cầu

- Python 3.10+
- Node.js 18+
- (Tuỳ chọn) PostgreSQL 14+

### 1. Clone & cài đặt

```bash
# Clone project
git clone <repo-url>
cd DoAn_AnhMan

# Cài Python dependencies
python -m pip install -r requirements.txt

# Cài Node.js dependencies
cd frontend
npm install
cd ..
```

### 2. Cấu hình

```bash
# Copy file cấu hình
cp .env.example .env

# Chỉnh sửa .env nếu cần (đổi SECRET_KEY cho production!)
```

### 3. Chạy Development

**Terminal 1 — Backend:**
```bash
python api_server.py
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

Truy cập: **http://localhost:3000**

### 4. Tài khoản demo

```
Username: admin
Password: admin123
```

---

## Chạy Production

### Cách 1: Script tự động

```bash
python start.py
```

Script sẽ tự build frontend, init database, và chạy server production.

### Cách 2: Docker

```bash
docker-compose up --build -d
```

### Cách 3: Thủ công

```bash
# Build frontend
cd frontend && npm run build && cd ..

# Chạy server
gunicorn api_server:app --bind 0.0.0.0:5000 --workers 4
```

---

## Deploy

Xem chi tiết trong [DEPLOY.md](DEPLOY.md).

**Hỗ trợ:**
- Railway
- Render
- Docker / VPS
- Vercel (frontend) + Render (backend)

---

## API Documentation

Xem chi tiết trong [API_DOCS.md](API_DOCS.md).

### Endpoints tóm tắt

| Method | Endpoint | Auth | Mô tả |
|--------|----------|------|-------|
| POST | `/api/login` | ✕ | Đăng nhập, nhận JWT token |
| GET | `/api/me` | ✓ | Thông tin user hiện tại |
| GET | `/api/dashboard` | ✓ | Dữ liệu tổng quan |
| GET | `/api/projects` | ✓ | Danh sách dự án (phân trang) |
| PATCH | `/api/projects/:id` | ✓ | Cập nhật trạng thái |
| DELETE | `/api/projects/:id` | ✓ | Soft delete dự án |
| POST | `/api/projects/:id/restore` | ✓ | Khôi phục dự án đã xoá |
| POST | `/api/estimate` | ✓ | Ước lượng effort |
| POST | `/api/save-result` | ✓ | Lưu kết quả |
| GET | `/api/historical-data` | ✓ | Dữ liệu lịch sử (phân trang) |
| POST | `/api/upload-data` | ✓ | Upload file dữ liệu mới |
| GET | `/api/model-info` | ✓ | Thông tin ML model |
| POST | `/api/retrain` | ✓ | Train lại model |
| GET | `/api/admin/users` | Admin | Danh sách users |
| POST | `/api/admin/users` | Admin | Tạo user mới |
| DELETE | `/api/admin/users/:id` | Admin | Xoá user |
| GET | `/api/health` | ✕ | Health check |

---

## Database Schema

### Bảng `users`

| Cột | Kiểu | Mô tả |
|-----|------|-------|
| id | SERIAL | Primary key |
| username | VARCHAR(100) | Unique, bắt buộc |
| password_hash | VARCHAR(255) | bcrypt hash |
| role | VARCHAR(20) | 'admin' hoặc 'user' |
| display_name | VARCHAR(200) | Tên hiển thị |
| created_at | TIMESTAMP | Ngày tạo |

### Bảng `projects`

| Cột | Kiểu | Mô tả |
|-----|------|-------|
| id | SERIAL | Primary key |
| user_id | INTEGER | FK → users.id |
| project_name | VARCHAR(300) | Tên dự án |
| project_type | VARCHAR(100) | Loại (Software Testing) |
| created_date | DATE | Ngày tạo |
| status | VARCHAR(50) | Estimated/Planning/In Progress/Completed/Cancelled |
| estimated_test_cases | INTEGER | Số test case ước lượng |
| estimated_effort_person_days | REAL | Effort (PD) |
| estimated_duration_days | INTEGER | Duration (ngày) |
| recommended_team_size | INTEGER | Team size |
| input_params | TEXT (JSON) | Thông số đầu vào |
| deleted_at | TIMESTAMP | NULL = active, có giá trị = soft deleted |

---

## Cấu trúc thư mục

```
DoAn_AnhMan/
├── api_server.py          # Flask REST API server
├── auth.py                # JWT authentication module
├── db.py                  # Database manager (PostgreSQL/SQLite)
├── p10_test_effort_estimator.py  # Core ML estimation engine
├── start.py               # Production startup script
├── quick_check.py         # Quick validation script
├── requirements.txt       # Python dependencies
├── .env.example           # Environment config template
├── Dockerfile             # Docker build
├── docker-compose.yml     # Docker Compose
├── mock_test_effort_data.xlsx    # Sample historical data
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx       # Entry point
│       ├── App.jsx        # Root component
│       ├── index.css      # Design system (dark mode)
│       ├── api/
│       │   └── client.js  # API client with JWT
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   └── ToastContext.jsx
│       ├── components/
│       │   ├── Layout/
│       │   │   ├── Sidebar.jsx
│       │   │   └── Sidebar.css
│       │   ├── MetricCard.jsx/.css
│       │   ├── LoginPage.jsx/.css
│       │   ├── Toast.jsx/.css
│       │   ├── Skeleton.jsx/.css
│       │   ├── EmptyState.jsx
│       │   ├── ConfirmDialog.jsx/.css
│       │   ├── Pagination.jsx/.css
│       │   └── StatusBadge.jsx
│       └── pages/
│           ├── Dashboard.jsx
│           ├── Projects.jsx
│           ├── Estimation.jsx
│           ├── Results.jsx
│           ├── Reports.jsx
│           ├── HistoricalData.jsx
│           ├── AIModel.jsx
│           ├── AdminUsers.jsx
│           └── pages.css
└── output_reports/        # Generated reports
```

---

## License

© 2026 TestEstimate Pro. All rights reserved.
