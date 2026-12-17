# Al Mojahid Afridi · academic website

This folder is a complete website for GitHub Pages. GitHub builds it for free,
and every word on it can be changed from your web browser: no software to
install, no code to write.

- [1. Put it online (once, about 10 minutes)](#1-put-it-online-once-about-10-minutes)
- [2. Edit anything from your browser](#2-edit-anything-from-your-browser)
- [3. Copy-and-paste templates](#3-copy-and-paste-templates)
- [4. If something goes wrong](#4-if-something-goes-wrong)
- [5. Optional extras](#5-optional-extras)

---

## 1. Put it online (once, about 10 minutes)

1. **Create a GitHub account** at <https://github.com/signup> (free).
   Choose your username carefully: your site's address will be
   `https://USERNAME.github.io`. Something like `almojahidafridi` works well.
2. **Create the repository.** Click **+** (top right) → **New repository**.
   - Repository name: exactly `USERNAME.github.io` (your own username).
   - Choose **Public**.
   - Leave "Add a README file" unticked.
   - Click **Create repository**.
3. **Upload the site.** On the new, empty repository page, click the link
   **uploading an existing file**.
   - Unzip the download on your computer and open the folder.
   - Select **everything inside it** (all files and all folders, including the
     ones whose names start with `_`) and drag them onto the GitHub page.
     `index.md` must end up at the top level, not inside another folder.
   - Wait until every file is listed, then click **Commit changes**.
   - If your browser won't let you drop folders, use Chrome or Edge.
4. **Turn on the website.** Open **Settings** → **Pages**. Under
   "Build and deployment", set **Source** to *Deploy from a branch*, choose
   the branch **main** and the folder **/ (root)**, then click **Save**.
5. **Wait 1–2 minutes**, then open `https://USERNAME.github.io`.
   The **Actions** tab shows the progress: a green check means it is live.

> Your site rebuilds itself every time you change a file. Changes appear
> about a minute later. If you don't see them, refresh the page with
> Ctrl+Shift+R (Cmd+Shift+R on a Mac).

---

## 2. Edit anything from your browser

To change a file: open it on GitHub, click the **pencil icon** (Edit this
file), make your change, then click **Commit changes** (twice: once on the
page, once in the box that appears).

| What you want to change | File to edit |
|---|---|
| Name, email, profile links (Google Scholar, ORCID, LinkedIn…), colours, the menu | `_config.yml` |
| Home page: tagline, About text, key facts, research interests, figure caption | `index.md` |
| News on the home page | `_data/news.yml` (add new items at the **top**) |
| Publications, talks and posters | `_data/publications.yml` |
| Research page | `research.md` |
| Teaching, outreach, memberships and awards | `_data/teaching.yml` |
| CV page timeline | `cv.md` |
| Notes (your blog) | the `_notes` folder, one file per note |

**Your CV (PDF).** Open the folder `assets/files` → **Add file** →
**Upload files** → drop your new PDF **named exactly `Afridi_CV.pdf`** →
**Commit changes**. It replaces the old one, and the CV page and every
"Download CV" button use it automatically.

**Your photo.** Prepare a portrait-shaped photo (about 800 × 1000 pixels) and
name it **`portrait.jpg`**. Open the folder `assets/img` → **Add file** →
**Upload files** → drop it → **Commit changes**. It replaces the "AMA" initials
on the home page.

**Colours.** In `_config.yml`, change the two codes under `colors:`. The
whole site, including the network figure, follows. Navy `"#1F3A5F"` with
`"#D9A441"` and burgundy `"#6B1E3A"` with `"#C9A04A"` both work well.

---

## 3. Copy-and-paste templates

Keep the spaces at the start of each line exactly as shown; they matter.

### A news item (`_data/news.yml`, at the top of the list)

```yaml
- date: Jan 2027
  text: >-
    Gave a talk on weak-bond networks at the APS March Meeting.
    Links work like this: [APS](https://www.aps.org).
```

### A journal article (`_data/publications.yml`)

```yaml
- type: journal
  title: "Title of the paper, in quotes"
  authors: ["A. M. Afridi", "J. E. Medvedeva"]
  journal: "Physical Review Materials"
  volume: 11
  article: "045601"
  year: 2027
  doi: "10.1103/xxxx"
  selected: true          # also show it on the home page
```

While a paper is under review, leave out `journal`, `volume`, `article` and
`doi`, and add a line `status: "Under review"` instead.

### A talk or poster (`_data/publications.yml`)

```yaml
- type: presentation
  kind: "Talk"            # or "Poster"
  title: "Title of the talk"
  authors: ["A. M. Afridi", "J. E. Medvedeva"]
  event: "APS March Meeting 2027"
  place: "Denver, CO, USA"
  date: "March 2027"
  year: 2027
```

The **BibTeX** button under each entry is created from these fields
automatically. Your name (set as `citation_name` in `_config.yml`) is always
printed in bold.

### A note (blog post)

In the `_notes` folder, click **Add file** → **Create new file**, name it
something like `band-gaps-with-mbj.md`, and start it like this:

```markdown
---
title: Band gaps with the mBJ potential in WIEN2k
topic: WIEN2k
summary: One sentence that appears in the list of notes.
math: true
---

Write the note in Markdown here. Headings that start with ## appear in
the left margin.

Equations work when `math: true` is set: $$E_g = E_{\mathrm{CBM}} - E_{\mathrm{VBM}}$$
on its own line, or inline like $$m^* = \hbar^2 / (d^2E/dk^2)$$.
```

New notes without an `order` appear at the top of the list. The three notes
already there link to your earlier Google Site; to move one here, paste its
text below its second `---` line and delete its `external_url:` line.

### A section on the Teaching & Outreach page (`_data/teaching.yml`)

```yaml
- heading: Invited talks
  items:
    - date: "2027"
      title: Guest lecture, Introduction to DFT
      where: Jashore University of Science and Technology
```

---

## 4. If something goes wrong

- **The site didn't update.** Open the **Actions** tab. A red ✗ means GitHub
  couldn't build the site, almost always because of a small typing slip in a
  `.yml` file. Click the red run to see which file and line, then fix it.
- **Common slips in `.yml` files:** a missing space after a colon
  (`title:Text` should be `title: Text`), different indentation from the
  lines around it, or a title containing a colon without "quotes" around it.
- **Undo a change.** Open the file, click **History**, open the last good
  version, copy its text, and paste it back with the pencil icon.
- **A page shows the wrong layout** after you renamed a file: keep the names
  `index.md`, `research.md`, `publications.md`, `cv.md`, `teaching.md` and
  `notes.md` as they are.

---

## 5. Optional extras

- **Tell people where it is.** Put `https://USERNAME.github.io` on your CV,
  your email signature, ORCID, Google Scholar and LinkedIn. Search engines
  find the site through those links; it also includes a sitemap and a preview
  image for when someone shares it.
- **Your own domain** (for example `almojahidafridi.com`): buy it from any
  registrar, then follow GitHub's guide at
  <https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site>.
- **Add a page:** create `talks.md` (or any name) starting with
  `---`, `title: Talks`, `intro: One sentence.`, `---`, write it in Markdown,
  and add it to `navigation:` in `_config.yml`.
- **Dark mode** is built in: the site follows each visitor's system setting,
  and the moon/sun button in the menu switches it.

### What's in this folder

```
_config.yml            settings: name, links, colours, menu
index.md               home page
research.md            research page
publications.md        publications page (the list is in _data)
cv.md                  CV page
teaching.md            teaching & outreach page (the list is in _data)
notes.md               list of notes
_data/                 news, publications, teaching lists
_notes/                one Markdown file per note
assets/files/          your CV PDF
assets/img/            photo, figures, icons, the link-preview image
assets/css, assets/js  design and the interactive figure (no need to edit)
_layouts, _includes    page templates (no need to edit)
```

Built with [Jekyll](https://jekyllrb.com), the engine GitHub Pages runs.
Fonts: Newsreader and Hanken Grotesk, from Google Fonts.

                        
