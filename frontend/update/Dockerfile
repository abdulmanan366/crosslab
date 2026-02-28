# Build Image
FROM node:latest AS build
WORKDIR /app

# Copy shared tsconfig files that are symlinked
COPY common/node/tsconfig.json ./tsconfig.json
COPY common/node/tsconfig-base.json ./tsconfig-base.json
COPY common/node/tsconfig-cjs.json ./tsconfig-cjs.json

# Copy frontend source
COPY frontend/update/package.json frontend/update/package-lock.json ./
RUN npm install
COPY frontend/update/src ./src
COPY frontend/update/index.html ./index.html
COPY frontend/update/webpack.config.js ./webpack.config.js
COPY frontend/update/eslint.config.mjs ./eslint.config.mjs
COPY frontend/update/tsconfig.webpack.json ./tsconfig.webpack.json
RUN npm run build

# Production image
FROM nginx
COPY --from=build /app/dist /usr/share/nginx/html
COPY frontend/update/default.conf.template /etc/nginx/templates/
