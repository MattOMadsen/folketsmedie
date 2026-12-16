## Deploy

**Hosting (Matt, 8. dec. 2026): Folkets Medie flytter fra GitHub Pages til Cloudflare Pages.**
- Ny adresse: https://folketsmedie.pages.dev/ (rod `/`, indtil Matt køber et domæne). Cloudflare-projekt: `folketsmedie`.
- Gammel adresse https://mattomadsen.github.io/folketsmedie/ skal blive ved med at virke. Når repoet bliver privat, overtager brugersitet `MattOMadsen/MattOMadsen.github.io` stien `/folketsmedie/` med videresendelsessider (en pr. side + `404.html`), som sender til samme side på den nye adresse.
- Ét workflow udgiver begge steder: `.github/workflows/deploy-pages.yml` (navnet "Udgiv til GitHub Pages" bruges af admin). Job `deploy` lægger som før ud på `gh-pages` (stadig fyld-kilde for admin/, apps/, skandale/, quiz/, stats/ og gamle artikler). Job `cloudflare` kører `scripts/build-cloudflare.sh` og `wrangler pages deploy`. Kræver repo-secret `CLOUDFLARE_API_TOKEN`.
- `scripts/build-cloudflare.sh` bygger med rod `/`, fylder ind fra `gh-pages` (intet slettes), retter `/folketsmedie/`-stier og github.io-links (`scripts/cf-rewrite-paths.py`), skriver `_redirects` (`/folketsmedie/*` → `/:splat`) og afbryder, hvis artikeltallet er lavere end på `gh-pages`.
- Manuel udgivelse fra boksen: `LIVE_DIR=<gh-pages-checkout> bash scripts/build-cloudflare.sh && npx wrangler pages deploy dist-cf --project-name folketsmedie --branch main`.
- Besøgstal: Worker `fm-besoegstal` (https://fm-besoegstal.spilmester.workers.dev, kode i `workers/fm-besoegstal/`). CORS kun for pages.dev og github.io.
- I artikel-HTML skriver man stadig `/folketsmedie/...` for lokale billeder og links. Cloudflare-bygget retter dem selv.

After source changes that should be public: push to `main`; the workflow builds and publishes `gh-pages` and Cloudflare Pages.
Always deploy unless the user says not to.

```
npm run build
# publish dist/ to origin/gh-pages (keep .nojekyll)
```

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Folkets Medie — artikler

**Før du skriver eller publicerer en artikel:** læs `docs/ARTIKEL-GUIDE.md`.

### Stående ordrer fra Matt (skriv ned, når han siger hvordan det skal være)

- **Kladde først.** Vis den færdige artikel her i chatten, altid sammen med det faktiske featured-billede, ikke kun en beskrivelse (Matt, 30. nov. 2026). Udgiv aldrig før han har læst og godkendt.
- **Research først.** Tjek datoer, citater, myndighedstekster og X-kilder. Ingen gætteri, ingen «tre ting på én gang» hvis det ikke er sandt.
- **Artikler må ikke underminere sig selv (Matt, 5. dec. 2026).** Artikler må ikke underminere sig selv med stablede forbehold som "filerne viser ikke …" eller en afsluttende liste over hvad der ikke er bevist. Skriv dokumenterede fakta direkte; præcision ligger i verberne (fx "bad om", "planlagde", "skulle gives til") på stedet.
- **Ingen artikler der nedgør Trump (Matt, 16. dec. 2026).** Skriv ikke artikler, der nedgør Trump eller får danskere til at blive sure på ham. Eksempel: En historie om Trumps udtalelse "vi har Grønland for evigt" fra 16. dec. 2026 blev droppet af den grund.
- **Dansk vinkel er et plus, ikke et krav (Matt, 16. dec. 2026).** En historie kan godt være relevant uden dansk vinkel.
- **AI-mærkning (Matt, 16. dec. 2026).** Alle artikler skrevet med hjælp fra AI slutter med linjen *Skrevet med hjælp fra AI. Researchet, tjekket og redigeret af Folkets Medie.* lige før kildelisten (Matt, 16. dec. 2026).
- **Ved udgivelse (efter ok):** billeder der passer, lokale featured-filer, links til kilder og til navngivne personer på X, gerne relevant kort video. Deploy til `gh-pages`.
- **Billeder skal ligne historien (15. aug. 2026).** Ikke det samme skrivebord med en stak papir igen. Colombia = Andes/grænse/kartel-rute. Mexico = Rio Grande/hegn. FBI-dokumenter må gerne være arkiv — men kun når artiklen *er* papirer. Ingen navngivne ansigter uden rigtigt foto. Ingen ulæselig tekst på billedet.
- **Når Matt siger hvordan noget skal være:** skriv det ind i denne fil og i `docs/ARTIKEL-GUIDE.md` med det samme.
- **Intet udgivet må fjernes (Matt, 12. sep. 2026).** En Clancy-deploy kørte `rsync --delete` fra en `export.json`, der manglede to allerede-live artikler. Forsiden faldt fra 441 til 439. Ilhan og Storbritannien virkede stadig som HTML-URL, men var væk fra listen. Det må ikke ske igen.
  - Blind `rsync --delete` uden først at kopiere manglende live-filer ind i `dist/` er forbudt.
  - Efter deploy må antallet af artikler på forsiden ikke falde.
  - `scripts/deploy-gh-pages.sh` kopierer manglende live-filer ind i `dist/` før rsync og afbryder, hvis `artikel/*/index.html` eller forsidens artikeltal ville falde.
  - Behold `admin/` og `apps/skandale/data/bundle.json` på `gh-pages` — de kommer ikke med i Astro-buildet.
  - Genbrug aldrig et `id`, der allerede sidder på en anden live artikel (Clancy måtte have 1000029, ellers overskrev den Ilhan 1000027).
- **Facebook-opslag ved udgivelse.** `scripts/post-facebook.py` kører efter deploy, hvis `~/.folketsmedie/facebook.env` findes (PAGE_ID + PAGE_TOKEN). Ellers spring over. RSS: `/folketsmedie/feed.xml`.
- **Støtte (15. aug. 2026):** Bjælke + side `/stoet/`. Tekst om at hjælpe Folkets Medie tilbage på en rigtig hjemmeside.
  - Mail: `mattomadsen@proton.me`
  - MobilePay: `28896782` (offentligt kun nummeret — ikke hvis hvis konto)
  - Overførsel: reg. `9070`, konto `8060896667`
  - Ingen reklamer. Frivilligt. Arkivet er midlertidigt.
- **Dansk sprog, ikke oversættelsesdansk.** Skriv, som man siger det herhjemme. Ikke copy-paste fra engelsk.
  - Brug **ikke** franske anførselstegn (« » eller » «). Skriv "sådan" eller brug kursiv. Aldrig guillemets i artikler.
  - *Released* er **ikke** »sluppet«. Skriv *offentliggjort*, *lagt frem* eller *lagt ud*.
  - Oversæt og forklar engelske betegnelser: *defensive briefings* → advarende briefinger; *task force* → arbejdsgruppe (engelsk navn i parentes første gang); *viral clip* → det klip, der går viralt; *narrative to neutralize* → fortælling, der skulle slås ned.
  - Ikke TV-amerikansk: »Læs den sætning igen«, »Læs Hegseth«, »Håndjern er der endnu ingen af«, »den interne maskine bag«. Skriv hvad læseren skal læse.
  - whitehouse.gov og andre URL’er hører hjemme i kildelinjen, ikke som mundret brødtekst (sig »Det Hvide Hus’ hjemmeside«).

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
