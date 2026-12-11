import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { requireTrustedOrigin } from './middleware/csrf.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import routes from './routes/index.js';

const app = express();

app.disable('x-powered-by');
// Only the frontend origin may call the API from a browser, with credentials (the session cookie).
app.use(cors({ origin: [env.CLIENT_ORIGIN], credentials: true }));
app.use(express.json({ limit: '100kb' }));

app.use('/api', requireTrustedOrigin, routes);

app.use(notFound);
app.use(errorHandler);

export default app;
