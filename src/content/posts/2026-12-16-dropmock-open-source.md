---
title: "dropmock: Drop an OpenAPI Spec, Get a Live Mock Server"
date: 2026-12-16 12:00:00 +0530
categories: open-source openapi tooling
url: /open-source/openapi/tooling/2026/12/16/dropmock-open-source.html
description: "Drop in an OpenAPI or Swagger spec and get a live mock server, with everything staying on your machine."
---

Today I open sourced **dropmock**. You give it an OpenAPI or Swagger spec and it gives you a live mock server. There's nothing else to set up, and the spec and data stay on your machine.

[**ashusvirus/dropmock on GitHub**](https://github.com/ashusvirus/dropmock)

## Why I built it

The API contract is almost always ready before the API is. The spec has been reviewed and agreed on, and the frontend, the mobile app and the other service teams all want to start building against it. The backend is still a week away.

The usual fixes all have a cost. You can hand-write stubs that drift from the spec by Friday. You can learn a mocking tool's own config format, or upload your spec to a hosted service, which is a hard no for most internal APIs.

What I wanted was simpler: **the spec already describes the API, so the spec should be enough.** Drop it in and get URLs you can call. The responses should match the schema, and a `POST` followed by a `GET` should behave like a real API. Nothing should leave my laptop.

That's dropmock.

## What it does

- **Responses come from your spec.** It uses `example` first, then `enum` / `format`, and falls back to sensible values based on field names, so `email` looks like an email and `createdAt` looks like a timestamp.
- **Bodies follow the schema** in both directions, including `readOnly` and `writeOnly`.
- **CRUD works out of the box.** It infers collections (`/pets`) and items (`/pets/{id}`) from your paths and keeps an in-memory store, so what you `POST` comes back on the next `GET`.
- **Routing is sane.** When both match, a static path like `/pets/mine` wins over `/pets/{id}`.
- **It accepts both formats:** OpenAPI 3 and Swagger 2, in YAML or JSON.
- **There's a live UI** that lists every operation in the spec and shows the request/response traffic as it happens.
- **CORS is `*`**, so a frontend on any port can call it.

State lives in memory and is gone when the process stops. That's deliberate: it's a mock, not a database.

![dropmock intake screen: drop or paste a spec](https://raw.githubusercontent.com/ashusvirus/dropmock/main/docs/images/intake.png)

![dropmock live view: operations and live traffic](https://raw.githubusercontent.com/ashusvirus/dropmock/main/docs/images/live.png)

## How to use it

**1. Run it**

With Docker:

```bash
git clone https://github.com/ashusvirus/dropmock.git
cd dropmock
docker compose up --build
```

Or with Node 20+:

```bash
npm install
npm start
```

Open [http://localhost:4310](http://localhost:4310). That's it. The only settings are `PORT` (default `4310`) and `HOST` (default `0.0.0.0`). You can check that it's up at `/api/health`.

**2. Create a mock**

The easiest way is to drag your spec file into the UI or paste it in. To script it, `POST` the spec to `/api/mocks`. The repo ships with a sample Petstore spec:

```bash
curl -s http://localhost:4310/api/mocks \
  -H 'content-type: application/json' \
  --data-binary @public/examples/petstore.yaml
```

You get back an id and a base URL for your mock:

```json
{
  "id": "a1b2c3d4",
  "title": "Petstore",
  "version": "1.0.0",
  "baseUrl": "http://localhost:4310/m/a1b2c3d4",
  "operations": [ ... ]
}
```

**3. Call it like the real API**

```bash
ID=a1b2c3d4
BASE=http://localhost:4310/m/$ID

# List pets (a page generated from the schema)
curl -s "$BASE/v1/pets"

# Get one pet
curl -s "$BASE/v1/pets/99"

# Create a pet; it's kept in memory for later GETs
curl -s "$BASE/v1/pets" \
  -H 'content-type: application/json' \
  -d '{"name":"Nemo","tag":"fish"}'

# Replace, patch, delete
curl -s "$BASE/v1/pets/99" -X PUT \
  -H 'content-type: application/json' \
  -d '{"name":"Marlin","tag":"fish","status":"pending"}'

curl -s "$BASE/v1/pets/99" -X PATCH \
  -H 'content-type: application/json' \
  -d '{"name":"Dory"}'

curl -s -o /dev/null -w '%{http_code}\n' "$BASE/v1/pets/99" -X DELETE
```

**4. See what's hitting it**

Watch the traffic live in the UI, or pull it from the API:

```bash
curl -s "http://localhost:4310/api/mocks/$ID/traffic"
```

## A tiny example, start to finish

You don't need a full spec file. Here's a one-endpoint API sent inline:

```bash
curl -s http://localhost:4310/api/mocks \
  -H 'content-type: application/json' \
  -d '{
    "openapi": "3.0.3",
    "info": { "title": "Hello", "version": "1.0.0" },
    "paths": {
      "/hello": {
        "get": {
          "responses": {
            "200": {
              "description": "ok",
              "content": {
                "application/json": {
                  "schema": {
                    "type": "object",
                    "properties": { "message": { "type": "string", "example": "hi" } }
                  }
                }
              }
            }
          }
        }
      }
    }
  }'
```

Take the `baseUrl` from the response and call it:

```bash
curl -s "$BASE/hello"
# {"message":"hi"}
```

## Try it

dropmock is MIT licensed. If it saves you a week of waiting on a backend, I'd love to hear about it. If it breaks on your spec, I'd love to hear that even more. Issues and PRs are welcome.

[**github.com/ashusvirus/dropmock**](https://github.com/ashusvirus/dropmock)
