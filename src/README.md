# Sorgenti del Desk

- `clima-uk-desk.template.html` — template dell'app (HTML+CSS+JS in un file). Segnaposto: `__LOGO__`, `__CLIM__`, `__WIN__`.
- `build.py` — genera `../index.html` dal template, inietta logo e dati clima, aggiunge login Supabase, shim database, sezione Utenti.
- `stats/` — dati Met Office (estate/inverno) e sorgenti dei blocchi JS/CSS delle sezioni Estate, Inverno, Costi, Copertura.
- `test/run.js` — test offline con Playwright e Supabase finto (`fake_supabase.js`): login, elenco, to-do, utenti, mappa. Richiede `/home/claude/export` con i JSON dei record (facoltativo: senza, i dati risultano vuoti).

## Ciclo di modifica
1. Modifica `clima-uk-desk.template.html` (UI/logica) o `build.py` (login, shim, utenti).
2. `cd src && python3 build.py` → rigenera `../index.html`.
3. Controlla la sintassi: estrai gli `<script>` e `node --check`.
4. `git commit` + `git push origin main` → GitHub Pages pubblica in 1-2 minuti su https://climadirect.wearekosmos.it

## Database
Supabase progetto `climadirect-desk` (id `tbtykorzuhivqxtnomci`, eu-west-2). Tabella `public.docs (collection,id,data jsonb)`.
Schema, RLS e funzioni: vedi migrazioni nel pannello Supabase (`init_desk_schema`, `harden_functions_and_grants`).
Nuova collezione = aggiungi la sezione in `SECTIONS` nel template: la tabella è generica, nessuna migrazione necessaria.
Nuovo utente: sezione Utenti nel Desk (solo admin).
