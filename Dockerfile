FROM node:24-alpine

WORKDIR /app

COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/

RUN npm install && npm install --prefix server && npm install --prefix client

COPY . .

RUN npm run build && npm run seed && npm run add-famous

ENV PORT=5000
EXPOSE 5000

CMD ["npm", "start"]
