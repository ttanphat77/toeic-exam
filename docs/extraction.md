# Quy tắc trích xuất đề và kiến trúc JSON output

Tài liệu này mô tả cách trích xuất đề TOEIC từ file PDF scan thành dữ liệu cho web. Tài liệu cũng mô tả cấu trúc JSON mà web sử dụng.

## 1. Đặc điểm của hai file mẫu

File RC mẫu là `YBM 2025 RC TEST05.pdf`. File này có các đặc điểm sau:
- Mỗi trang là một ảnh scan khổ A4 ở 300 DPI. File không có lớp chữ.
- Một nửa số ảnh scan bị lộn ngược. PDF sửa lỗi này bằng cờ xoay 180 độ trên các trang đó.
- Ảnh scan lớn hơn trang sách, nên có một dải đen của máy scan. PDF giấu dải này bằng khung cắt (crop box) của trang.
- Mọi văn bản Part 6 và Part 7 đều có khung viền. Khung hướng dẫn của Part 5 và Part 7 cũng có khung viền.

File LC mẫu là `LISTENING-1.pdf`. File này có các đặc điểm sau:
- Mỗi trang được cắt thành ba dải ảnh xếp chồng lên nhau.
- File có sẵn lớp chữ OCR, nhưng chất lượng kém. Thứ tự dòng bị đảo giữa hai cột. Có chữ bị mất, và có lẫn ký tự Kirin.

File LC là Test 3, còn file RC là Test 5. Vì vậy hai file không ghép thành một đề đầy đủ được.

## 2. Quy tắc trích xuất

### 2.1. Đầu vào

Mỗi lần chạy, script xử lý một file PDF. Người dùng khai báo các thông tin sau trong file `config.json`:
- `testId` là mã đề, ví dụ `ybm-rc1000-t05`.
- `section` là `reading` hoặc `listening`.
- Đường dẫn file PDF và dãy trang cần xử lý.

Các dữ liệu sau không có trong PDF, nên người dùng phải cung cấp riêng:
- Đáp án, ghi trong file `answers.json`.
- Một file audio chung cho cả phần Listening, giống file audio đi kèm sách. Người dùng khai báo tên file này trong `config.json`.
- Mốc thời gian của từng nhóm câu trong file audio, ghi trong file `clips.json`. Mốc này không bắt buộc.
- Transcript và lời giải thích. Hai thứ này không bắt buộc.

Máy cần cài Python 3, PyMuPDF, numpy và Tesseract 5.

### 2.2. Bước 1: Chuẩn hóa trang

1. Script vẽ mỗi trang thành ảnh xám 300 DPI. Khi vẽ, script phải tôn trọng cờ xoay và khung cắt của trang.
2. Script không lấy trực tiếp ảnh nhúng trong PDF. Lý do là ảnh nhúng của file RC có thể bị lộn ngược và còn dải đen. Còn ảnh nhúng của file LC thì bị cắt thành ba dải.
3. Script kiểm tra lại hướng trang bằng chức năng nhận diện hướng của Tesseract. Nếu trang vẫn bị ngược, script xoay thêm 180 độ. Bước này đề phòng các file khác có cờ xoay sai.
4. Script đo độ nghiêng của trang. Nếu trang nghiêng quá 0,5 độ, script xoay cho thẳng.
5. Script làm trắng nền giấy. Điểm ảnh sáng hơn mức 235 được đổi thành trắng hẳn.

### 2.3. Bước 2: OCR

1. Script bỏ qua lớp chữ có sẵn trong PDF. Mọi trang đều được OCR lại bằng Tesseract với ngôn ngữ tiếng Anh.
2. Script OCR từng cột riêng. Hai cột được tách nhau bằng khe trắng dọc ở giữa trang.
3. Script lưu lại vị trí và độ tin cậy của từng từ. Các bước sau cần hai thông tin này.

### 2.4. Bước 3: Nhận diện các khối trên trang

