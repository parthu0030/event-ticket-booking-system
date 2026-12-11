# API documentation

Base URL (development): `http://localhost:4000/api`

> **Implemented so far:** the health endpoint and the shared API conventions below.
> Authentication, event and booking endpoints will be documented here as they are implemented.

## Conventions

- Requests and responses use JSON (`Content-Type: application/json`).
- Request bodies are limited to **100 kb**.
- CORS allows only the origin configured in `CLIENT_URL` (default `http://localhost:5173`).
- The `X-Powered-By` header is disabled.

### Success response

```json
{
  "success": true,
  "message": "Human-readable summary",
  "data": {}
}
```

### Error response

```json
{
  "success": false,
  "message": "Human-readable reason"
}
```

For 5xx errors the message is generic. The underlying cause is logged on the server and never sent to the client.

### Common error responses

| Status | When | Example `message` |
| --- | --- | --- |
| 400 | The request body is not valid JSON | `Malformed JSON request body` |
| 404 | No route matches the method and path | `Route not found: GET /api/unknown` |
| 413 | The request body is larger than 100 kb | `request entity too large` |
| 500 | Unexpected server error | `Internal server error` |
| 503 | The database cannot be reached | `Database is unavailable` |

## Endpoints

### Health

#### `GET /api/health`

Reports whether the API is running and can query the database. No authentication.

**200 OK** (captured from the running API):

```json
{
  "success": true,
  "message": "Service is healthy",
  "data": {
    "status": "ok",
    "database": "connected",
    "timestamp": "2026-12-11T06:26:11.414Z"
  }
}
```

**503 Service Unavailable** (database query failed, as covered by `tests/health.test.js`):

```json
{
  "success": false,
  "message": "Database is unavailable"
}
```

Example:

```bash
curl http://localhost:4000/api/health
```
