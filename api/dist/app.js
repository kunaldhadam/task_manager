import cors from 'cors';
import express from 'express';
import { Prisma } from '@prisma/client';
import { ApiError } from './errors/ApiError.js';
import apiRouter from './routes/apiRouter.js';
const app = express();
const allowedOrigins = (process.env.UI_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '100kb' }));
app.use('/api', apiRouter);
app.use((_request, _response, next) => {
    next(new ApiError(404, 'ROUTE_NOT_FOUND', 'API route not found.'));
});
const errorHandler = (error, _request, response, _next) => {
    if (error instanceof ApiError) {
        response.status(error.statusCode).json({
            error: {
                code: error.code,
                message: error.message,
                ...(error.details !== undefined ? { details: error.details } : {}),
            },
        });
        return;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
            response.status(404).json({
                error: { code: 'RESOURCE_NOT_FOUND', message: 'The requested resource was not found.' },
            });
            return;
        }
        if (error.code === 'P2003') {
            response.status(400).json({
                error: { code: 'INVALID_REFERENCE', message: 'A referenced record does not exist.' },
            });
            return;
        }
        if (error.code === 'P2002') {
            response.status(409).json({
                error: { code: 'CONFLICT', message: 'A record with the same unique value already exists.' },
            });
            return;
        }
    }
    if (typeof error === 'object' &&
        error !== null &&
        'status' in error &&
        typeof error.status === 'number' &&
        error.status >= 400 &&
        error.status < 500) {
        const statusCode = error.status;
        response.status(statusCode).json({
            error: {
                code: statusCode === 413 ? 'PAYLOAD_TOO_LARGE' : 'INVALID_REQUEST',
                message: statusCode === 413 ? 'Request body is too large.' : 'Request could not be parsed.',
            },
        });
        return;
    }
    console.error('Unhandled API error:', error);
    response.status(500).json({
        error: { code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected server error occurred.' },
    });
};
app.use(errorHandler);
export default app;
