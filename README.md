# Aslan Tech
Omar Aslan (73173) · Partner: Khalid Chalabi (73716) · Vistula University · Cross-Application REST API Integration

[Pixel Store live](https://pixel-store-z68b.onrender.com) · [Live store](https://aslan-tech.onrender.com) · [Products](https://aslan-tech.onrender.com/api/products) · [Partner products](https://aslan-tech.onrender.com/api/external-products) · [Pixel Store repository](https://github.com/celebixalid0-collab/pixel-store)

Aslan Tech manages electronics and displays a separate read-only catalog from Pixel Store, developed by Khalid Chalabi. Visitors can search, filter and sort products. Sign in at `/login` as `admin` to manage local inventory.

## How requests work
The static HTML, CSS and JavaScript frontend calls Spring MVC. ProductService uses Spring Data JPA and PostgreSQL. ExternalProductService uses Spring RestClient with separate three-second connect and read timeouts. A failed partner request returns HTTP 503 while the local inventory remains usable. Retry once both services are awake.

| Method | Route | Purpose |
|---|---|---|
| GET | /api/products | List local products |
| GET | /api/products/{id} | Read a local product |
| GET | /api/external-products | Read Pixel Store products |
| GET | /api/auth/status | Check the current session |
| POST | /api/products | Create a product as admin |
| PUT | /api/products/{id} | Update a product as admin |
| DELETE | /api/products/{id} | Delete a product as admin |

Example request body for a local test database

```json
{"name":"USB-C Hub","category":"Accessories","price":39.99,"currency":"USD","stock":8,"description":"Demo item","imageUrl":""}
```

## Run locally
1. Install JDK 21. Open the folder containing pom.xml in IntelliJ. The project uses Spring Boot 4.2.1 and the Maven wrapper.
2. Use a dedicated PostgreSQL database for this store. Override the deployed connection settings with `SPRING_DATASOURCE_URL` (JDBC URL) and `SPRING_DATASOURCE_USERNAME`. Set `ASLAN_DB_PASSWORD` and `ASLAN_ADMIN_PASSWORD` in the run configuration. Keep secrets out of Git.
3. Run `.\mvnw.cmd spring-boot:run` in Windows PowerShell or `sh mvnw spring-boot:run` on Unix with the same environment. Open [localhost](http://localhost:8080). The default port is 8080. Set `PORT` to override it.
4. Start Pixel Store on port 8081 or set `PARTNER_API_URL` to `https://pixel-store-z68b.onrender.com/api/products`. The local default is `http://localhost:8081/api/products`. Always use the partner's local catalog endpoint to avoid recursive requests.

## Deployment and verification
Render builds the root Dockerfile from master. Configure the passwords and the HTTPS partner URL above in Environment. For the live check on 26 December 2026, revision `721739e` served 13 local and 12 partner products. Compare names, prices and stock in the partner response with [the source catalog](https://pixel-store-z68b.onrender.com/api/products). Product counts can change.

## Architecture

```mermaid
flowchart LR
  U[Aslan Tech UI] --> A[Aslan Tech backend]
  V[Pixel Store UI] --> P[Pixel Store backend]
  A -->|JPA| DA[(Aslan PostgreSQL)]
  P -->|JPA| DP[(Pixel PostgreSQL)]
  A -->|GET /api/products| P
  P -->|GET /api/products| A
```

Each backend accesses only its own database. The partner endpoint requests the other service's local catalog. IDs are local to each store, so the same ID can identify different products.

## Example requests and responses

The following HTTP 200 responses show the first item from each live JSON array.

### Local catalog

```sh
curl -sS https://aslan-tech.onrender.com/api/products
```

```json
[{
  "id": 2,
  "name": "NVIDIA GeForce RTX 5070",
  "category": "Graphics Card",
  "price": 600,
  "currency": "USD",
  "stock": 15,
  "description": "High-performance gaming graphics card with 12GB GDDR7 memory, DLSS 4 and advanced ray tracing capabilities.",
  "imageUrl": "https://media.shopmyexchange.com/is/image/aafes/4391187_2201%3A2000-full-web?fmt=jpg&hei=1134&wid=1134"
}]
```

### Pixel Store catalog via Aslan Tech

```sh
curl -sS https://aslan-tech.onrender.com/api/external-products
```

```json
[{
  "id": 2,
  "name": "Logitech G502 HERO",
  "category": "Gaming Mouse",
  "price": 49.99,
  "currency": "USD",
  "stock": 18,
  "description": "Adjustable weights and extra buttons for custom game controls.",
  "imageUrl": "https://cdn.multitronic.fi/images/prod/2/7/910-005470-7.webp"
}]
```

When the partner is unavailable, the external endpoint returns HTTP 503 with `{"message":"Pixel Store is temporarily unavailable."}`. Local products remain accessible.

An authenticated administrator can send the example body above as JSON to `POST /api/products` (201), then update it with `PUT /api/products/{id}` (200). Both return a product object. Deleting it returns 204 with no body.

## Storefront screenshots

### Local database

![Aslan Tech products with prices and stock](https://github.com/user-attachments/assets/69206504-f972-4f0c-9a6c-b0e60e558ee6)

### Partner REST API

![Pixel Store gaming gear displayed in Aslan Tech](https://github.com/user-attachments/assets/3f6c9a3e-c718-40ad-bd63-91f85b71dfc7)
