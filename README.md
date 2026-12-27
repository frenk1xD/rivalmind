# RivalMind

**AI-assisted competitor intelligence with human review**

RivalMind monitors public product updates and turns them into a daily briefing. It collects releases, blog posts and service updates, records changes in PostgreSQL, and drafts findings with a local AI model. A reviewer approves, edits or rejects each draft in Telegram. Approved reports feed the digest and a dashboard where users can ask questions and inspect cited excerpts.

**Role** · End-to-end design and implementation  
**Stack** · n8n, Python, PostgreSQL, pgvector, Ollama, Docker, Telegram

[Open the interactive demo](https://frenk1xd.github.io/rivalmind/demo.html) · [Explore five n8n workflows](https://frenk1xd.github.io/rivalmind/workflows.html)

## Try the demo

Download [demo.html](demo.html) and open it in a browser. The dashboard runs offline with fictional competitors and reports. Review decisions, source controls, digest delivery and answers are simulated. Reload to reset the session.

1. Open **Ask RivalMind**, select **Webhook retries**, then click **Ask RivalMind**. The system reports insufficient evidence while the draft is pending.
2. Open **Review inbox** and approve **Webhook retry window can be configured**.
3. On **Overview**, expand **Preview the next digest** to see the report and recommended action. Ask the same question again to see the answer with a cited excerpt.

![RivalMind demo overview with fictional competitors, approved reports, source status and the digest preview](assets/dashboard-overview.png)

## Inside the workflows

**96 nodes across five selected n8n workflows.** The collection map below follows one four-source run. Each source checks whether work is due before fetching data. A skipped source or a validation failure follows a separate path to its result, so the next source can proceed.

[![Collection workflow with 47 nodes across GitHub releases, Zapier RSS, Make status and the n8n blog](collection.png)](collection.png)

[Open the full-size map](collection.png) · [Follow individual connections](https://frenk1xd.github.io/rivalmind/workflows.html#collection)

| Workflow | Nodes | What to look for |
| --- | ---: | --- |
| [Source collection](https://frenk1xd.github.io/rivalmind/workflows.html#collection) | 47 | Reservation checks, source-specific parsing and a combined run summary |
| [Blog analysis](https://frenk1xd.github.io/rivalmind/workflows.html#analysis) | 10 | Structured model output and evidence IDs checked before review |
| [Daily digest](https://frenk1xd.github.io/rivalmind/workflows.html#digest) | 18 | Separate preview and delivery paths, recipient checks and receipt confirmation |
| [Embedding indexer](https://frenk1xd.github.io/rivalmind/workflows.html#index) | 10 | Approved material only, with vector validation before storage |
| [Cited Q&A](https://frenk1xd.github.io/rivalmind/workflows.html#search) | 11 | A decision to skip generation when evidence is insufficient |

The maps use exported node names, types and connections, plus the schedule trigger verified in the n8n editor. They omit private settings and execution data. The [blog worker](examples/blog-worker.n8n.json) also includes runnable JavaScript checks described below.

## Why I built it

An automation agency can follow release notes, blogs and status pages for several competitors, but the raw updates rarely say which changes deserve a follow-up. I built RivalMind to turn those updates into an actionable briefing that a reviewer can verify against the source before sharing it.

## How it works

```mermaid
flowchart LR
    A["Public sources"] --> B["Scheduled collection"]
    B --> C["PostgreSQL versions and change events"]
    C --> D["Local analysis and evidence checks"]
    D --> E["Human review in Telegram"]
    E --> F["Approved reports"]
    F --> G["Daily Telegram digest"]
    F --> H["pgvector retrieval"]
    H --> I["Dashboard Q&A with citations"]
```

- **Collection.** n8n schedules collectors for GitHub releases, RSS and Atom feeds, and a status API. Content fingerprints keep repeated polls from creating duplicate versions. Generic feeds use HTTPS on the approved competitor domain or a subdomain, resolve to a public address and serve a bounded response without redirects.
- **Analysis.** Workers claim jobs under leases, call Qwen3 8B locally and validate the response schema and referenced evidence before saving a draft. The draft includes a summary, possible impact, recommended action and expected result.
- **Review and delivery.** A Telegram decision gates entry into the digest and search index. A successful digest delivery records Telegram's message ID.
- **Evidence retrieval.** EmbeddingGemma indexes approved reports in pgvector. The dashboard retrieves relevant reports and checks quoted excerpts against their sources before returning an answer. It can report insufficient evidence when a question is unsupported.

## Verified on the local deployment

| Check | Observed result |
| --- | --- |
| Source catalogue | Four competitors and six registered sources, including two Node-RED feeds |
| Live RSS and Atom collection | The first pass collected 25 RSS and 10 Atom entries. The next pass reused all 35 versions. |
| Human review and Telegram delivery | A reviewer approved a Zapier blog analysis. It appeared among five items in the scheduled digest, and Telegram returned a message ID. |
| English rollout | The published workers and Telegram templates produce new content in English. Two live dashboard queries returned English findings with exact excerpts in the original language. Previously stored content stayed in its original language. |
| Backup restore | An isolated restore matched fingerprints for 24 tables and passed row-level security checks. |

RivalMind runs as a local MVP on a Mac and VM. Scheduled collection and delivery require the host to be running. The delivery result above comes from the earlier deployment. The English rollout was verified through the published configuration, digest preview and live dashboard queries.

## Inspect the workflow

The [n8n blog worker export](examples/blog-worker.n8n.json) shows how a worker claims a job, prepares a structured Ollama request, validates the reply and writes a pending draft. The export is inactive and uses an example Ollama endpoint. Running the full workflow requires the RivalMind database schema, a worker credential and a compatible Ollama instance.

The export generates English text using the existing report schema, including field names such as `summary_ua`.

Run the [standalone workflow check](examples/check-blog-worker.mjs) with Node.js 18 or later. It exercises the actual n8n code nodes using a fictional blog post and a model-response fixture. The check verifies an accepted draft, preserved evidence and rejection of an unknown evidence ID and a reply in the wrong language.

```sh
node examples/check-blog-worker.mjs
```

## Résumé summary

Built a local AI competitor intelligence pipeline with n8n, PostgreSQL/pgvector and Ollama, from versioned source collection through human approval, Telegram delivery and cited dashboard Q&A.
