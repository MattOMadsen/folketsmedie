# FM Admin

Admin ligger på [/folketsmedie/admin/](https://mattomadsen.github.io/folketsmedie/admin/). Den kan lægges på telefonens hjemmeskærm som appen «FM Admin».

## Log ind

Brug en GitHub-nøgle til din egen bruger med ret til at skrive i repoet `MattOMadsen/folketsmedie` og læse Actions.

- Classic token: retten `repo` er nok.
- Fine-grained token: Contents (read and write) og Actions (read).

Nøglen gemmes kun i browseren. Del den ikke, og læg den ikke i koden.

## Udgivelse

«Udgiv» og «Gem billede» skriver til `data/manual.json` og billeder på grenen `main`. En GitHub Action bygger sitet og lægger det på `gh-pages`, hvis antallet af artikler ikke falder, og hvis admin, Skandale, Skattejægeren, quiz og `.nojekyll` stadig er der. Kladder kommer ikke på sitet. Admin viser, når byggeriet kører, og når ændringen er live.

## App på Fairphone (/e/OS)

1. Åbn [admin](https://mattomadsen.github.io/folketsmedie/admin/) i browseren.
2. Åbn menuen øverst til højre og vælg Føj til hjemmeskærm.
3. Åbn appen «FM Admin» fra hjemmeskærmen og log ind.
