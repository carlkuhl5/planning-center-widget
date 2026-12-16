# widget-proxy

A small Vercel function that reads the next plan's order of service from
Planning Center Services, so the Run-of-Show iPhone widget can show it.

## Endpoint

`GET /api/run-of-show?serviceType=<id>`

Returns `{ plan: {id, title, date}, items: [{title, type, seconds}] }`.
Only service type IDs listed in `PCO_ALLOWED_TYPES` are accepted.

## Vercel environment variables

| Name | Value |
| --- | --- |
| `PCO_APP_ID` | Personal Access Token application ID |
| `PCO_SECRET` | Personal Access Token secret |
| `PCO_ALLOWED_TYPES` | Comma-separated service type IDs, e.g. `123456,789012` |
| `PCO_DEFAULT_TYPE` | The service type used when none is passed |

Never commit the token or put it in this repo.
