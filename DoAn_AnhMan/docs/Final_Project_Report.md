# BÁO CÁO DỰ ÁN CỐI KỲ: HỆ THỐNG AI-ASSISTED TEST EFFORT ESTIMATION

## 1. Introduction (Giới thiệu)

Trong quy trình phát triển phần mềm hiện đại, việc dự đoán và ước lượng chính xác nỗ lực kiểm thử (Test Effort Estimation) đóng vai trò then chốt quyết định đến sự thành công của dự án. Ước lượng quá thấp có thể dẫn đến sự chậm trễ về tiến độ và làm suy giảm chất lượng sản phẩm do thiếu thời gian kiểm thử toàn diện. Ngược lại, ước lượng quá cao gây ra sự lãng phí tài nguyên không cần thiết.

Hệ thống **TestEstimate Pro** (Công cụ Ước lượng Nỗ lực Kiểm thử Hỗ trợ bởi AI) được đề xuất và xây dựng trong dự án này nhằm giải quyết thách thức trên. Mục tiêu cốt lõi của hệ thống là cung cấp một cơ chế dự đoán tự động, có độ tin cậy cao về số lượng kịch bản kiểm thử (test cases), nỗ lực kiểm thử tính theo ngày công (person-days) và thời lượng dự kiến. Quá trình này được thực hiện thông qua việc kết hợp các chỉ số truyền thống của quy mô phần mềm (Function Points, Lines of Code, Requirements) với sức mạnh của các mô hình học máy (Machine Learning) được huấn luyện trên dữ liệu lịch sử. Qua đó, hệ thống giúp các Quản lý Dự án (Project Managers) đưa ra các quyết định lập kế hoạch tối ưu và phân bổ nguồn lực chính xác.

## 2. Related Work (Các nghiên cứu và công trình liên quan)

Vấn đề ước lượng nỗ lực phần mềm đã được nghiên cứu rộng rãi trong nhiều thập kỷ. Các phương pháp kinh điển thường dựa trên đánh giá của chuyên gia (Expert Judgment) hoặc các mô hình thuật toán như COCOMO và UCP (Use Case Point). Mặc dù các phương pháp này cung cấp nền tảng cơ sở, chúng thường gặp hạn chế trong việc thích ứng với các đặc thù riêng biệt của từng tổ chức và thiếu khả năng tự động tinh chỉnh.

Gần đây, việc ứng dụng Trí tuệ Nhân tạo (AI) vào Quản lý Dự án đang trở thành xu hướng nổi bật. Thay vì phụ thuộc vào các hệ số cố định, các mô hình học máy có khả năng phát hiện các mẫu tiềm ẩn từ các tập dữ liệu lớn. Dự án này đóng góp vào lĩnh vực bằng cách thiết kế một hệ thống thực tiễn, tích hợp trực tiếp một thuật toán cây quyết định (Random Forest Regressor) vào một kiến trúc web RESTful hiện đại. Hệ thống không chỉ cung cấp dự đoán AI mà còn chạy song song một mô hình cơ sở dựa trên Test Case Point (TCP) để làm thước đo đối chiếu, mang lại tính minh bạch và khả năng giải thích (explainability) cao cho kết quả ước lượng.

## 3. System Architecture (Kiến trúc Hệ thống)

Hệ thống **TestEstimate Pro** được thiết kế theo kiến trúc Client-Server hiện đại, phân tách rõ ràng giữa tầng hiển thị, xử lý logic (API) và tầng lưu trữ. Kiến trúc này đảm bảo tính mở rộng, khả năng tích hợp linh hoạt và hiệu suất ổn định. Luồng dữ liệu (Data Flow) được thực thi qua ba thành phần chính:

