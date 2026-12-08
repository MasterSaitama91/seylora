// PM2 process file: `pm2 start ecosystem.config.cjs` from the app directory.
module.exports = {
  apps: [
    { name: "seylora-web", script: "node_modules/next/dist/bin/next", args: "start -p 3040", cwd: __dirname, env: { NODE_ENV: "production", PORT: "3040" }, max_memory_restart: "600M", autorestart: true },
    { name: "seylora-worker", script: "node_modules/.bin/tsx", args: "src/worker.ts", cwd: __dirname, env: { NODE_ENV: "production" }, max_memory_restart: "400M", autorestart: true, restart_delay: 5000 },
  ],
};