| Khối | Cách nhận diện | Xử lý |
|---|---|---|
| Khung hướng dẫn | Khung viền chứa chữ "Directions" hoặc "READING TEST" | Bỏ qua |
| Dòng tiêu đề nhóm | Dòng khớp mẫu `Questions 147-148 refer to the following ...` | Lấy dãy số câu và loại văn bản |
| Văn bản Part 6, 7 | Khung viền ngoài cùng, rộng ít nhất 30% trang | Cắt thành ảnh |
| Ảnh Part 1 | Khối mực bên phải số câu 1 đến 6 | Cắt thành ảnh |
| Hình vẽ Part 3, 4 | Khối mực ngay trên câu đầu của nhóm có chữ "graphic", trong cùng một cột | Cắt thành ảnh |
| Câu hỏi | Dòng bắt đầu bằng số câu, ví dụ `147.` | Đọc thành chữ |
| Lựa chọn | Dòng bắt đầu bằng `(A)` đến `(D)` | Đọc thành chữ |
| Phần thừa | Số trang, tab "TEST" và dòng "GO ON TO THE NEXT PAGE" | Bỏ qua |

Khung viền có thêm hai quy tắc:
- Một khung nằm trong khung khác thì không tính là văn bản riêng. Ví dụ, phần đầu email nằm trong khung cửa sổ email.
- Số khung trong một nhóm phải bằng số loại văn bản trong dòng tiêu đề. Nếu hai số này không khớp, script ghi lỗi vào báo cáo.

### 2.5. Bước 4: Xác định part và nhóm câu

Script suy ra part từ số câu. Nhờ vậy script không cần đọc được chữ "PART".

| Part | Số câu | Cách chia nhóm | Số câu mỗi nhóm |
|---|---|---|---|
| 1 | 1-6 | Mỗi câu một nhóm | 1 |
| 2 | 7-31 | Mỗi câu một nhóm | 1 |
| 3 | 32-70 | Chia đều từ câu 32 | 3 |
| 4 | 71-100 | Chia đều từ câu 71 | 3 |
| 5 | 101-130 | Mỗi câu một nhóm | 1 |
| 6 | 131-146 | Theo dòng tiêu đề | 4 |
| 7 | 147-200 | Theo dòng tiêu đề | 2 đến 5 |

Văn bản được gán vào nhóm theo các quy tắc sau:
- Mỗi văn bản thuộc về dòng tiêu đề gần nhất phía trên nó. Thứ tự đọc là từ trên xuống dưới, cột trái trước rồi đến cột phải.
- Một nhóm có thể kéo sang trang sau. Vì vậy dòng tiêu đề gần nhất có thể nằm ở trang trước.
- Nếu không đọc được dòng tiêu đề, script dùng cách dự phòng. Part 6 luôn có 4 nhóm, mỗi nhóm 4 câu. Câu 176 đến 185 luôn gồm 2 nhóm, mỗi nhóm 2 văn bản. Câu 186 đến 200 luôn gồm 3 nhóm, mỗi nhóm 3 văn bản.
- Câu 147 đến 175 không có cách dự phòng. Nếu không đọc được tiêu đề, script ghi lỗi để người dùng tự sửa.

### 2.6. Bước 5: Đọc câu hỏi và lựa chọn

1. Một câu hỏi bắt đầu từ dòng có số câu. Câu hỏi kết thúc ngay trước dòng `(A)` đầu tiên.
2. Mỗi lựa chọn bắt đầu từ dòng `(A)`, `(B)`, `(C)` hoặc `(D)`. Lựa chọn kết thúc ngay trước lựa chọn tiếp theo hoặc câu tiếp theo.
3. Các dòng nối tiếp được ghép vào phần tử đứng trước bằng một dấu cách.
4. Câu Part 6 không có nội dung câu hỏi. Script chỉ đọc 4 lựa chọn.
5. Part 1 và Part 2 không in lựa chọn trên đề. Script chỉ ghi nhận số câu.