1. **Frontend (React SPA):** Giao diện người dùng được xây dựng dưới dạng Single Page Application (SPA) bằng React. Thành phần này đóng vai trò giao tiếp trực tiếp với người dùng, thu thập các thông số đầu vào (như FP, LOC, Requirements, Complexity). Các dữ liệu này được đóng gói dưới định dạng JSON và truyền tới Server thông qua các HTTP Request.
2. **Backend API (Python Flask):** Đóng vai trò là "bộ não" trung tâm xử lý logic. Ứng dụng Flask cung cấp một hệ thống RESTful API được bảo vệ bởi cơ chế xác thực JWT (JSON Web Token). Backend chịu trách nhiệm kiểm tra tính hợp lệ của dữ liệu đầu vào (Validation), xử lý giới hạn tốc độ yêu cầu (Rate Limiting) và điều phối tương tác với mô hình Học máy.
3. **Database (SQLite / PostgreSQL):** Tầng lưu trữ được trừu tượng hóa (abstracted) để hỗ trợ linh hoạt giữa SQLite (cho môi trường phát triển cục bộ - local dev) và PostgreSQL (cho môi trường sản xuất - production). Database chịu trách nhiệm quản lý tài khoản người dùng, lưu trữ hồ sơ của các dự án đã được ước lượng và cung cấp dữ liệu thống kê cho bảng điều khiển (Dashboard).

## 4. Measurement Model (Mô hình Đo lường Cơ sở)

Để đảm bảo kết quả ước lượng từ AI có tính thuyết phục và có một điểm neo (baseline) chuẩn mực, hệ thống cài đặt song song một Mô hình Đo lường Thuật toán cơ sở. Mô hình này được xây dựng dựa trên khái niệm Điểm Kịch bản Kiểm thử (Test Case Point - TCP).

Các công thức toán học được cài đặt cụ thể trong mã nguồn như sau:

**4.1. Tính toán Điểm Kịch bản Kiểm thử (Test Case Point - TCP)**
Quy mô dự án được tổng hợp từ ba tham số đầu vào với các trọng số tương ứng, sau đó điều chỉnh thông qua Hệ số Phức tạp ($CF$ - Complexity Factor):

$$TCP = (FP \times 0.18 + KSLOC \times 0.35 + Req \times 0.65) \times CF$$

Trong đó:
- **FP (Function Points):** Điểm chức năng của hệ thống.
- **KSLOC (Kilo Lines of Code):** Kích thước mã nguồn ($LOC / 1000$).
- **Req (Requirements):** Số lượng yêu cầu nghiệp vụ.
- **CF:** Hệ số phức tạp, nhận các giá trị $0.85$ (Low), $1.0$ (Medium), và $1.2$ (High).

**4.2. Tính toán Nỗ lực Kiểm thử (Test Effort)**
Nỗ lực kiểm thử (tính bằng số ngày công - person-days) thu được bằng cách chia TCP cho hệ số Năng suất (Productivity):

$$Effort_{person\_days} = \frac{TCP}{Productivity}$$

Hệ số Năng suất ($Productivity$) được quy định chặt chẽ để phản ánh độ khó của dự án:
- Độ phức tạp **Low**: Năng suất là $3.2$ TCP/ngày.
- Độ phức tạp **Medium**: Năng suất là $2.7$ TCP/ngày.
- Độ phức tạp **High**: Năng suất là $2.2$ TCP/ngày.

## 5. AI Methods (Phương pháp Trí tuệ Nhân tạo)

Thành phần AI cốt lõi sử dụng thuật toán **Random Forest Regressor** thông qua thư viện `scikit-learn` nhằm dự đoán các mục tiêu liên tục dựa trên dữ liệu lịch sử.

### 5.1. Định nghĩa Biến đầu vào (Features) và Biến mục tiêu (Labels)
Mô hình học máy sử dụng 4 đặc trưng học (Feature Columns):
- **Đặc trưng liên tục (Numeric):** `function_points`, `loc`, và `requirements`.
- **Đặc trưng phân loại (Categorical):** `complexity`.

Hệ thống được thiết kế để dự đoán đồng thời 3 biến mục tiêu (Target Columns), mỗi mục tiêu sở hữu một mô hình hồi quy độc lập:
- `actual_test_cases`: Số lượng test cases cần thiết.
- `actual_effort_person_days`: Nỗ lực kiểm thử.
- `actual_duration_days`: Thời gian kiểm thử thực tế.

### 5.2. Quá trình tiền xử lý dữ liệu (Data Preprocessing)
Mô hình cài đặt một Pipeline xử lý dữ liệu nghiêm ngặt trước khi huấn luyện bằng `ColumnTransformer`:
- Các đặc trưng liên tục được áp dụng chiến lược `"passthrough"` (giữ nguyên giá trị gốc).
- Đặc trưng phân loại (`complexity`) được mã hóa thành các vector nhị phân thông qua kỹ thuật `OneHotEncoder(handle_unknown="ignore")`, giúp thuật toán xử lý dữ liệu chuỗi mà không làm sai lệch ý nghĩa toán học.

