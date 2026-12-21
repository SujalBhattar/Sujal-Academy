# Sujal Academy

**Learn. Understand. Create.**

Sujal Academy is a computers and programming learning website built to make technical concepts approachable through explanations, practice, and hands-on coding.

## What it includes

- A main landing page introducing the learning approach and available subjects.
- Course sections covering **Python, C, HTML, and Java**.
- A Learning Hub with short interactive lessons and coding examples.
- An in-browser Code Lab/compiler experience.
- A student portal interface and account-related flows.
- Responsive layouts, custom visual styling, and interactive page effects.

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Main website and course overview |
| `style.css` | Main site styling |
| `script.js` | Main page interactions |
| `learn.html`, `learn.css`, `learn.js` | Learning Hub |
| `compiler.html` | Interactive coding / compiler page |
| `portal.html`, `portal.css`, `portal.js` | Student portal interface |
| `auth.js` | Authentication-related client logic |
| `world.css`, `world.js`, `portal-bg.js` | Background visual effects |
| `portal-setup.sql` | Portal database setup SQL |

## Live website

Visit **[sujal-academy.vercel.app](https://sujal-academy.vercel.app/)**.

## Development

This is a static HTML, CSS, and JavaScript project. Open the folder in VS Code and use a local HTTP server such as VS Code Live Server or:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## Important notes

- Some portal features may depend on their configured backend and database services.
- Do not commit private credentials, service-role keys, or production secrets.
- Verify account and portal flows in the deployed environment before relying on them.

---

Built by [Sujal Bhattar](https://github.com/SujalBhattar).
