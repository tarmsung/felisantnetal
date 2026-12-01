require("dotenv").config({ path: ".env.local" });

module.exports = {
  apps: [
    {
      name: "felis-clinic",
      script: ".next/standalone/server.js",
      cwd: __dirname,
      env: {
        ...process.env,
        NODE_ENV: "production",
        PORT: process.env.PORT ?? "3000",
        HOSTNAME: "0.0.0.0",
      },
    },
    {
      name: "whatsapp-service",
      script: "dist/server.js",
      cwd: `${__dirname}/whatsapp-service`,
      env: {
        API_KEY: process.env.WHATSAPP_SERVICE_API_KEY,
        PORT: "3100",
      },
    },
  ],
};
