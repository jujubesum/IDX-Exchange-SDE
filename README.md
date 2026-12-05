IDX Property Search

A Zillow/Redfin-style property search app built on real MLS data. Users can search and filter listings, page through results, open a detail page with a photo gallery, map and open house schedule, and save favorites.

Listings page
![Listings page](docs/screenshot.png)

Tech stack
Layer	Technology	Version
Frontend	React (Create React App), React Router	React 18.3.1, React Router 7.18.4
Backend	Node.js, Express, mysql2	Node 24.13.0, Express 5.2.1, mysql2 3.24.5
Database	MySQL in Docker	MySQL 8 (image mysql:8)
Testing	Jest, React Testing Library, Supertest	Jest 30.5.2 and Supertest 7.3.2 (backend), Jest via Create React App (frontend)

Data flow: React (port 3000) → Express API (port 5000) → MySQL (port 3306). React never talks to MySQL directly.

Local setup (from a fresh machine)
Install Node.js (LTS), Docker Desktop and Git.
Get rets_property.sql and rets_openhouse.sql from your team lead and put them in a sql/ folder (not committed).
Start MySQL:
bash
docker run --name idx-mysql-local \
  -e MYSQL_ROOT_PASSWORD=<choose-a-password> \
  -e MYSQL_DATABASE=rets \
  -p 3306:3306 -d mysql:8
Import both tables:
bash
docker exec -i idx-mysql-local mysql -uroot -p<password> rets < sql/rets_property.sql
docker exec -i idx-mysql-local mysql -uroot -p<password> rets < sql/rets_openhouse.sql
Check the data: docker exec -it idx-mysql-local mysql -uroot -p<password> rets -e "SELECT COUNT(*) FROM rets_property;"
Backend:
bash
cd backend
npm install

Create backend/.env with your database settings (use the variable names your db.js reads):

DB_HOST=localhost
DB_USER=root
MYSQL_ROOT_PASSWORD=<the password you used in docker run>
MYSQL_DATABASE=rets

Then run npm run dev. The API is at http://localhost:5000. 7. Frontend:

bash
cd frontend
npm install

Create frontend/.env with a Google Maps Embed API key:

REACT_APP_GOOGLE_MAPS_API_KEY=your_key

Then run npm start. The app is at http://localhost:3000. API calls to /api/* are proxied to port 5000. 8. Restart the dev servers after editing any .env file. Never commit .env.

Scripts
Where	Command	What it does
backend	npm run dev	Start the API with auto-restart
backend	npm test	Run route tests (Jest + Supertest)
frontend	npm start	Start the React dev server
frontend	npm test	Run component tests
frontend	npm run lint	Run ESLint

Coverage: npm test -- --coverage --watchAll=false in frontend/, and npm test -- --coverage in backend/.

Project structure
backend/
  server.js               starts the server
  db.js                   MySQL connection pool
  middleware/requestLogger.js   logs method, URL, status and time in ms
  routes/properties.js    all /api/properties routes (+ tests)
frontend/src/
  api/                    API client (fetch wrappers, error handling)
  components/             reusable UI: PropertyCard, PropertyFilters, Pagination, ...
  pages/                  routed screens: ListingsPage, PropertyDetailPage, FavoritesPage
  hooks/                  useFavorites (localStorage-backed favorites)
  utils/                  photo parsing and formatting helpers
docs/PERFORMANCE.txt      EXPLAIN results and index measurements
API reference
GET /api/health
json
{ "status": "ok", "database": "connected" }

Returns 500 { "error": "500 Database error" } when MySQL is unreachable.

GET /api/properties

Query parameters (all optional): limit (1-100, default 20), offset (default 0), city, zipcode (5 digits), minPrice, maxPrice, beds, baths.

GET /api/properties?city=Beverly%20Hills&minPrice=1000000&beds=4&limit=20&offset=0
json
{
  "total": 12,
  "message": "Validation passed.",
  "limit": 20,
  "offset": 0,
  "response": [ { "L_ListingID": "1118422731", "L_Address": "1461 Laurel Way", "L_SystemPrice": 3950000 } ]
}

Returns 400 with { "error": "..." } for an invalid parameter, an unknown city or an unknown ZIP.

GET /api/properties/:id

:id is the L_ListingID (digits only, at most 255 characters). Returns the full property row.

400: { "error": "The ID you entered is malformed." } or "...is oversized."
404: { "error": "999 is not a known ID." }
GET /api/properties/:id/openhouses

Returns an array ordered by date and start time. An empty array means no open houses. 404 if the property does not exist.

json
[
  {
    "L_ListingID": "1118422731",
    "OpenHouseDate": "2026-03-01",
    "OH_StartTime": "13:00:00",
    "OH_EndTime": "15:00:00",
    "all_data": "{\"OpenHouseRemarks\":\"Refreshments served\"}"
  }
]

all_data is a JSON string. The frontend parses it to read OpenHouseRemarks.

Database schema (summary)

rets_property, one row per listing: L_ListingID (listing id), L_Address, L_City, L_State, L_Zip, L_SystemPrice (price), L_Keyword2 (beds), LM_Dec_3 (baths), LM_Int2_3 (sqft), YearBuilt, LotSizeAcres, L_Remarks (description), L_Photos (JSON array of URLs, stored as text), LMD_MP_Latitude, LMD_MP_Longitude.

rets_openhouse, many rows per listing: L_ListingID (links to rets_property.L_ListingID), OpenHouseDate, OH_StartTime, OH_EndTime, all_data (JSON text containing OpenHouseRemarks).

Indexes: single-column indexes on city, ZIP, price, beds and baths, plus composites on (L_City, L_SystemPrice), (L_Zip, L_SystemPrice) and (L_City, L_Keyword2, L_SystemPrice). See docs/PERFORMANCE.txt.

Known issues and future improvements
Searching for a city that is not in the data returns a 400, which the UI shows as a generic request error instead of "no properties found".
Filters and the current page are held in component state, so a refresh returns to page 1 with no filters.
Favorites store a snapshot of the listing, so a saved price can go stale until it is favorited again.
Photo URLs from the MLS media server expire. Some listings show a placeholder instead of an image.
ALTER TABLE and CREATE INDEX fail under MySQL 8's default sql_mode because active_check has a zero-date default. Relax NO_ZERO_DATE for the session before changing the table.
Possible next steps: sorting, URL-synced filters and pages, an open house calendar, and deployment.