# AI Company 3D — Văn phòng Công ty AI Trực quan 3D

Mô phỏng trực quan hóa 3D một **công ty AI một người** vận hành theo luồng sự kiện có kiểu dữ liệu chặt chẽ (`MockSimulator` + bảng điều khiển tương tác trực tiếp, không gọi LLM hay API ngoài).

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?logo=vercel&logoColor=white)](https://ai-company-3d-blond.vercel.app/)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.186-000000?logo=threedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.1-646CFF?logo=vite&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-5.0-443E38)

> 🌐 **Live Demo trên Vercel:** https://ai-company-3d-blond.vercel.app/

---

## Video Demo

![Demo vận hành AI Company 3D](./docs/media/demo.gif)

> 🎬 **[Tải / xem video demo MP4 độ phân giải cao (1440×900)](./docs/media/demo.mp4)**

---

## Ảnh chụp màn hình

### 1. Toàn cảnh văn phòng 3D & 2 bảng điều khiển (Desktop 1440×900)
7 phòng ban vách kính bao quanh bàn điều hành CEO trung tâm, kết hợp bảng **Quản lý nhân sự** bên trái và **Nhật ký điều phối** bên phải.

![Toàn cảnh văn phòng AI Company 3D](./docs/media/overview.png)

### 2. Focus phòng ban, giao việc & bàn giao 3D thời gian thực
Lọc theo phòng ban hoặc click trực tiếp vào bảng tên phòng/nhân viên trong không gian 3D để camera tự động focus; thẻ nhiệm vụ bay theo đường cong Bézier (`QuadraticBezierCurve3`) giữa các phòng ban.

![Focus phòng ban và bàn giao nhiệm vụ 3D](./docs/media/room-focus.png)

### 3. Giao diện responsive trên Mobile (390×844)
Hỗ trợ bố cục co giãn gọn gàng trên màn hình điện thoại.

<img src="./docs/media/mobile-view.png" alt="Giao diện Mobile AI Company 3D" width="360" />

---

## Tính năng chính

- **22 nhân sự trong không gian 3D:**
  - **1 Điều phối (CEO)** ở trung tâm với bàn làm việc đôi, vòng sáng phát quang và vương miện trạng thái.
  - **21 nhân viên** ngồi tại bàn làm việc có màn hình đổi màu theo trạng thái, đặt trong **7 phòng ban vách kính riêng biệt**:
    - **A. Nghiên cứu & Chiến lược** (Nghiên cứu thị trường, Phân tích đối thủ, Chiến lược gia)
    - **B. Nội dung** (Viết nội dung, Thiết kế, Chuyên gia SEO, Biên tập viên)
    - **C. Kiểm duyệt & Phản biện** (Kiểm chứng sự thật, Bảo vệ thương hiệu, Kiểm tra tuân thủ, Phản biện)
    - **D. Video** (Biên kịch, Bảng phân cảnh, Sản xuất video)
    - **E. Xuất bản & Quảng cáo** (Lên lịch, Xuất bản, Quản lý quảng cáo)
    - **F. Khách hàng & CSKH** (Sàng lọc khách hàng, Chăm sóc khách hàng)
    - **G. Phân tích & Học hỏi** (Phân tích dữ liệu, Học hỏi & Tối ưu)
- **Bảng Quản lý nhân sự (`EmployeeDashboard`):**
  - Lọc nhân viên theo từng phòng ban, theo dõi tiến độ & nhiệm vụ hiện tại.
  - Chuyển nhanh trạng thái (`Đang làm`, `Suy nghĩ`, `Bị chặn`, `Hoàn tất`, `Rảnh`).
  - Giao việc mới thủ công cho bất kỳ nhân sự nào hoặc bàn giao chéo sang phòng ban khác kèm hiệu ứng thẻ bay 3D.
  - Click vào phòng hoặc nhân viên trong 3D để camera mượt mà di chuyển tới vị trí đó; bấm **Toàn cảnh** để quay lại góc nhìn tổng thể.
- **Nhật ký điều phối (`EventLogPanel`):**
  - Hiển thị mục tiêu chiến dịch, luồng sự kiện tiếng Việt theo thời gian thực (`Tạo việc`, `Giao việc`, `Bàn giao`, `Duyệt bài`, `Phản hồi`, `Kiểm thử`, `Ngân sách`, `Hoàn tất`).
  - Điều khiển **Tạm dừng / Tiếp tục / Chạy lại**, **Đặt lại**, và chọn tốc độ **0.5x / 1x / 2x**.
- **Tối ưu hiệu năng WebGL (`WebGLRenderer`):**
  - Dùng chung `BufferGeometry` & `Material` theo vai trò (`sharedAssets.ts`) kèm ref-counted disposal.
  - Cố định ma trận cho sàn và tường kính tĩnh (`matrixAutoUpdate = false`), giới hạn `dpr={[1, 2]}`, và không cấp phát object mới trong `useFrame`.

---

## Hướng dẫn chạy dự án

Yêu cầu: **Node.js >= 18** và **npm**.

```bash
cd ai-company-3d
npm install
npm run dev
```

Mở trình duyệt tại địa chỉ Vite in ra (mặc định `http://localhost:5173/`).

Kiểm tra type-check và build bản production:

```bash
cd ai-company-3d
npm run build
```

### Deploy lên Vercel

- **Root Directory:** `ai-company-3d`
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Production URL:** https://ai-company-3d-blond.vercel.app/

---

## Cấu trúc thư mục

```text
/
├── README.md                          # README chính của repository
├── docs/
│   └── media/                         # Ảnh chụp & video demo cho README
│       ├── demo.gif
│       ├── demo.mp4
│       ├── overview.png
│       ├── room-focus.png
│       └── mobile-view.png
└── ai-company-3d/                     # Mã nguồn ứng dụng Vite + React + Three.js
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    └── src/
        ├── main.tsx                   # Entry point React
        ├── App.tsx                    # Kết nối MockSimulator -> Zustand -> Scene & UI
        ├── index.css                  # Layout gốc & portal HTML
        ├── store/
        │   ├── types.ts               # Định nghĩa CompanyEvent, AgentStatus, TaskStatus, DepartmentId
        │   ├── roster.ts              # Tọa độ 7 phòng riêng & 22 nhân sự
        │   └── useCompanyStore.ts     # Zustand store xử lý toàn bộ event stream
        ├── scene/
        │   ├── sharedAssets.ts        # Geometry & Material dùng chung + ref-counted disposal
        │   ├── OfficeScene.tsx        # Canvas WebGL, ánh sáng, sàn văn phòng & CameraController
        │   ├── DepartmentZones.tsx    # 7 phòng vách kính & bảng tên có thể click
        │   ├── OrchestratorHub.tsx    # Bàn điều hành CEO trung tâm
        │   ├── AgentFigure.tsx        # Nhân sự ngồi làm việc, animation gõ phím & trạng thái
        │   └── TaskFlows.tsx          # Đường cong QuadraticBezierCurve3 & thẻ nhiệm vụ bay
        ├── ui/
        │   ├── EmployeeDashboard.tsx  # Quản lý nhân sự, lọc phòng, giao việc & bàn giao
        │   ├── EventLogPanel.tsx      # Nhật ký sự kiện & điều khiển mô phỏng
        │   └── ui.css                 # Giao diện Glassmorphism responsive
        ├── mock/
        │   ├── EventSource.ts         # Interface chung (MockSimulator hiện tại, LiveAdapter về sau)
        │   ├── scenario.ts            # Kịch bản mẫu "Quảng bá sản phẩm A"
        │   └── MockSimulator.ts       # Bộ phát sự kiện theo timer
        └── adapters/                  # Thư mục dự phòng cho LiveAdapter
```

---

## Kiến trúc luồng sự kiện

Mọi thay đổi trạng thái (từ `MockSimulator` tự động lẫn thao tác thủ công trên `EmployeeDashboard`) đều đi qua cùng một kiểu sự kiện `CompanyEvent` trong `src/store/types.ts`:

```ts
export interface CompanyEvent {
  id: string;
  ts: number;
  type: EventType;
  from: string;
  to: string | null;
  taskId: string | null;
  department: DepartmentId;
  cost: number;
  riskLevel: "low" | "medium" | "high";
  requiresHuman: boolean;
  payload: Record<string, unknown>;
}
```

- **Luồng dữ liệu một chiều:** `EventSource` (`MockSimulator`) → `useCompanyStore.dispatchEvent()` → cảnh 3D (`/src/scene`, chỉ đọc) & UI overlay (`/src/ui`).
- Dễ dàng thay thế `MockSimulator` bằng `LiveAdapter` trong `src/adapters/` thông qua interface `EventSource` ở `src/mock/EventSource.ts`.
