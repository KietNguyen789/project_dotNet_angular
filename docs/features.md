# Feature map

Which techniques this project uses, where to find them, and what was left out on purpose.

## Security

| Technique | Where |
| --- | --- |
| Access token with issuer, audience and signature checks | `authen/extensions/JWTExtension.cs` |
| Refresh token that changes at every use, stored as a hash | `authen.system.data/DataAccess/sys_user_repo.cs` |
| Password hashing with PBKDF2, old hashes replaced at sign-in | `authen.common/Security/PasswordHasher.cs` |
| Roles created by an administrator | `sys_permission_repo.cs`, `Aece_PermissionRoleDialog.tsx` |
| Permissions per role, stored as data | `authen.common/Security/PermissionAuthorization.cs`, `Views/Permission` |
| Access by ownership: users only reach their own documents and jobs | `p_procedure_repo.cs`, `JobQueue.cs` |
| Rate limits per address (sign-in) and per user (assistant) | `authen/extensions/FeatureExtension.cs` |
| Audit log of sensitive actions | `authen.system.web/Filters/AuditAttribute.cs`, `Views/Audit` |

## Files and long tasks

| Technique | Where |
| --- | --- |
| Excel export and import (ClosedXML) | `authen.system.web/Services/UserWorkbook.cs` |
| Import in two steps: preview, then save with a second check | `sys_reportController.cs`, `Aece_AccountImportDialog.tsx` |
| Drawn signature stamped on a PDF (signature_pad, PDFsharp) | `Aece_ProcedureSignaturePad.tsx`, `PdfSignatureStamper.cs` |
| Queue, worker and progress for long tasks | `authen.common/Jobs` |

## Shop

Details, measurements and a deadlock to try: [shop.md](shop.md).

| Technique | Where |
| --- | --- |
| Transactions, row locks, deadlock retry | `ShopDatabase.cs`, `shop_order_repo.cs` |
| Optimistic concurrency with a version number | `shop_product_repo.cs` |
| Idempotent orders and payments | `shop_order_repo.cs`, `PaymentService.cs` |
| Keyset pagination, trigram and partial indexes | `shop_product_repo.cs`, `shop_schema.sql` |
| Worker that returns the stock of unpaid orders | `OrderWorker.cs` |

## AI

| Technique | Where |
| --- | --- |
| Chat with Semantic Kernel, streamed to the page | `ChatResponders.cs`, `Aecc_Assistant.ts` |
| Fallback and circuit breaker when the model is down | `ChatService.cs` |
| Personal data masked before the prompt | `PiiMasker.cs` |
| Answers from the content of PDF, Word and Excel files, with sources ([document-qa.md](document-qa.md)) | `p_documentqaController.cs`, `DocumentQaService.cs` |
| MCP server with a tool that lists the caller's documents | `DocumentTools.cs`, address `/mcp` |
| Model server in the OpenAI format, with streaming | `authen/AuthLLMServer/main.py` |

## Operations

| Technique | Where |
| --- | --- |
| Structured logs with trace id and user id (Serilog) | `authen/Program.cs` |
| One error format for unexpected errors, without internal details | `GlobalExceptionHandler.cs` |
| Health checks | `/health/live`, `/health/ready` |
| Container build | `Dockerfile`, `docker-compose.yml` |
| Automated checks | `.github/workflows/ci.yml` |

## Frontend

| Technique | Where |
| --- | --- |
| Pages loaded on demand | `src/App.tsx` |
| Route guards for sign-in and permissions | `src/App_Start` |
| Shared state with Redux Toolkit | `src/Store` |
| One token refresh for all waiting requests | `Aceg_Api.ts` |
| Search that waits until the user stops typing | `Aecg_UseDebounce.ts` |
| Charts that follow the theme, each with a data table | `Aece_DashboardChart.tsx` |
| Three languages, light and dark theme | `src/Resources`, `Aecg_Theme.ts` |
| End-to-end tests with Playwright | `e2e` |

## Design patterns

| Pattern | Example |
| --- | --- |
| Strategy | Password hash formats, chat responders, document types, payment methods |
| Facade | `ChatService`, `PaymentService` |
| Decorator (attribute filter) | `[Audit("document.sign")]` |
| Producer and consumer | `JobQueue`, `JobWorker` |
| Repository | `*_repo.cs` |

## Left out on purpose

| Technique | Reason |
| --- | --- |
| Hangfire, Quartz, RabbitMQ | One queue in memory is enough for one instance. A second instance would need a shared queue, because a restart loses running exports |
| Elasticsearch, Lucene | The lists are small. MongoDB filters are enough |
| OpenIddict, SAML, Auth0 | The application has one client and its own accounts |
| Two-factor sign-in (TOTP) | Useful, not built yet. It changes the sign-in flow and needs recovery codes |
| Search by meaning (vectors) | Questions about file contents use a keyword search. It needs no extra database |
| Several cooperating agents | One assistant with one task |
| SignalR | The assistant uses server-sent events and an export is polled, so no two-way channel is needed |
| SFTP, mTLS, Polly | There is no external partner system. The one external call, the model, has its own circuit breaker |
| SpreadJS, Aspose, DevExpress | Commercial licences |
| SQL Server, SSRS, Analysis Services | The data is in MongoDB, and the shop uses PostgreSQL |
| WebForms, classic ASP, COM+, VB6 | Techniques to maintain old systems, not to build new ones |
| Feature flags, multi-tenancy | One customer and one release line |
