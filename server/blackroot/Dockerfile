FROM node:22-bookworm-slim
WORKDIR /app/server/blackroot
COPY server/blackroot/package.json server/blackroot/package-lock.json ./
RUN npm ci --ignore-scripts
COPY server/blackroot/ .
RUN npm run build && npm prune --omit=dev --ignore-scripts
ENV NODE_ENV=production BLACKROOT_ENV=staging HOST=0.0.0.0 PORT=8787
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/ready').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "dist/server/blackroot/index.js"]
