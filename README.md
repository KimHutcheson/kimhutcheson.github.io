# Legacy GitHub Pages redirects

This repository makes the old CoveringDesigns project URLs work after the main repository was renamed to home. The canonical website remains https://kimhutcheson.github.io/home/ and its source remains https://github.com/KimHutcheson/home. No application code is duplicated here.

The CoveringDesigns directory contains 4061 explicit HTML redirect documents for the published pages of the current site. Each uses a canonical link and a redirect script preserving query parameters and fragment identifiers, plus a meta refresh and clickable link for browsers without JavaScript. The account root goes to the current home page. A custom 404 page handles unlisted legacy routes; unknown paths outside CoveringDesigns retain a normal not-found experience. GitHub Pages serves static HTML, so these are client-side redirects, not HTTP 301 responses.