Sau khi OCR, script chuẩn hóa chữ như sau:
- Trong câu Part 5, chuỗi từ ba dấu gạch trở lên được đổi thành `{{blank}}`.
- Nếu một dòng kết thúc bằng dấu gạch nối và dòng sau bắt đầu bằng chữ thường, hai phần được nối thành một từ.
- Dấu nháy cong được đổi thành dấu nháy thẳng.
- Giờ đứng sau một con số được viết thống nhất. Ví dụ các dạng "a.m.", "AM." hay "A.M" đều thành "A.M.".
- Nhiều dấu cách liền nhau được gộp thành một.

### 2.7. Bước 6: Cắt ảnh

- Văn bản Part 6, 7 được cắt theo khung viền ngoài cùng. Script chừa thêm lề 2 mm quanh khung.
- Ảnh Part 1 được cắt trong vùng từ số câu đến số câu tiếp theo. Vùng cắt lấy từ dòng có mực đầu tiên đến dòng có mực cuối cùng. Cách này tránh cắt mất những phần ảnh rất sáng, ví dụ bầu trời.
- Hình vẽ Part 3, 4 là khối mực gần nhất phía trên câu đầu tiên của nhóm, trong cùng một cột.
- Mọi ảnh được xuất ở 200 DPI, dạng JPEG xám, chất lượng 85.
- Tên ảnh ghi part và số câu. Ví dụ `p1-001.jpg` là ảnh câu 1. `p3-062-064.jpg` là hình vẽ của nhóm câu 62 đến 64. `p7-176-180-2.jpg` là văn bản thứ hai của nhóm câu 176 đến 180.

### 2.8. Bước 7: Ghép dữ liệu ngoài và kiểm tra

1. Script ghép đáp án từ `answers.json` theo số câu. Transcript, lời giải thích và mốc thời gian trong `clips.json` được ghép theo cách tương tự. Tên file audio chung được ghi vào phần Listening.
2. Script kiểm tra JSON bằng zod theo các quy tắc ở mục 3.4.
3. Script ghi mọi vấn đề vào file báo cáo `report.json`.

Báo cáo ghi lại các vấn đề sau:
- Từ có độ tin cậy OCR dưới 70%.
- Chữ có ký tự không thuộc bảng chữ Latin.
- Câu thiếu lựa chọn hoặc có hơn 4 lựa chọn.
- Dãy số câu trong dòng tiêu đề không khớp với các câu đọc được.
- Số khung không khớp với số loại văn bản.
- Câu chưa có đáp án.

Mỗi vấn đề kèm một ảnh cắt từ vùng gốc. Nhờ vậy người dùng so được chữ OCR với bản scan.

### 2.9. Sửa tay

Người dùng không sửa trực tiếp vào JSON output. Mọi chỉnh sửa được ghi vào file `overrides.json`. Script áp dụng file này ở cuối mỗi lần chạy. Vì vậy khi chạy lại script, các chỉnh sửa tay không bị mất.

File `overrides.json` sửa được ba loại thông tin:
- Nội dung chữ của câu hỏi hoặc lựa chọn.
- Dãy số câu của một nhóm.
- Vùng cắt của một ảnh.

## 3. Kiến trúc JSON output

### 3.1. Cấu trúc thư mục

```
scripts/extract/                 công cụ trích xuất (Python)
sources/<testId>/                đầu vào do người dùng cung cấp
  config.json                    file PDF, section, dãy trang
  answers.json                   đáp án nhập tay
  clips.json                     mốc thời gian của từng nhóm câu trong audio, nhập tay
  overrides.json                 các chỉnh sửa tay
work/<testId>/                   kết quả trung gian, tạo lại được
  pages/                         ảnh trang đã chuẩn hóa
  ocr/                           kết quả OCR thô của từng trang
  layout.json                    các khối nhận diện được
  report.json                    các vấn đề cần soát
src/data/tests/<testId>.json     JSON cuối cùng cho web
public/tests/<testId>/           ảnh và file audio chung của đề
```

### 3.2. JSON cuối cùng cho web

