FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install

# Recebe as variáveis como ARG (são embutidas no build do Next.js)
ARG NEXT_PUBLIC_AUTH_URL=http://localhost:8081
ARG NEXT_PUBLIC_CREDIT_URL=http://localhost:8082
ARG NEXT_PUBLIC_PAYMENT_URL=http://localhost:8083
ENV NEXT_PUBLIC_AUTH_URL=$NEXT_PUBLIC_AUTH_URL
ENV NEXT_PUBLIC_CREDIT_URL=$NEXT_PUBLIC_CREDIT_URL
ENV NEXT_PUBLIC_PAYMENT_URL=$NEXT_PUBLIC_PAYMENT_URL

COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
CMD ["node", "server.js"]