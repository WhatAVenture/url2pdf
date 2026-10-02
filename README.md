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

Monitoring
----------

Both services are monitored from Uptime Kuma, which runs on a different server, so it can still alert when this host is down. If Kuma ran on this host, it would go down with it. Add these HTTP(s) monitors (`<host>` is this server, `<token>` is `BROWSERLESS_TOKEN` from `.env`):

| Monitor | Request | Up when | Interval | Catches |
|---|---|---|---|---|
| pdfclean health | `GET http://<host>:3001/health` | 200 | 60 s | Container down, qpdf unavailable (503) |
| browserless alive | `GET http://<host>:3000/active?token=<token>` | 204 (any 2xx, Kuma's default) | 60 s | Container down or hung |
| browserless render | `POST http://<host>:3000/pdf?token=<token>`, body encoding JSON, body `{"html":"<p>ok</p>"}`, request timeout 30 s | 200 | 5 min | Chrome cannot launch or render, all sessions busy |

`/active` only shows that the browserless process is running; the render monitor is what shows Chrome actually produces PDFs. Each render costs a Chrome session, hence the longer interval.

These monitors check from Kuma's network, not the tasks worker's: a DNS or firewall problem between the worker and this host (`WAV.Service.Html2Pdf.*` URLs in the worker's `App.config`) will not show up here.
