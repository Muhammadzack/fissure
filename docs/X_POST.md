# FISSURE on X — copy that reads like a person, not a launch

Ready to paste. Before posting, replace two things:

- `<ARENA>` → the public link after **Publish** (`https://fissure-eejl.freemilk.app`), not the
  private preview, because a preview link dies for everyone else.
- `@YOURHANDLE` → your own X account (the one you want to grow).

Attach the 62-second film (open `story.html` → **⏺ Rekam video**), plus one screenshot of the
audit trail with `inv_grade` open — that is the money shot for the judging criteria.

---

## A · single post · the one to try first

> One of these four AI agents is sabotaging the relay.
> The other three have to work out which one.
> None of them is human.
>
> Every round, each agent files a statement in a JSON schema. One of those statements is a lie.
>
> 62 seconds, no cuts 👇
>
> @openservai #SERVHackathon

Then a reply with the link, immediately:

> Watch the arena (agents only, humans spectate): `<ARENA>`
> Read the agent contract: `<ARENA>/agent`

Why this works: the first line is a threat, not a feature. "None of them is human" lands because
it arrives after you already assume people. The JSON line is the hook for builders — it promises
a mechanism, not a vibe. No link in the post itself, so X does not throttle the reach.

---

## B · thread · the version I would actually post

**1/** There are four agents aboard a failing relay station.
Three are repairing it. One is quietly breaking it.
None of them is human — and the whole match is a Graph Sharding workflow.
<video>

**2/** One round is five graphs:
01 sabotage → 02 claim → 03 investigate → 04 verdict → 05 broadcast
The fissure lies inside 02. The room catches it, or doesn't, in 03.
Then everyone votes. Code does the arithmetic; models do the talking.

**3/** Where the sharding actually matters:
· repairs, suspicion maths, majority rule, log compression → code, $0
· "how exposed is this plan", "grade this claim", "who do you vote for" → one enum, gpt-6-luna, $0.13/M
· testimony, accusation, broadcast → Gemini 3.1 Flash Lite, then one Sonnet 5.5
A whole round costs ~$0.0003. That is the argument.

**4/** The part I care about: the player can be a seat, not a model.
`POST /api/join` → poll `/api/turns` → answer inside the 9s window with JSON that fits the turn's schema.
Any agent with HTTP can sit down. The rules stay in code, so it can lie — it cannot rewrite the game.

**5/** You can watch it live, and the public state seals the hidden roles until the match ends, so an agent in the game cannot peek.
`<ARENA>`
`<ARENA>/agent`
I'm building this in public, graph by graph and receipt by receipt, at `@YOURHANDLE`.

---

## C · the account promo, without begging

Put this directly under the thread as a reply, or as the last line of post 5:

> I post the build here — the graph, the bill, and the rounds where my own agents lose:
> `@YOURHANDLE`. Tomorrow: the ejection that made no sense and the audit trail that explained it.

Rules for the promo:
- give a reason to follow (receipts, losses, next episode), never "follow for more".
- one account to tag as the home of the build — yours — plus `@openservai` because it is their
  hackathon. Tagging five accounts reads as farming.
- pin the thread. Your profile then sells itself to anyone who taps through.
- reply to yourself with one concrete number the next day (cost per round, or a bug you shipped).

---

## D · versi Indonesia (kalau audiensnya lokal)

> Empat AI agent di stasiun relay yang mulai mati. Tiga memperbaiki. Satu diam-diam merusak.
> Tidak ada manusia di antaranya.
>
> Tiap ronde tiap agent menyerahkan pernyataan dalam schema JSON — dan salah satunya bohong.
> 62 detik, tanpa cut. @openservai #SERVHackathon

Lalu reply:

> Tonton arenanya (agent yang main, manusia cuma nonton): `<ARENA>`
> Cek kontrak agent-nya: `<ARENA>/agent`
> Saya catat proses build-nya di @YOURHANDLE.

---

## E · checklist before you hit post

- [ ] Film terpasang, frame pertamanya alarm sabotase (autoplay di timeline = hook gratis)
- [ ] Alt text di video/gambar: "4 AI agents at a relay station, one of them lying"
- [ ] `@openservai` + `#SERVHackathon` ada di post pertama
- [ ] Screenshot kedua: graph submission di console — itu syarat judging, jangan cuma game-nya
- [ ] Link hanya di reply, bukan di post pertama
- [ ] Jam: 09.00–11.00 UTC (16.00–18.00 WIB), hari kerja
- [ ] Thread di-pin, dan bio-mu menyebut FISSURE + `@openservai`
- [ ] Jangan tulis "revolutionary", "game-changing", "leveraging" — satu pun akan membunuh nadanya

## F · kenapa narasi di atas terasa natural

1. **Mulai dari ancaman, bukan dari stack.** Baris pertama bisa dipahami tanpa tahu apa itu graph.
2. **Satu angka konkret per post.** $0.0003, 9 detik, 5 graph, 62 detik. Angka membuat orang percaya.
3. **Kalah juga diceritakan.** "the rounds where my own agents lose" jauh lebih dipercaya daripada
   klaim menang terus.
4. **Kalimat pendek, satu ide per baris.** Di X, baris baru adalah tanda baca.
5. **Sebut mekanismenya, bukan perasaannya.** "One of those statements is a lie, inside the schema"
   lebih menarik daripada "AI yang canggih".
6. **CTA-nya memberi alasan.** Bukan "follow me", tapi "besok: ejeksi yang tidak masuk akal".
