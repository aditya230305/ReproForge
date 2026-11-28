FROM node:20-alpine

WORKDIR /app

RUN chown node:node /app
USER node

COPY package*.json ./
RUN npm ci

COPY --chown=node:node . .

RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
