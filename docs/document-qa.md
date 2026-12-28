# Hỏi đáp trên nội dung tài liệu

Người dùng đặt câu hỏi, hệ thống đọc file họ đã lưu ở trang Tài liệu, tìm các đoạn liên quan và để AI trả lời kèm nguồn. Chức năng nằm trong controller riêng `p_documentqa`; `p_llmserverController` không thay đổi.

Hiện chức năng mới có API, chưa gắn vào giao diện. Trang Trợ lý AI vẫn chỉ biết tên, loại, trạng thái và ngày của tài liệu.

## Luồng xử lý

| Bước | Việc làm | Code |
| --- | --- | --- |
| 1 | Kiểm tra đăng nhập, quyền `ai.use`, giới hạn 15 lần mỗi phút | [p_documentqaController.cs:15-19](../authen.procedure.web/Controller/p_documentqaController.cs#L15-L19) |
| 2 | Kiểm tra câu hỏi (tối đa 1000 ký tự) và mã tài liệu | [p_documentqaController.cs:86-103](../authen.procedure.web/Controller/p_documentqaController.cs#L86-L103) `ReadRequest` |
| 3 | Lấy danh sách tài liệu của chính người hỏi, tối đa 30 tài liệu mới nhất, chưa tải nội dung file | [p_documentqa_repo.cs:20](../authen.procedure.data/DataAccess/p_documentqa_repo.cs#L20) `GetHeaders` |
| 4 | Lấy chữ từ file, giữ trong bộ nhớ đệm | [DocumentQaService.cs:129](../authen.procedure.web/Services/DocumentQaService.cs#L129) `ReadAsync` |
| 5 | Cắt theo tiêu đề từ lớn đến nhỏ, xem mục "Cắt tài liệu thành chunk" | [DocumentChunker.cs:15](../authen.procedure.web/Services/DocumentChunker.cs#L15) `Split` |
| 6 | Chấm điểm và chọn 20 chunk khớp nhất | [DocumentSearch.cs:22](../authen.procedure.web/Services/DocumentSearch.cs#L22) `FindBest` |
| 7 | Tạo prompt, che email và số điện thoại, gọi model | [DocumentResponders.cs:10](../authen.procedure.web/Services/DocumentResponders.cs#L10) `BuildHistory` |
| 8 | Trả câu trả lời và các đoạn được trích | [DocumentQaService.cs:121](../authen.procedure.web/Services/DocumentQaService.cs#L121) `Sources` |

## Hai cách hỏi

| Hàm | Trả về | Code |
| --- | --- | --- |
| `ask_document` | Câu trả lời do AI viết, kèm nguồn | [p_documentqaController.cs:55](../authen.procedure.web/Controller/p_documentqaController.cs#L55) |
| `search_document` | Chỉ các đoạn liên quan, đoạn khớp nhất đứng đầu. Không gọi AI, nên không có gì gửi ra ngoài | [p_documentqaController.cs:72](../authen.procedure.web/Controller/p_documentqaController.cs#L72) |

Hai hàm dùng chung bước 1 đến 6. `search_document` không gọi model mà lọc tiếp trong từng đoạn ([DocumentSearch.cs:37](../authen.procedure.web/Services/DocumentSearch.cs#L37) `KeepRelevantSentences`):

1. Tách chunk thành câu ([DocumentSearch.cs:70](../authen.procedure.web/Services/DocumentSearch.cs#L70) `SplitSentences`).
2. Bỏ các từ để hỏi như "bao nhiêu", "là gì" khỏi câu hỏi ([DocumentSearch.cs:104](../authen.procedure.web/Services/DocumentSearch.cs#L104) `QuestionTerms`).
3. Chấm mỗi câu bằng trung bình của hai điểm: BM25, và tỉ lệ từ khóa của câu hỏi có trong câu đó hoặc trong tiêu đề nhỏ nhất của nó ([DocumentSearch.cs:74](../authen.procedure.web/Services/DocumentSearch.cs#L74) `Measure`). Từ hiếm được tính nặng hơn.
4. Chỉ giữ câu đạt từ 60% điểm của câu cao nhất ([DocumentSearch.cs:12](../authen.procedure.web/Services/DocumentSearch.cs#L12) `MinShareOfBestScore`), bỏ câu trùng.

Đo trên 4 tài liệu mẫu tiếng Việt với 19 câu hỏi có đáp án: 18 kết quả chứa đáp án. Câu trượt là "thời gian thuê nhà", vì tài liệu viết "thời hạn thuê". Mẫu này nhỏ và do người viết code tự soạn, nên cần thử thêm trên tài liệu thật.

## Cắt tài liệu thành chunk

Mỗi chunk là **mục nhỏ nhất cùng toàn bộ nội dung của nó**, không giới hạn độ dài. Chunk nhớ đường dẫn tiêu đề từ lớn đến nhỏ, trả về trong `strHeading`:

```
QUY CHẾ LÀM VIỆC > Chương II THỜI GIAN LÀM VIỆC > Điều 4. Nghỉ phép > 4.1 Số ngày nghỉ
```

Cách nhận ra tiêu đề:

| Nguồn | Dấu hiệu | Code |
| --- | --- | --- |
| Mọi văn bản | Phần > Chương > Mục > Điều (cả tiếng Anh và tiếng Nhật), rồi `1.` > `1.1`; dòng viết hoa toàn bộ | [HeadingRules.cs:33](../authen.procedure.web/Services/HeadingRules.cs#L33) |
| Word | Heading 1 đến 9, kể cả style kế thừa; dòng in đậm | [DocumentReaders.cs:66](../authen.procedure.web/Services/DocumentReaders.cs#L66) |
| PDF | Cỡ chữ lớn hơn nội dung; dòng in đậm | [PdfTextReader.cs:23](../authen.procedure.web/Services/PdfTextReader.cs#L23) |

Các trường hợp riêng:

- "Chương I" và "QUY ĐỊNH CHUNG" ở hai dòng được ghép thành một tiêu đề ([DocumentChunker.cs:53](../authen.procedure.web/Services/DocumentChunker.cs#L53)).
- "Điều 2. Bên B trả tiền điện, nước." là tiêu đề "Điều 2" cùng nội dung của nó ([DocumentChunker.cs:71](../authen.procedure.web/Services/DocumentChunker.cs#L71)).
- Tiêu đề không có gì bên dưới, như danh sách "1. Tủ lạnh", "2. Máy giặt", là nội dung của mục chứa nó ([DocumentChunker.cs:84](../authen.procedure.web/Services/DocumentChunker.cs#L84)).
- PDF: nối lại dòng bị ngắt, bỏ số trang và tiêu đề lặp lại ở đầu mỗi trang ([PdfTextReader.cs:102](../authen.procedure.web/Services/PdfTextReader.cs#L102)).
- Không có tiêu đề nào: mỗi đoạn văn là một chunk. Excel: mỗi dòng là một chunk, kèm tên cột.

Prompt gửi cho model vẫn phải có giới hạn, là 7.200 ký tự. Mục dài hơn thì chỉ gửi các câu liên quan ([DocumentQaService.cs:89](../authen.procedure.web/Services/DocumentQaService.cs#L89) `FitIntoPrompt`).

## Quyết định thiết kế

| Vấn đề | Cách làm | Code |
| --- | --- | --- |
| Mỗi định dạng file đọc một kiểu | Strategy: mỗi định dạng một lớp `IDocumentReader`. Thêm định dạng mới thì thêm một lớp vào `DocumentReaders.All` | [DocumentReaders.cs:18](../authen.procedure.web/Services/DocumentReaders.cs#L18) |
| Người dùng gõ không dấu | Bỏ dấu và chữ hoa trước khi so sánh, tính thêm điểm cho cặp hai từ liền nhau | [DocumentSearch.cs:113-141](../authen.procedure.web/Services/DocumentSearch.cs#L113-L141) |
| Đọc lại file ở mỗi câu hỏi thì chậm | Đệm chữ theo `(id, updatedAt)`. Tài liệu đổi thì khóa đổi, nên không dùng nhầm chữ cũ | [DocumentQaService.cs:136](../authen.procedure.web/Services/DocumentQaService.cs#L136) |
| File lớn tốn bộ nhớ | Chỉ đọc 2 file cùng lúc, tối đa 500.000 ký tự mỗi file, file Office giải nén tối đa 100 MB | [DocumentQaService.cs:13-26](../authen.procedure.web/Services/DocumentQaService.cs#L13-L26), [DocumentReaders.cs:144](../authen.procedure.web/Services/DocumentReaders.cs#L144) |
| Model không chạy | Dùng lại `ChatService`: lỗi thì trích thẳng các đoạn khớp nhất, `strSource` là `rules` | [DocumentResponders.cs:36](../authen.procedure.web/Services/DocumentResponders.cs#L36) `PassageResponder` |
| Một file hỏng | Bỏ qua file đó, ghi lý do vào `arrWarnings`, vẫn trả lời từ các file khác | [DocumentQaService.cs:159](../authen.procedure.web/Services/DocumentQaService.cs#L159) `Extract` |
| Đọc tài liệu của người khác | Mọi truy vấn đều lọc theo `ownerId` lấy từ token. Tài liệu của người khác trả về 404 | [p_documentqa_repo.cs:23](../authen.procedure.data/DataAccess/p_documentqa_repo.cs#L23), [:44](../authen.procedure.data/DataAccess/p_documentqa_repo.cs#L44) |

Chức năng chỉ đọc MongoDB, không ghi. Vì vậy không cần thêm collection và tài liệu cũ dùng được ngay.

## File đã thêm và sửa

Thêm: `p_documentqaController.cs`, `p_documentqa_part.cs`, `p_documentqa_model.cs`, `p_documentqa_repo.cs`, `DocumentQaService.cs`, `DocumentReaders.cs`, `PdfTextReader.cs`, `HeadingRules.cs`, `DocumentChunker.cs`, `DocumentSearch.cs`, `DocumentResponders.cs`, `DocumentQaTests.cs`, `DocumentChunkerTests.cs`.

Sửa ít nhất có thể trong file cũ:

- [ChatResponders.cs:17](../authen.procedure.web/Services/ChatResponders.cs#L17): `ChatContext` có thêm `Passages`; [dòng 34-40](../authen.procedure.web/Services/ChatResponders.cs#L34-L40): `LlmResponder` nhận được prompt khác. Trợ lý cũ dùng giá trị mặc định nên chạy như trước.
- [FeatureExtension.cs:35](../authen/extensions/FeatureExtension.cs#L35): đăng ký `DocumentQaService`.
- [ProcedureListController.cs:12](../authen.procedure.web/MenuAndRole/ProcedureListController.cs#L12): khai báo controller.
- `authen.procedure.web.csproj`: thêm thư viện PdfPig 0.1.16 để đọc chữ trong PDF.
- `ApiTests.cs`: thêm một trường hợp kiểm tra `Customer` bị từ chối.

## Gọi bằng Postman

Địa chỉ gốc: `http://localhost:5000` khi chạy trên máy.

1. **Đăng nhập:** `POST /sys_user.ctr/Authenticate`, Body → raw → JSON. Chép `accessToken` trong kết quả.

   ```json
   { "email": "ban@example.com", "password": "..." }
   ```

2. **Gắn token** cho các request sau: tab Authorization → Bearer Token → dán `accessToken`. Token hết hạn sau 60 phút.
3. **Xem tài liệu:** `GET /p_documentqa.ctr/get_list_document`. Chép `strDocId` của tài liệu có `bolReadable` là `true`.
4. **Hỏi:** `POST /p_documentqa.ctr/ask_document`, Body → raw → JSON.

   ```json
   {
     "strQuestion": "Chậm thanh toán bị phạt bao nhiêu?",
     "strDocId": "",
     "strLanguage": "vi"
   }
   ```

   `strDocId` để trống là tìm trong 30 tài liệu mới nhất. `strLanguage` là `vi`, `en` hoặc `ja`.

5. **Chỉ tìm, không dùng AI:** `POST /p_documentqa.ctr/search_document`, cùng body như trên (`strLanguage` không có tác dụng). Kết quả chỉ có `arrSources` và `arrWarnings`. `arrSources` rỗng nghĩa là không có đoạn nào khớp.

Kết quả mẫu của `ask_document`:

```json
{
  "strAnswer": "Phạt 5% mỗi tháng [1].",
  "strSource": "model",
  "arrSources": [
    {
      "intNumber": 1,
      "strDocId": "lease-0001",
      "strDocName": "Hợp đồng thuê nhà",
      "strLocation": "page 2",
      "strHeading": "Điều 3. Giá thuê và phương thức thanh toán",
      "strText": "... Chậm thanh toán sẽ bị phạt 5% mỗi tháng. ..."
    }
  ],
  "arrWarnings": []
}
```

| Mã | Ý nghĩa |
| --- | --- |
| 200, `strSource` = `model` | AI đã trả lời |
| 200, `strSource` = `rules` | Model không chạy, chỉ trích các đoạn khớp nhất |
| 400 | Câu hỏi trống hoặc quá dài, mã tài liệu sai |
| 401 | Thiếu token hoặc token hết hạn |
| 403 | Vai trò không có quyền `ai.use` (mặc định `Admin` và `User` có) |
| 404 | Không có tài liệu, hoặc tài liệu của người khác |
| 422 | Chỉ `ask_document`: không đọc được chữ, lý do nằm trong `arrWarnings` |
| 429 | Quá 15 lần trong một phút |

## Kết nối model

Đặt `AI__Endpoint`, `AI__ModelId`, `AI__ApiKey` cho một dịch vụ theo chuẩn OpenAI. Các đoạn tài liệu được chọn sẽ được gửi tới dịch vụ đó; chỉ email và số điện thoại được che. Không đưa khóa vào Git.

## Kiểm tra

`authen.tests/DocumentQaTests.cs` kiểm tra hỏi đáp và tìm kiếm. `authen.tests/DocumentChunkerTests.cs` kiểm tra cách cắt: đường dẫn tiêu đề, mục dài không bị cắt, danh sách không bị nhầm là tiêu đề, văn bản không có tiêu đề, style của Word, cỡ chữ và mục kéo dài nhiều trang của PDF.

Đã chạy thử qua HTTP với MongoDB tạm, một PDF và một file Word tiếng Việt, và một model giả theo chuẩn OpenAI. Chưa thử với model thật, nên chất lượng câu trả lời chưa được đánh giá.

## Giới hạn

- Đọc được `.pdf`, `.docx`, `.xlsx`. Chưa đọc được ảnh, PDF scan, `.doc`, `.xls`.
- Tìm theo từ, chưa tìm theo nghĩa. Hỏi bằng từ khác với tài liệu thì có thể không tìm ra, và câu hỏi không liên quan vẫn có thể khớp nhầm vì trùng từ.
- Tiêu đề được nhận ra theo dấu hiệu. PDF không đánh số, không khác cỡ chữ và không in đậm thì không nhận ra được.
- Model chỉ nhận 7.200 ký tự, nên chưa tóm tắt được trọn một tài liệu dài.
- Mỗi câu hỏi độc lập, chưa nhớ câu trước.
