FROM alpine:3.24 AS canvas
RUN apk add --no-cache npm
WORKDIR /ws
COPY package.json .
RUN npm install

FROM alpine:3.24
RUN apk add --no-cache nodejs libavif-apps
WORKDIR /ws
COPY --from=canvas /ws/node_modules node_modules
COPY server.js .
COPY draw draw
COPY site site

VOLUME /day

CMD ["node", "server.js"]

LABEL internal-port="8080"

LABEL phoenix.source.master="mia.ws"
LABEL phoenix.alias.master="tfem.dev"
LABEL phoenix.source.staging="ws-staging.mimi.pet"

EXPOSE 8080
