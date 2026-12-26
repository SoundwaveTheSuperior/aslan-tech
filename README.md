# Aslan Tech
Omar Aslan · Vistula University · Cross-Application REST API Integration

[Live store](https://aslan-tech.onrender.com) · [Products](https://aslan-tech.onrender.com/api/products) · [Partner products](https://aslan-tech.onrender.com/api/external-products) · [Pixel Store repository](https://github.com/celebixalid0-collab/pixel-store)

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
