# DocFlow

A web application that takes a document from draft to signature to publication, with permissions, an audit log and an AI assistant.

**Live app: https://project-dotnet-angular.onrender.com**

.NET 8 · React 19 + TypeScript · MongoDB · PostgreSQL · Redis · Semantic Kernel · Docker

![Dashboard in dark mode](docs/images/dashboard-dark.png)

| Users, Excel import and export | Permissions per role |
| --- | --- |
| ![Users page](docs/images/users.png) | ![Permissions page](docs/images/permissions.png) |

The screenshots show sample data.

## What it does

- **Documents.** Create or upload PDF, Word, Excel and image files, draw a signature that is stamped on the PDF, then publish. A signed document can no longer be changed.
- **AI assistant.** Answers questions about your own documents and shows the answer while it is written. When the language model is down, the answer is computed from the documents and says so.
- **Permissions.** An administrator creates roles, chooses what each role may do, and gives roles to accounts. No deployment is needed.
- **Excel import and export.** An import is checked and previewed before anything is saved. An export runs in the background and shows its progress.
- **Shop.** Shopkeepers post products one by one or from Excel. Customers buy and pay (bank and card payments are simulated). Stock stays correct when many people buy at once.
- **Audit log.** Sensitive actions are recorded with the user, the time and the result, including refused attempts.
- **Three languages and dark mode.** English, Vietnamese and Japanese. Sign-in and profile are in English only.

## Design decisions

| Problem | Decision | Code |
| --- | --- | --- |
| Permissions must change without a release | A policy provider builds `[HasPermission("user.export")]` policies on demand and reads the role's permissions from the database | [PermissionAuthorization.cs](authen.common/Security/PermissionAuthorization.cs) |
| Old password hashes were weak | New hashes use PBKDF2-SHA512. Old ones still work and are replaced at the next sign-in | [PasswordHasher.cs](authen.common/Security/PasswordHasher.cs) |
| A language model can be slow or offline | A facade tries the model, stops calling it for a minute after a failure, and falls back to rules | [ChatService.cs](authen.procedure.web/Services/ChatService.cs) |
| Prompts must not contain personal data | E-mail addresses and phone numbers are masked before the prompt is sent | [PiiMasker.cs](authen.procedure.web/Services/PiiMasker.cs) |
| Large exports would block a request | A bounded queue and a worker build the file. The page follows the job | [JobWorker.cs](authen.common/Jobs/JobWorker.cs) |
| Several requests can meet an expired token at once | They wait for one shared refresh, then try again | [Aceg_Api.ts](authen/AuthECClientReact/src/Gadgets/Common/Aceg_Api.ts) |
| Many customers buy the last piece at once | Row locks in a fixed order, one short transaction, and a retry after a deadlock. See [docs/shop.md](docs/shop.md) | [shop_order_repo.cs](authen.shop.data/DataAccess/shop_order_repo.cs) |

The full list, including what was left out and why, is in [docs/features.md](docs/features.md).

## Architecture

```mermaid
flowchart LR
  UI["React app"] -->|JSON, SSE| API[".NET 8 host (authen)"]
  Agent["AI client"] -->|MCP| API
  API --> SYS["System module: users, permissions, audit, reports"]
  API --> PRO["Procedure module: documents, signing, assistant"]
  API --> SHOP["Shop module: products, orders, payment"]
  SHOP --> PG[(PostgreSQL)]
  SYS --> DB[(MongoDB)]
  PRO --> DB
  API --> REDIS[(Redis)]
  PRO -->|OpenAI format| LLM["FastAPI model server (Qwen 2.5)"]
```

| Folder | Content |
| --- | --- |
| `authen` | Host: start-up, middleware, health checks |
| `authen.system.web`, `authen.system.data` | Users, permissions, audit log, reports |
| `authen.procedure.web`, `authen.procedure.data` | Documents, signing, AI assistant |
| `authen.shop.web`, `authen.shop.data` | Products, orders, payment |
| `authen.common*`, `authen.Database` | Security, background jobs, database models |
| `authen.tests` | Unit and API tests |
| `authen/AuthECClientReact` | React frontend and end-to-end tests |
| `authen/AuthLLMServer` | Python model server |
| `authen/AuthECClient` | First version of the frontend (Angular), no longer built |

## Run it

With Docker:

```bash
docker compose up --build
```

Open http://localhost:8080.

Without Docker you need the .NET 8 SDK, Node.js 22, MongoDB on port 27017 and Redis on port 6379. The shop also needs PostgreSQL, see [docs/shop.md](docs/shop.md):

```bash
cd authen/AuthECClientReact
npm ci
npm run build          # writes the frontend to authen/wwwroot
cd ../..
dotnet run --project authen
```

While there is no administrator, a signed-in user can choose the role Admin on the profile page. After that only an administrator can change roles.

The assistant works without the model server. To use the model:

```bash
cd authen/AuthLLMServer
pip install -r requirements.txt
uvicorn main:app --port 8000
```

Set these environment variables in production:

| Variable | Meaning |
| --- | --- |
| `AppSettings__SecretKey` | Key that signs the access tokens |
| `ConnectionStrings__MongoDB` | MongoDB address |
| `RedisConfiguration__ConnectionString` | Redis address |
| `ConnectionStrings__Postgres` | PostgreSQL connection of the shop. Empty = the shop is switched off |
| `AI__Endpoint`, `AI__ModelId`, `AI__ApiKey` | Model server, or any service with the OpenAI format |

## Test it

```bash
dotnet test authen.tests

cd authen/AuthECClientReact
npm run lint
npx playwright install chromium
npm run test:e2e
```

Neither suite needs a database. The concurrency tests of the shop are skipped until `SHOP_TEST_DB` points to a PostgreSQL database named `shop_test`. GitHub Actions runs both for every push to `main` and every pull request.

The API is documented at `/swagger`. `/health/live` and `/health/ready` report the state of the application.
