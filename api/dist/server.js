import 'dotenv/config';
import app from './app.js';
import { prisma } from './db/prisma.js';
const port = Number(process.env.PORT ?? 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
}
async function startServer() {
    await prisma.$connect();
    const server = app.listen(port, () => {
        console.log(`Task Manager API listening on port ${port}.`);
    });
    const shutdown = (signal) => {
        console.log(`${signal} received; closing the API server.`);
        server.close((error) => {
            if (error) {
                console.error('Failed to close the API server cleanly:', error);
                process.exitCode = 1;
            }
            void prisma.$disconnect();
        });
    };
    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
}
startServer().catch(async (error) => {
    console.error('Failed to start the Task Manager API:', error);
    await prisma.$disconnect();
    process.exitCode = 1;
});
