# Sử dụng SDK của .NET để build ứng dụng
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build-env
WORKDIR /App

# Copy toàn bộ mã nguồn vào trong Docker
COPY . ./

# Restore các thư viện và build dự án chính (thư mục authen)
RUN dotnet restore authen/authen.csproj
RUN dotnet publish authen/authen.csproj -c Release -o out

# Sử dụng môi trường runtime của .NET để chạy
FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /App
COPY --from=build-env /App/out .

# Mở cổng 8080 (hoặc cổng Render yêu cầu)
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080

ENTRYPOINT ["dotnet", "authen.dll"]