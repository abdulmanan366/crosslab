# Stage 1: Bundle each service's OpenAPI spec and merge into one
FROM node:lts-alpine AS build
WORKDIR /work

# Install redocly CLI
RUN npm install -g @redocly/cli

# Copy each service's api/ directory
COPY services/auth/api         /work/services/auth/api
COPY services/device/api       /work/services/device/api
COPY services/experiment/api   /work/services/experiment/api
COPY services/federation/api   /work/services/federation/api
COPY services/lti/api          /work/services/lti/api
COPY services/update/api       /work/services/update/api

# Bundle each service spec into dist/openapi.json
RUN mkdir -p /work/services/auth/dist && \
    redocly bundle /work/services/auth/api/openapi.yml --output /work/services/auth/dist/openapi.json
RUN mkdir -p /work/services/device/dist && \
    redocly bundle /work/services/device/api/openapi.yml --output /work/services/device/dist/openapi.json
RUN mkdir -p /work/services/experiment/dist && \
    redocly bundle /work/services/experiment/api/openapi.yml --output /work/services/experiment/dist/openapi.json
RUN mkdir -p /work/services/federation/dist && \
    redocly bundle /work/services/federation/api/openapi.yml --output /work/services/federation/dist/openapi.json
RUN mkdir -p /work/services/lti/dist && \
    redocly bundle /work/services/lti/api/openapi.yml --output /work/services/lti/dist/openapi.json
RUN mkdir -p /work/services/update/dist && \
    redocly bundle /work/services/update/api/openapi.yml --output /work/services/update/dist/openapi.json

# Copy the openapi combiner project
COPY services/openapi/generate.js   /work/services/openapi/generate.js
COPY services/openapi/update.js     /work/services/openapi/update.js
COPY services/openapi/openapi.yml   /work/services/openapi/openapi.yml
COPY services/openapi/redocly.yaml  /work/services/openapi/redocly.yaml

# Run generate.js to merge all specs, then bundle, then update
WORKDIR /work/services/openapi
RUN node generate.js
RUN redocly bundle openapi.yml --output dist/openapi.json
RUN node update.js

# Stage 2: Serve via nginx
FROM nginx:alpine
COPY services/openapi/rapidoc.html          /usr/share/nginx/html/index.html
COPY --from=build /work/services/openapi/dist/openapi.json /usr/share/nginx/html/openapi.json
COPY services/openapi/default.conf.template /etc/nginx/templates/
