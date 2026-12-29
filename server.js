const app = require('./app');
const { closePool } = require('./db/pool');

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

function setupGracefulShutdown() {
  let closing = false;

  const shutdown = async (signal) => {
    if (closing) return;
    closing = true;
    console.log(`Received ${signal}, closing HTTP server and DB pool...`);

    server.close(async () => {
      try {
        await closePool();
        process.exit(0);
      } catch (err) {
        console.error('Error closing DB pool:', err);
        process.exit(1);
      }
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

setupGracefulShutdown();