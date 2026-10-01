url2pdf
=======

A service for performing web site to pdf conversions.

Requirements
------------

* Docker

Install
-------

Just copy the `.env.example` to `.env` and adapt the settings.
Run via `docker compose`, and ensure ports 3000 and 3001 ports are accessible.

Usage
-----

Use browserless for the conversion (port 3000), and the pdfclean service (port 3001) for structural PDF cleanup via qpdf (no object or cross-reference streams, so PDFsharp 1.32 in the tasks worker can read the result). Fonts are installed in the browserless container for pages that use system fonts.

Pages rendered here must use static fonts: Chrome writes variable fonts (e.g. Open Sans from Google Fonts) as Type 3 fonts, which Apple's PDF viewers render badly, and no cleanup step afterwards can turn them back into real fonts.