```ts
type Test = {
  schemaVersion: 1;
  id: string;
  title: string;
  status: "draft" | "ready";
  sections: Section[];
};

type Section = {
  kind: "listening" | "reading";
  timeLimitMinutes: number;
  source?: { book: string; test: number };
  audio?: string;
  parts: Part[];
};

type Part = {
  part: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  groups: QuestionGroup[];
};

type QuestionGroup = {
  image?: ImageRef;
  documents?: Doc[];
  clip?: Clip;
  transcript?: string;
  questions: Question[];
};

type Clip = { start: number; end: number };

type ImageRef = { src: string; width: number; height: number };

type Doc = ImageRef & { label?: string };

type Question = {
  number: number;
  prompt?: string;
  options?: string[];
  answer?: "A" | "B" | "C" | "D";
  explanation?: string;
};
```

Các trường có ý nghĩa như sau:
- `schemaVersion` là phiên bản của cấu trúc dữ liệu. Phiên bản hiện tại là 1.
- `id` là mã của đề. Web dùng mã này trong đường dẫn trang và trong tên thư mục chứa ảnh, audio của đề.
- `status` cho biết đề đã dùng được chưa. Đề `draft` được phép thiếu đáp án, nhưng web sẽ không chấm điểm đề này.
- `sections` chứa phần Listening, phần Reading, hoặc cả hai. Một đề có thể chỉ có một phần, vì nhiều sách tách LC và RC riêng.
- `timeLimitMinutes` là thời gian làm bài của phần đó. Listening là 45 phút, còn Reading là 75 phút.
- `source` lưu tên sách và số đề.
- `audio` là tên file audio chung của phần Listening. Cả phần Listening chỉ có một file audio, giống audio thật của đề. Phần Reading không có trường này.
- `image` dùng cho ảnh Part 1 và hình vẽ Part 3, 4.
- `documents` là danh sách văn bản dạng ảnh của Part 6 và Part 7.
- `label` là loại văn bản, ví dụ "e-mail" hay "Web page". Web ghép các nhãn này thành dòng hướng dẫn, ví dụ "Questions 147-148 refer to the following e-mail.".
- `width` và `height` là kích thước ảnh tính bằng pixel. Component `Image` của Next.js cần hai giá trị này để giữ chỗ trước khi ảnh tải xong.
- `clip` là đoạn audio của nhóm câu trong file audio chung. `start` và `end` là thời điểm bắt đầu và kết thúc của đoạn, tính bằng giây. Phòng thi phát cả file audio, nên phòng thi không cần `clip`. Trang luyện và trang xem lại bài dùng `clip` để chỉ phát đoạn của một nhóm. Nếu nhóm không có `clip`, hai trang này mở cả file audio.
- `transcript` là lời thoại của nhóm câu, viết bằng Markdown.
- `number` là số câu như trên đề, từ 1 đến 200.
- `prompt` là nội dung câu hỏi. Câu Part 5 dùng `{{blank}}` để đánh dấu chỗ trống.
- `options` là danh sách lựa chọn theo thứ tự A, B, C, D. Web tính chữ cái từ vị trí, nên dữ liệu không lưu chữ cái.
- `answer` là đáp án đúng.
- `explanation` là lời giải thích, viết bằng Markdown.
- Đường dẫn trong `src` và `audio` tính từ thư mục `public/tests/<testId>/`.

### 3.3. Ví dụ

Ví dụ đã được rút gọn. Nội dung câu hỏi là nội dung tự viết, không lấy từ sách.

