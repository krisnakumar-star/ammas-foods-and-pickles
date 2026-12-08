# SEO audit, keyword map and launch checklist

## Baseline technical audit

- The frontend is a Vite + React Router SPA. Before these changes its HTML response had the title `web`, no description, canonical, social metadata, robots file or sitemap. Client-side route changes were not updating document metadata.
- The public routes were `/`, `/special-foods` and `/enquiry`; pickle items were cards only, and About was an in-page story section. Account, cart, authentication and admin routes are private or transactional.
- Products and special foods are served by public API endpoints. Product name, description, price, image and visibility therefore need to come from the API; hard-coded prices would become stale.
- The hero photograph already had high fetch priority; card images used lazy loading. Most product/food alternative text was just the item name. Dimensions and modern formats are not consistently defined.
- No SSR or prerendering was configured. The first HTML response contains the SPA mount point, so meaningful route content and route-specific metadata are inserted after JavaScript executes. Modern Google can render JavaScript, but this is weaker for broad crawler/social preview compatibility than SSR/prerendering.
- The fallback route redirects to home, so unknown paths do not have a dedicated 404 response. Hosting must rewrite known SPA routes to `index.html` while serving `/robots.txt` and `/sitemap.xml` as files.
- No canonical host redirect, deployment config, analytics integration, official social URLs, verified storefront address or business hours were present in the inspected frontend. These are not fabricated here.
- Checkout, authentication, admin, customer tracking and API routes are not public landing pages and must not be submitted for indexing.

## Implemented

- Central route metadata, canonical, robots meta, Open Graph and JSON-LD updates on React Router navigation.
- Brand, website, breadcrumb and eligible product/offer schema. Product price/image/description use the current public product API response; unavailable products are not exposed by that endpoint.
- `/products` catalogue, `/products/:productId` details that reuse live catalogue data and cart action, and `/about` story page.
- Search-friendly routes in the main navigation and homepage product cards, descriptive alt text for product detail/catalogue imagery, lazy-loaded catalogue images and eager primary product image.
- Static `robots.txt` and `sitemap.xml`. Sitemap currently includes the known catalogue IDs and public routes. Update it if product IDs or public routes change.

## Keyword map

| Page | Primary target | Supporting topics |
|---|---|---|
| `/` | Amma's Foods and Pickles | homemade pickles Hyderabad, traditional Andhra pickles |
| `/products` | homemade pickles in Hyderabad | pickle varieties, Andhra pickles, buy homemade pickles |
| `/products/mango-pickle` | homemade mango pickle | Andhra mango pickle, avakaya |
| `/products/gongura-pickle` | Andhra gongura pickle | gongura pickle Hyderabad, gongura pachadi |
| `/products/lemon-pickle` | homemade lemon pickle | Andhra lemon pickle |
| `/products/tomato-pickle` | homemade tomato pickle | Andhra tomato pickle |
| `/products/mixed-pickle` | homemade mixed pickle | mixed vegetable pickle |
| `/special-foods` | special food orders Hyderabad | veg dum biryani, khichidi, pulihara, sweets only when visible in live menu |
| `/about` | traditional homemade food | Amma's Foods and Pickles story |
| `/enquiry` | Amma's Foods and Pickles contact | order and delivery enquiries |

Do not create separate food pages unless the live catalogue has enough unique, durable details to justify them. The current special-food page reads names, descriptions, prices and availability from the API and advises customers of the two-day lead time and shop confirmation.

## Local profile preparation

- Name: Amma's Foods and Pickles
- Website: https://ammasfoodsandpickles.com
- Phone / WhatsApp supplied for this project: +91 94407 43111
- Suggested description: “Amma's Foods and Pickles offers traditional homemade pickles and special food preparations in Hyderabad. Browse the current pickle and special-food menus, then contact the team to confirm availability, pricing and delivery.”
- Choose the closest accurate primary category during profile setup (likely a food producer or food products shop, depending on the actual operating model); confirm against Google's current category list.
- Add only a verified customer-facing address or service area. Confirm current opening hours and delivery boundaries before publishing. Use genuine catalogue and preparation photographs; add individual products from the current catalogue.
- No official Instagram/Facebook URLs or verified Google Business Profile were supplied. Do not add `sameAs` links or create a duplicate profile until checked.

## Google Search Console setup

1. Add the domain property `ammasfoodsandpickles.com` in Search Console and verify ownership with the DNS TXT record Google provides.
2. Submit `https://ammasfoodsandpickles.com/sitemap.xml`.
3. Use URL Inspection for `/`, `/products`, product details, `/special-foods` and `/enquiry`; request indexing after the production deploy.
4. Review Page indexing and Core Web Vitals reports periodically. Indexing and ranking are Google decisions and are not guaranteed by these code changes.

## Analytics setup

No GA4 measurement ID or consent implementation was provided. If desired, provide a public measurement ID as a frontend environment variable and decide the consent behavior required for the audience/jurisdictions before enabling it. Do not put secrets in frontend variables. Track page views and ecommerce/enquiry events only after a consent decision and a reliable order-success event are defined. No analytics snippet is active in this implementation.

## Remaining work / deployment verification

- SPA metadata and page copy are client-rendered. For dependable first-response metadata and broader crawler/social compatibility, configure prerendering for static public routes; dynamic product HTML needs a server/build process connected to the catalogue or SSR. Do not prerender account-specific routes.
- Generate sitemap entries from the live public product catalogue during deployment or expose a same-origin dynamic sitemap. The checked-in sitemap has the five known current IDs and will not self-update when admins change catalogue IDs.
- Confirm production host serves `/robots.txt`, `/sitemap.xml`, all React Router routes and HTTPS canonical redirects. Run a link/crawl check, Lighthouse mobile review and rich result validation after deployment.
- Confirm local delivery areas, business category/address, hours, pricing and profile ownership in the business/Google account. No ranking, indexation, rich result or GBP verification claim is made.
