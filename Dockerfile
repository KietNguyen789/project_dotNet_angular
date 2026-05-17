# Stage 1: Build Angular 12 frontend
FROM node:14-alpine AS angular-build
WORKDIR /app
COPY authen/AuthECClient/package*.json ./
RUN npm ci --legacy-peer-deps
COPY authen/AuthECClient/ ./
RUN npx ng build --configuration production --output-path /dist

# Stage 2: Build .NET 8 backend
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS dotnet-build
WORKDIR /src

# Copy project files trước để tận dụng Docker layer cache khi restore
COPY authen.sln ./
COPY authen/authen.csproj authen/
COPY authen.system.web/authen.system.web.csproj authen.system.web/
COPY authen.common.web/authen.common.web.csproj authen.common.web/
COPY authen.common/authen.common.csproj authen.common/
COPY authen.common.data/authen.common.data.csproj authen.common.data/
COPY authen.Database/authen.Database.csproj authen.Database/
COPY system/authen.system.data/authen.system.data.csproj system/authen.system.data/

RUN dotnet restore authen.sln

# Copy toàn bộ source code
COPY . ./

# Copy Angular build output vào wwwroot để ASP.NET serve static files
COPY --from=angular-build /dist/ authen/wwwroot/

RUN dotnet publish authen/authen.csproj -c Release -o /app/publish --no-restore

# Stage 3: Runtime image (nhỏ gọn hơn SDK)
FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=dotnet-build /app/publish .

EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

ENTRYPOINT ["dotnet", "authen.dll"]
