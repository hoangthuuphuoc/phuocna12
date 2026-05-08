# Hướng dẫn Deploy — TestEstimate Pro

## Mục lục

1. [Railway](#1-railway-khuyến-nghị)
2. [Render](#2-render)
3. [Docker / VPS](#3-docker--vps)

---

## 1. Railway (Khuyến nghị)

Railway là PaaS dễ dùng nhất cho dự án Python + Node.js.

### Bước 1: Tạo project trên Railway

1. Đăng ký tại [railway.app](https://railway.app)
2. Chọn **New Project → Deploy from GitHub repo**
3. Kết nối GitHub và chọn repo `DoAn_AnhMan`

### Bước 2: Thêm PostgreSQL

1. Trong project, bấm **+ New → Database → PostgreSQL**
2. Railway tự cung cấp `DATABASE_URL` cho app

### Bước 3: Cấu hình Environment Variables

Vào **Settings → Variables**, thêm:

```
SECRET_KEY=<tạo chuỗi ngẫu nhiên dài>
DATA_FILE_PATH=mock_test_effort_data.xlsx
FLASK_DEBUG=false
```

Railway tự set `DATABASE_URL` và `PORT`.

### Bước 4: Cấu hình Build

Railway tự nhận diện Dockerfile. Nếu muốn chạy không Docker:

**Build command:**
```
cd frontend && npm install && npm run build && cd .. && pip install -r requirements.txt
```

**Start command:**
```
python start.py
```

### Bước 5: Deploy

Push code lên GitHub → Railway tự deploy.

Truy cập: `https://<project-name>.up.railway.app`

---

## 2. Render

### Bước 1: Tạo Web Service

1. Đăng ký tại [render.com](https://render.com)
2. **New → Web Service → Connect repository**
3. Chọn repo `DoAn_AnhMan`

### Bước 2: Cấu hình

| Trường | Giá trị |
|--------|---------|
| Environment | Docker |
| Instance Type | Free / Starter |
| Health Check Path | `/api/health` |

### Bước 3: Thêm PostgreSQL

1. **New → PostgreSQL** → tạo database
2. Copy **Internal Database URL**
3. Paste vào Environment Variable `DATABASE_URL` của Web Service

### Bước 4: Environment Variables

```
SECRET_KEY=<chuỗi ngẫu nhiên>
DATABASE_URL=<PostgreSQL URL từ bước 3>
DATA_FILE_PATH=mock_test_effort_data.xlsx
FLASK_DEBUG=false
```

### Bước 5: Deploy

Render tự build và deploy khi push code. Mỗi lần push = auto deploy.

---

## 3. Docker / VPS

### Yêu cầu VPS

- Ubuntu 22.04+ / Debian 12+
- Docker + Docker Compose
- 1 GB RAM, 10 GB disk

### Bước 1: Cài Docker

```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo apt install docker-compose-plugin
```

### Bước 2: Clone và cấu hình

```bash
git clone <repo-url>
cd DoAn_AnhMan

# Tạo file .env
cp .env.example .env

# Chỉnh sửa .env
nano .env
```

Đổi `SECRET_KEY` thành chuỗi ngẫu nhiên dài.

### Bước 3: Bật PostgreSQL (tuỳ chọn)

Mở `docker-compose.yml`, bỏ comment phần `postgres:` service.

Thêm vào `.env`:
```
DATABASE_URL=postgresql://testestimate:postgres123@postgres:5432/testestimate
```

### Bước 4: Build và chạy

```bash
docker compose up --build -d
```

### Bước 5: Kiểm tra

```bash
# Xem logs
docker compose logs -f app

# Health check
curl http://localhost:5000/api/health
```

### Reverse proxy (Nginx)

Nếu muốn dùng domain:

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

---

## Lưu ý chung

1. **LUÔN đổi `SECRET_KEY`** cho production — đừng dùng giá trị mặc định
2. Backup database thường xuyên
3. Set `FLASK_DEBUG=false` cho production
4. Dùng HTTPS (Railway/Render tự cấp SSL, VPS cần cấu hình thêm)
5. Monitor health check endpoint `/api/health`
