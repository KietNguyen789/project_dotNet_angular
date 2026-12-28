# Stage 1: Build the React frontend
FROM node:22-alpine AS react-build
WORKDIR /app
COPY authen/AuthECClientReact/package*.json ./
RUN npm ci
COPY authen/AuthECClientReact/ ./
# Empty = the API runs on the same address as the page.
ENV VITE_API_BASE_URL=""
RUN npx tsc -b && npx vite build --outDir /dist

# Stage 2: Build .NET 8 backend
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS dotnet-build
WORKDIR /src

# Copy project files trước để tận dụng Docker layer cache khi restore
COPY authen/authen.csproj authen/
COPY authen.system.web/authen.system.web.csproj authen.system.web/
COPY authen.procedure.web/authen.procedure.web.csproj authen.procedure.web/
COPY authen.procedure.data/authen.procedure.data.csproj authen.procedure.data/
COPY authen.shop.web/authen.shop.web.csproj authen.shop.web/
COPY authen.shop.data/authen.shop.data.csproj authen.shop.data/
COPY authen.common.web/authen.common.web.csproj authen.common.web/
COPY authen.common/authen.common.csproj authen.common/
COPY authen.common.data/authen.common.data.csproj authen.common.data/
COPY authen.Database/authen.Database.csproj authen.Database/
COPY authen.system.data/authen.system.data.csproj authen.system.data/

RUN dotnet restore authen/authen.csproj

# Copy toàn bộ source code
COPY . ./

# Copy React build output vào wwwroot để ASP.NET serve static files
COPY --from=react-build /dist/ authen/wwwroot/

RUN dotnet publish authen/authen.csproj -c Release -o /app/publish --no-restore

# Stage 3: Runtime image (nhỏ gọn hơn SDK)
FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=dotnet-build /app/publish .

EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

ENTRYPOINT ["dotnet", "authen.dll"]
