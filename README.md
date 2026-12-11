# n8n-nodes-minotaur-sales

This is an n8n community node. It lets you use the [Minotaur Sales](https://minotaursales.io) external API in your n8n workflows: manage contacts, lists, companies, products, opportunities and pipelines, and search prospects, without leaving n8n.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

[Installation](#installation)
[Operations](#operations)
[Credentials](#credentials)
[Compatibility](#compatibility)
[Usage](#usage)
[Development](#development)
[Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation. The package name is `@minotaur_sales/n8n-nodes-minotaur-sales`.

## Operations

The **Minotaur API** node is organized by **Resource** and **Operation**.

| Resource | Operations |
|---|---|
| Contact | Get Many, Get Metadata, Create, Get, Update, Delete, Bulk Upsert, Bulk Assign, Bulk Delete |
| List | Create, Get Many, Update, Delete, Duplicate, Verify Contacts, Get Contacts, Add Contacts (also copies contacts from another list), Remove Contacts, Move Contacts |
| Company | Get Many, Get Metadata, Create, Get, Update, Delete |
| Product | Get Many, Create, Get, Update, Delete |
| Opportunity | Get Many, Create, Get, Update, Delete, Change Stage |
| Pipeline | Get Many, Get, Get Stages |
| Customer | Get Summary |
| Prospect | Search Filter Values, Get Metadata, Get Many |
| User | Get Many (read-only, to obtain the user ID for assignments) |
| Note | Create, Get Many, Get, Update, Delete |
| Task | Create, Get, Update, Update Status, Delete, Get Many by Contact, Get Many by Opportunity |
| Call | Create, Get, Update, Delete, Get Many by Contact, Get Many by Opportunity |
| Meeting | Create for Contact, Create for Opportunity, Get Many by Contact, Get, Update, Delete |

Notes:

* **List → Verify Contacts** starts email verification for the pending contacts of a list and **consumes credits**.
* Payments, credit purchases, users and invitations, authentication and backoffice endpoints are intentionally **not** exposed.
* Operations that depend on API changes not yet released (for example removing, copying or moving contacts between lists, bulk contact operations, moving or closing opportunities, CRM activities, and listing users) will be added once they are available in the public API.

## Credentials

1. In Minotaur Sales, create an API key.
2. In n8n, create a **Minotaur API** credential and paste the key in **API Key**.
3. Leave **Base URL** as `https://api.minotaursales.io`. Change it only to point to a test environment.

The credential sends the header `Authorization: X-API-Key <key>`, and the credential test calls `GET /api/ext/ping`. The API key must have the permission (scope) of each resource you use; otherwise the API answers `401`/`403`.

## Compatibility

Built against the `n8n-workflow` package (see `peerDependencies`) with `n8nNodesApiVersion` 1.

## Usage

* **Get Many** operations have **Return All** (walks every page, 100 records per request) or **Limit** (1–1000, default 50).
* Filters that accept several values (City, Countries, Industries, Job Titles, …) take **comma separated** values, e.g. `Bogota, Medellin`. Empty filters are not sent.
* **Additional Filters (JSON)** accepts any other filter supported by the API, e.g. `{"verification_status": ["VALID"]}`.
* **Create / Update** operations expose the required fields directly and accept the rest as JSON in **Additional Fields (JSON)** / **Fields (JSON)**. Field names are the ones documented by the API.
* Each response record becomes one output item. Enable **Continue On Fail** to receive `{ "error": "..." }` items instead of stopping the workflow.

## Development

```bash
npm install
npm run lint
npm test        # unit tests: request mapping for every operation
npm run build
npm run dev     # run n8n locally with the node loaded
```

To try the node against a test environment, set **Base URL** in the credential to that environment.

## Version history

See [CHANGELOG.md](CHANGELOG.md).

* **0.3.0** – Operations organized by resource (contacts, lists, companies, products, opportunities, pipelines, customer, prospect). Filters are now sent in the format the API expects. Configurable Base URL, Return All pagination, unit tests.