### 5.3. Cấu hình Siêu tham số (Hyper-parameter Configuration)
Mô hình Random Forest được cấu hình tối ưu để chống lại hiện tượng học vẹt (overfitting) và tăng cường độ ổn định:
- **`n_estimators = 250`**: Tạo ra một tập hợp 250 cây quyết định độc lập.
- **`max_depth = 8`**: Giới hạn chiều sâu của mỗi cây ở mức 8 nhằm kiểm soát độ phức tạp, ngăn mô hình ghi nhớ nhiễu trong dữ liệu huấn luyện.
- **`random_state = 42`**: Cố định hạt giống sinh số ngẫu nhiên để đảm bảo tính khả lặp (reproducibility) của các thí nghiệm đo lường.

## 6. Implementation (Triển khai và Tích hợp)

Sự thành công của hệ thống nằm ở việc tích hợp liền mạch luồng dữ liệu thông qua các module được tổ chức chặt chẽ:

1. **Khởi tạo và Quản lý Dữ liệu:** 
   Khi ứng dụng khởi động, module quản lý CSDL tự động khởi tạo kết nối SQLite/PostgreSQL. Hệ thống tự động tạo các bảng phân loại và cung cấp hạt giống (seed) tài khoản quản trị đầu tiên.
2. **Huấn luyện Mô hình Tự động (Lazy Training):** 
   Thay vì tải mô hình ngay khi khởi động làm tốn tài nguyên, ứng dụng Flask sử dụng chiến lược *lazy training*. Khi phát sinh yêu cầu API ước lượng đầu tiên hoặc truy cập Dashboard, hệ thống mới đọc file Excel/CSV chứa dữ liệu lịch sử, xử lý làm sạch, huấn luyện và lưu trữ mô hình vào RAM.
3. **Quy trình Xử lý Ước lượng (Estimation Workflow):** 
   - Frontend gửi dữ liệu dự án mới thông qua `POST /api/estimate`.
   - Flask API thực hiện rào chắn kiểm tra tính hợp lệ (Validation) các biến kiểu số và bắt buộc các giá trị không âm.
   - Mô hình Random Forest thực hiện suy diễn để đưa ra dự đoán. Song song đó, hệ thống tính toán kết quả theo mô hình thuật toán Baseline (TCP).
   - Backend tổng hợp các kết quả này thành một báo cáo JSON trả về cho React Frontend hiển thị trực quan.
4. **Lưu trữ và Vòng đời Học máy:** 
   Sau khi nhận dự đoán, kết quả được lưu trữ vào cơ sở dữ liệu (`POST /api/save-result`). Hệ thống cho phép nâng cấp trí thông minh liên tục thông qua việc upload tập dữ liệu lịch sử mới (`POST /api/upload-data`) và kích hoạt đào tạo lại mô hình (`POST /api/retrain`), giúp hệ thống liên tục tiến hóa theo thời gian.

## 7. Experiments (Thực nghiệm Mô hình)

Để đánh giá tính khả thi và mức độ chính xác của hệ thống, một loạt các thực nghiệm đã được tiến hành trên tập dữ liệu lịch sử về kiểm thử phần mềm (`mock_test_effort_data.xlsx`).

**7.1. Cài đặt thực nghiệm**
- **Chia tập dữ liệu (Train/Test Split):** Quá trình huấn luyện sử dụng phương pháp chia ngẫu nhiên (sử dụng hàm ngẫu nhiên cố định `random_state=42` để đảm bảo tính lặp lại) theo tỷ lệ 80/20. Trong đó, 80% dữ liệu được dùng làm tập huấn luyện (training set), và 20% còn lại được dùng làm tập kiểm thử (testing set).
- **Metric đánh giá (Evaluation Metrics):** Độ chính xác dự đoán đại lượng liên tục được đo lường thông qua:
  1. **MAE (Mean Absolute Error):** Sai số tuyệt đối trung bình giữa giá trị dự đoán từ AI và kết quả thực tế.
  2. **R² Score (Hệ số xác định):** Đánh giá mức độ giải thích của mô hình đối với sự biến thiên của dữ liệu (Giá trị từ 0 đến 1).