```json
{
  "schemaVersion": 1,
  "id": "ybm-rc1000-t05",
  "title": "YBM RC1000 Test 5",
  "status": "draft",
  "sections": [
    {
      "kind": "reading",
      "timeLimitMinutes": 75,
      "source": { "book": "YBM 실전토익 RC1000", "test": 5 },
      "parts": [
        {
          "part": 5,
          "groups": [
            {
              "questions": [
                {
                  "number": 101,
                  "prompt": "All staff must submit their timesheets {{blank}} Friday at noon.",
                  "options": ["by", "until", "among", "since"],
                  "answer": "A"
                }
              ]
            }
          ]
        },
        {
          "part": 7,
          "groups": [
            {
              "documents": [
                { "src": "p7-176-180-1.jpg", "label": "e-mail", "width": 1290, "height": 760 },
                { "src": "p7-176-180-2.jpg", "label": "invoice", "width": 1290, "height": 540 }
              ],
              "questions": [
                {
                  "number": 176,
                  "prompt": "Why did Mr. Kim write the e-mail?",
                  "options": ["...", "...", "...", "..."]
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

Phần Listening có dạng như sau. Ví dụ này cũng đã được rút gọn và dùng nội dung tự viết.

```json
{
  "kind": "listening",
  "timeLimitMinutes": 45,
  "audio": "listening.mp3",
  "parts": [
    {
      "part": 3,
      "groups": [
        {
          "clip": { "start": 754.2, "end": 812.9 },
          "transcript": "M: Hi, I'm calling about the apartment...\nW: Yes, it's still available.",
          "questions": [
            { "number": 32, "prompt": "What is the woman calling about?", "options": ["...", "...", "...", "..."] },
            { "number": 33, "prompt": "...", "options": ["...", "...", "...", "..."] },
            { "number": 34, "prompt": "...", "options": ["...", "...", "...", "..."] }
          ]
        }
      ]
    }
  ]
}
```

### 3.4. Quy tắc kiểm tra JSON cuối cùng

- Số câu không được trùng nhau. Câu Listening chạy liền từ 1 đến 100. Câu Reading chạy liền từ 101 đến 200.
- Mỗi câu phải nằm đúng part theo bảng ở mục 2.5.
- Số câu của Part 1 đến Part 7 lần lượt là 6, 25, 39, 30, 30, 16 và 54.
- Số câu mỗi nhóm phải đúng như bảng ở mục 2.5.
- Nhóm Part 6 có đúng 1 văn bản. Nhóm Part 7 có từ 1 đến 3 văn bản. Nhóm trong câu 176 đến 185 có 2 văn bản. Nhóm trong câu 186 đến 200 có 3 văn bản.
- Câu Part 1 và Part 2 không có `prompt` và `options`. Câu Part 6 có 4 `options` nhưng không có `prompt`. Câu Part 3, 4, 5 và 7 phải có `prompt` và 4 `options`.
- Câu Part 5 có đúng một `{{blank}}`.
- Đáp án Part 2 chỉ được là A, B hoặc C. Đáp án các part khác là A, B, C hoặc D.
- Nhóm Part 1 phải có `image`. Nhóm Part 3, 4 có `image` khi và chỉ khi nhóm có câu chứa chữ "graphic".
- Chỉ phần Listening mới có `audio`. Chỉ nhóm Listening mới có `clip`.
- Nếu một nhóm có `clip`, phần Listening phải có `audio`.
- Trong mỗi `clip`, `start` phải nhỏ hơn `end`. Các `clip` phải theo thứ tự số câu và không được chồng lên nhau.
- Mọi file ảnh và audio được nhắc đến phải có thật trong thư mục của đề.
- Đề `ready` phải có đáp án cho mọi câu. Phần Listening của đề `ready` phải có `audio`. Đề `ready` không bắt buộc có `clip`.

### 3.5. File báo cáo `report.json`

```ts
type Report = {
  testId: string;
  sourceFile: string;
  generatedAt: string;
  pages: { page: number; rotation: 0 | 180; skewDeg: number }[];
  issues: Issue[];
};

type Issue = {
  severity: "error" | "warning";
  code:
    | "LOW_CONFIDENCE"
    | "NON_LATIN"
    | "OPTION_COUNT"
    | "RANGE_MISMATCH"
    | "DOC_COUNT_MISMATCH"
    | "MISSING_ANSWER";
  page: number;
  question?: number;
  bbox?: [number, number, number, number];
  text?: string;
  crop?: string;
};
```

Hai mã `LOW_CONFIDENCE` và `NON_LATIN` là `warning`. Chúng chỉ nhắc người dùng soát lại. Các mã còn lại là `error`. Nếu còn lỗi `error`, đề không được chuyển sang `ready`.

## 4. Về bản quyền

Các thư mục `sources/`, `work/` và các file đề sinh ra từ sách đều chứa nội dung có bản quyền. Nếu đẩy dự án lên một repo công khai, cần đưa các file này vào `.gitignore`.
