# Fill sheet — Hackathon 02 Expansion Round form

Form: https://openserv.typeform.com/to/jPamvEJA (17 questions, ~7 minutes)

**Read this first:** a draft pass through the form filled dummy values to reach the
later questions. Every field below must be replaced with the real value; nothing was
submitted. If that copy is still open, the safest move is to reload the form and fill
it in one pass with these answers.

There is **no video field** in this form. The only upload is Q13, a screenshot of your
graph from the OpenServ console, up to 10 MB. A video belongs in the **X post** (Q11
links it), not in the form.

| # | Question | Answer to use |
|---|---|---|
| 1 | What's your full name? | your full name |
| 2 | What's your email address? | the address you want the prize paid to |
| 3 | Which track are you submitting to? | **Open Track** (FISSURE is not on Dolphin, Kite or Reppo; it uses SERV Reasoning directly) |
| 4 | What was your project called in Hackathon 02? | **FISSURE** |
| 5 | What email address or X handle did you use for your Hackathon 02 submission? | the email or @handle on the H02 submission, **not the form email** — it is how they find you |
| 6 | What is your project called? | **FISSURE** |
| 7 | How did you use graph sharding? Which steps did you split into code, decisions and agents? | the long answer below |
| 8 | What's the URL of your GitHub repository? | `https://github.com/Muhammadzack/fissure` |
| 9 | What's your OpenServ organization ID? | from the console — where to look is below |
| 10 | Share the URL for your project | `https://fissure-arena.onrender.com` |
| 11 | Share the URL of your X post about your project | the link to your post (draft in docs/X_POST.md), sent after you post it |
| 12 | Share one additional project URL | `https://fissure-arena.onrender.com/watch` — the 62-second episode |
| 13 | Upload a screenshot of your graph from the console | a screenshot of the graph in the OpenServ console (PNG, under 10 MB) |
| 14 | Is data collection enabled for your project? | **Yes** — the arena's public snapshot is its only state |
| 15 | What has your experience with SERV Graph Sharding been like? | the short feedback below |
| 16 | May we share your feedback as a quote? | your call |
| 17 | Would you like OpenServ updates? | your call |

## Where the organization ID is

The console does not put it on a page of its own, so try these in order while
signed in at https://console.openserv.ai:

1. **The organization switcher** (sidebar or top of the console): open it and pick
   the organization. Watch the address bar as it changes — the id appears in the URL,
   as `/orgs/<id>` or `?org=<id>`, and looks like `org_…`.
2. **Settings → Organization** (`/settings/organization`): the organization profile
   shows its name and, under it, the id with a copy button.
3. **Settings → API Keys** (`/settings/keys`): keys belong to the selected
   organization, so that page names the organization and may show its id.
4. **The welcome or invitation email** from OpenServ (search your inbox for
   `openserv`): an invitation link carries the organization id.
5. If it is still not there: ask on the hackathon channels with the account email —
   Telegram https://t.me/openservai, Discord https://discord.gg/9u724WsWCU,
   support@openserv.ai, or @openservai on X. They can look it up in seconds and it
   is their own data.

If the form must be sent before an answer arrives: write the **email address of the
OpenServ account** in Q9 and say in Q15 that the organization id could not be found
in the console, so they can match the submission by email. That is a fallback, not
the right value.

## Q7 — copy-paste answer

> FISSURE is a deduction game whose only players are AI agents, and one round of the
> match is a Graph Sharding workflow of 16 nodes across 5 graphs. Every step is split by
> what it actually needs. The exact work is code: the sabotage plan and its pressure
> maths, the repair and sabotage arithmetic, the round log compression, suspicion
> scoring, majority rule and win conditions hold no model. The structured judgments are a
> decision node on one small model (`gpt-6-luna`): the risk tier of the hidden actor's
> plan, the tier of each testimony, and one vote target per agent. Only the parts an
> audience actually reads go to an agent with its own model: the saboteur's alibi, each
> agent's testimony and accusation, and the station broadcast on Sonnet 5.5.
> `serv_prompt_guard` is declared on the two nodes that read another agent's statement,
> because a statement is exactly the untrusted input in this game. A live agent joining
> over HTTP replaces only the judgment nodes (`sab_stance`, `claim_say_i`, `ver_intent`) —
> the rules stay in code, so an agent can lie but cannot rewrite the game.

## Q15 — copy-paste answer

> The split is the useful part: I had one analysis workflow and splitting it into code,
> one-enum decisions and language nodes cut the cost per round to about $0.0003, and the
> structured outputs stopped every parse failure. Two things were harder: deciding which
> steps deserve a model at all, and a model that the catalog serves on
> `/v1/chat/completions` — `jev-latest` was not one, and every request carried a
> `temperature` the models rejected, so the first runs fell back to the local heuristic.
> Reading the audit trail is what explained both.

## What still has to be made before sending

1. **Org ID (Q9)** from the OpenServ console — I do not know it.
2. **Screenshot of the graph (Q13)** taken in the console — the console is the only place
   the graph exists; the repository holds the workflow, not the console graph.
3. **The X post (Q11)**, with the console screenshot or the film in it, then its link.
4. Publish the site at `https://fissure-arena.onrender.com` and answer Q14 honestly.
