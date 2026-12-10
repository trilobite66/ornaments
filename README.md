# Oddments.

A static personal moodboard site. Free hosting on GitHub Pages.

## Adding / deleting entries
- **Add:** create a `.md` file in `entries/<art|music|film|books|photos|thoughts>/` (GitHub web UI: Add file, Create new file).
- **Delete:** delete the file. That's it.
- Header format (all optional except title):
```
---
title: My title
date: 2026-12-10
meta: Small label shown on the card
desc: One line shown on the card
tone: pink        # pink | blue | grey | dark (card background)
image: images/my-photo.jpg
album: Album name # photos only
---
Body text here. Blank line = new paragraph.
```
- Put images in `images/` (use compressed JPG/WebP, under ~500 KB).
- A GitHub Action rebuilds `entries.json` on every push. Locally: `node build.mjs`.

## Hosting
Repo Settings, Pages, deploy from branch `main` / root.

## Entry counter (Supabase, free)
1. Create a project at supabase.com, open SQL Editor, run:
```sql
create table counter (id int primary key, n bigint not null default 0);
insert into counter values (1, 0);
alter table counter enable row level security;
create policy "read" on counter for select using (true);
create function bump_entries() returns bigint language sql security definer as
$$ update counter set n = n + 1 where id = 1 returning n $$;
grant execute on function bump_entries() to anon;
```
2. Copy the Project URL and `anon` public key into `config.js`.
The anon key is safe to publish; visitors can only read the count or add 1 via the function. It counts once per browser session.
