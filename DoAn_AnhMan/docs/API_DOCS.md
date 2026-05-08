# API Documentation — TestEstimate Pro

## Xác thực (Authentication)

Tất cả endpoint (trừ `/api/login` và `/api/health`) yêu cầu JWT token.

### Luồng xác thực

1. Gọi `POST /api/login` với username/password
2. Nhận JWT token trong response
3. Gắn token vào header mọi request tiếp theo:
   ```
   Authorization: Bearer <token>
   ```
4. Token hết hạn sau 24 giờ (cấu hình qua `TOKEN_EXPIRY_HOURS`)

---

## Endpoints

### POST `/api/login`

Đăng nhập, nhận JWT token.

**Request:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response (200):**
```json
{
  "ok": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "username": "admin",
    "role": "admin",
    "display_name": "Administrator"
  }
}
```

**Response (401):**
```json
{
  "error": "Sai tên đăng nhập hoặc mật khẩu"
}
```

---

### GET `/api/me`

Lấy thông tin user hiện tại từ token.

**Response (200):**
```json
{
  "user": {
    "id": 1,
    "username": "admin",
    "role": "admin",
    "display_name": "Administrator"
  }
}
```

---

### GET `/api/dashboard`

Dữ liệu tổng quan cho Dashboard.

**Response (200):**
```json
{
  "total_projects": 15,
  "estimated_count": 10,
  "completed_count": 3,
  "in_progress_count": 2,
  "historical_rows": 50,
  "effort_by_complexity": {
    "labels": ["Low", "Medium", "High"],
    "values": [25.3, 45.7, 82.1]
  },
  "metrics": {
    "test_cases_r2": 0.85,
    "effort_r2": 0.78,
    "duration_r2": 0.72,
    "model_type": "RandomForestRegressor"
  },
  "recent_projects": [...]
}
```

---

### GET `/api/projects`

Danh sách dự án với phân trang, search, filter.

**Query params:**
| Param | Mặc định | Mô tả |
|-------|----------|-------|
| page | 1 | Trang hiện tại |
| per_page | 20 | Số dòng mỗi trang (max 100) |
| search | "" | Tìm theo tên dự án |
| status | "" | Filter theo trạng thái |

**Response (200):**
```json
{
  "projects": [...],
  "total": 15,
  "page": 1,
  "per_page": 20,
  "total_pages": 1
}
```

---

### PATCH `/api/projects/:id`

Cập nhật trạng thái dự án.

**Request:**
```json
{
  "status": "In Progress"
}
```

**Trạng thái hợp lệ:** `Estimated`, `Planning`, `In Progress`, `Completed`, `Cancelled`

---

### DELETE `/api/projects/:id`

Soft delete dự án (có thể khôi phục).

---

### POST `/api/projects/:id/restore`

Khôi phục dự án đã soft delete.

---

### POST `/api/estimate`

Ước lượng effort kiểm thử.

**Request:**
```json
{
  "project_name": "Apollo Migration QA",
  "function_points": 320,
  "loc": 18500,
  "requirements": 75,
  "complexity": "Medium",
  "planned_duration_days": null
}
```

**Response (200):**
```json
{
  "prediction": {
    "estimated_test_cases": 147,
    "estimated_effort_person_days": 60.1,
    "predicted_duration_days": 18,
    "estimated_duration_days": 18,
    "duration_source": "duration model",
    "recommended_team_size": 4,
    "baseline_test_case_point": 72.5,
    "baseline_effort_person_days": 26.9
  },
  "report": "===== AI-assisted Test Effort Estimation Report =====...",
  "project_input": {
    "project_name": "Apollo Migration QA",
    "function_points": 320,
    "loc": 18500,
    "requirements": 75,
    "complexity": "Medium",
    "planned_duration_days": null
  }
}
```

---

### POST `/api/save-result`

Lưu kết quả estimation vào database.

**Request:**
```json
{
  "project_name": "Apollo Migration QA",
  "estimated_test_cases": 147,
  "estimated_effort_person_days": 60.1,
  "estimated_duration_days": 18,
  "recommended_team_size": 4,
  "input_params": { ... }
}
```

---

### GET `/api/historical-data`

Dữ liệu kiểm thử lịch sử với phân trang.

**Query params:**
| Param | Mặc định | Mô tả |
|-------|----------|-------|
| page | 1 | Trang |
| per_page | 20 | Dòng/trang |
| complexity | "" | Filter: "Low,Medium,High" |
| search | "" | Search project ID |

---

### POST `/api/upload-data`

Upload file Excel/CSV làm historical data mới.

**Request:** `multipart/form-data` với field `file`

**File hỗ trợ:** `.xlsx`, `.xls`, `.csv`

---

### GET `/api/model-info`

Thông tin ML model và evaluation metrics.

---

### POST `/api/retrain`

Train lại model từ dữ liệu hiện tại.

---

### GET `/api/admin/users` (Admin only)

Danh sách tất cả users.

---

### POST `/api/admin/users` (Admin only)

Tạo user mới.

**Request:**
```json
{
  "username": "qa_lead",
  "password": "securepass123",
  "display_name": "QA Team Lead",
  "role": "user"
}
```

---

### DELETE `/api/admin/users/:id` (Admin only)

Xoá user (không cho xoá admin).

---

### GET `/api/health`

Health check (không cần auth).

**Response (200):**
```json
{
  "status": "ok",
  "service": "TestEstimate Pro API"
}
```

---

## Rate Limiting

| Endpoint | Giới hạn |
|----------|----------|
| Mặc định | 200 requests/phút |
| `/api/login` | 10 requests/phút |
| `/api/estimate` | 30 requests/phút |
| `/api/retrain` | 3 requests/phút |
| `/api/upload-data` | 5 requests/phút |
| `/api/admin/users` (POST) | 20 requests/phút |

Khi vượt giới hạn, response trả `429 Too Many Requests`.
