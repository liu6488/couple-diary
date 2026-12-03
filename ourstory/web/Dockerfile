# 多阶段构建：编译 H5 静态产物 → 由零依赖 Node 网关托管并提供 /api 反代
# build context 为项目根目录（见 docker-compose.yml）
FROM docker.1ms.run/library/node:20-alpine AS build
WORKDIR /app
RUN npm config set registry https://registry.npmmirror.com
COPY web/package.json ./
RUN npm install
COPY web/ ./
RUN npm run build:h5

FROM docker.1ms.run/library/node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist/build/h5 ./dist/build/h5
COPY web/gateway.js ./gateway.js
EXPOSE 80
CMD ["node", "gateway.js"]
