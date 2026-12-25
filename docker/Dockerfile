# Use latest Node LTS
FROM node:20-alpine

# Install required system deps
RUN apk add --no-cache bash git python3 make g++

# Set working directory
WORKDIR /app

# Install Expo CLI globally (latest)
RUN npm install -g expo@latest

# Copy package files first (for cache)
COPY package.json package-lock.json* ./

# Install dependencies
RUN npm install

# Copy rest of the project
COPY . .

# Expo ports
EXPOSE 8081 19000 19001 19002

# Default command
CMD ["npx", "expo", "start", "--tunnel"]