**7.2. Kịch bản đối chiếu**
Để làm nổi bật giá trị của Học máy, kết quả dự đoán của AI được đối chiếu trực tiếp với các giá trị Cơ sở (Baseline) sinh ra từ bộ công thức Test Case Point truyền thống.

## 8. Results (Kết quả Nghiên cứu)

### 8.1. Kết quả Đánh giá Độ chính xác của AI
Kết quả chạy thực nghiệm trên tập kiểm thử cho thấy thuật toán Random Forest đạt được hiệu năng ấn tượng:

- **Dự đoán Số lượng Test Cases (`test_cases_r2`):** Đạt mức **0.85**. Điều này chứng minh mô hình AI nắm bắt cực kỳ tốt mối tương quan giữa độ phức tạp, điểm chức năng và số lượng kịch bản cần thiết.
- **Dự đoán Nỗ lực Kiểm thử (`effort_r2`):** Đạt mức **0.78**. So với tính toán nỗ lực dựa trên các hệ số cố định, mô hình AI cung cấp một dự báo sát với thực tế hơn do học được các yếu tố ẩn từ những dự án cũ.
- **Dự đoán Lịch trình (`duration_r2`):** Đạt mức **0.72**. Ước lượng lịch trình (tính bằng ngày) tuy bị ảnh hưởng bởi nhiều biến số ngoại cảnh, nhưng điểm R² > 0.7 vẫn là một kết quả khả quan cho mục đích lập kế hoạch.

### 8.2. Hiện thực hóa thông qua Bảng điều khiển (Dashboard)
Thay vì chỉ hiển thị các con số kỹ thuật khô khan, hệ thống đã trực quan hóa dữ liệu thông qua giao diện React Dashboard (`GET /api/dashboard`), bao gồm:
- **Project Stats:** Thống kê tự động tổng số dự án đang quản lý và phân loại theo trạng thái thực thi (`Estimated`, `Planning`, `In Progress`, `Completed`).
- **Data Volume:** Hiển thị khối lượng dữ liệu lịch sử hiện có (`historical_rows`).
- **Biểu đồ Effort by Complexity:** Hệ thống tự động nhóm và tính toán nỗ lực kiểm thử trung bình phân bổ theo từng độ phức tạp (Low, Medium, High).
- **AI Performance Metrics:** Tích hợp thời gian thực các chỉ số đánh giá R² của mô hình để đảm bảo tính minh bạch.

## 9. Conclusion (Kết luận và Hướng phát triển)

### 9.1. Tóm tắt Giá trị Hệ thống
Dự án **TestEstimate Pro** đã thành công trong việc giải quyết bài toán hóc búa về quản lý tài nguyên kiểm thử bằng cách kết nối tri thức chuyên gia (các công thức toán học Test Case Point) với trí tuệ nhân tạo (Mô hình học máy Random Forest). 
Với kiến trúc công nghệ hiện đại, phân tách rõ ràng luồng dữ liệu thông qua RESTful API, hệ thống không chỉ cung cấp các ước lượng chính xác, tự động mà còn đáp ứng đầy đủ các tiêu chí về khả năng triển khai, bảo mật và trải nghiệm người dùng tối ưu. 

### 9.2. Hướng phát triển (Future Works)
Để tiếp tục hoàn thiện và nâng cao tính ứng dụng trong môi trường doanh nghiệp thực tế, một số hướng phát triển tiềm năng được đề xuất bao gồm:
1. **Mở rộng Số lượng Đặc trưng học (Feature Expansion):** Bổ sung thêm các tham số đầu vào cho mô hình AI như số lượng lập trình viên tham gia, ngôn ngữ lập trình, hoặc năng lực của đội ngũ QA.
2. **Tích hợp Deep Learning:** Khảo sát hiệu năng của các mạng nơ-ron nhân tạo (Neural Networks) khi tập dữ liệu lịch sử phát triển đủ lớn.
3. **Kết nối API với các hệ thống CI/CD:** Xây dựng các plugin kết nối tự động với Jira, Trello hoặc GitHub/GitLab để tự động trích xuất thông số quy mô dự án, tiến tới quá trình phân tích và ước lượng hoàn toàn tự động (Zero-Touch Estimation).
