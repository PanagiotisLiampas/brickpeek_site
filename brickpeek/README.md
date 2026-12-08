# BrickPeek – brickpeek.eu

Static single-page site (HTML/CSS/JS) για GitHub Pages. Δεν χρειάζεται build.

## Τοπική προβολή στο WebStorm

Άνοιξε το `index.html` και πάτα το εικονίδιο του browser (built-in server).
Μην το ανοίξεις με διπλό κλικ από τον explorer: το `fetch()` του `data/youtube.json` δεν δουλεύει από `file://`.

## Δομή

```
index.html                 σελίδα
css/style.css              στυλ (χρώματα στις μεταβλητές στην αρχή)
js/main.js                 μενού, κουκίδες, scroll εφέ, φόρτωση βίντεο
data/youtube.json          τα τελευταία βίντεο (γράφεται αυτόματα)
assets/themes/             οι φωτογραφίες των polaroid
data/config.json           channelId και πόσα βίντεο κρατάει
scripts/update-videos.mjs  διαβάζει το RSS του καναλιού
.github/workflows/update-feeds.yml   τρέχει κάθε 30 λεπτά
CNAME                      brickpeek.eu
```

## Ενημέρωση βίντεο από το WebStorm (χωρίς να περιμένεις το GitHub)

Στο terminal του WebStorm (χρειάζεται Node 20+):

```
npm run update
```

Διαβάζει το RSS του καναλιού και ξαναγράφει το `data/youtube.json`. Κάνε refresh στον browser.

## Ανέβασμα στο GitHub Pages

1. Φτιάξε repo, ανέβασε όλα τα αρχεία (και τα κρυφά: `.github`, `.nojekyll`).
2. Settings → Pages → Source: *Deploy from a branch* → `main` / `/ (root)`.
3. Settings → Pages → Custom domain: `brickpeek.eu` → τσέκαρε *Enforce HTTPS* όταν γίνει διαθέσιμο.
4. DNS στον πάροχο του domain:
   - 4 εγγραφές **A** για το `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - 1 εγγραφή **CNAME** για το `www` → `<το-username-σου>.github.io`
5. Settings → Actions → General → Workflow permissions → *Read and write permissions*.
6. Actions → *Update latest videos* → **Run workflow**, για να μπουν αμέσως τα πραγματικά βίντεο.

## Πώς ενημερώνεται το νεότερο βίντεο

Το Action διαβάζει το επίσημο RSS του καναλιού κάθε 30 λεπτά (τα Shorts αγνοούνται),
κρατά τα 5 νεότερα και κάνει commit μόνο αν άλλαξε κάτι. Το νεότερο πάει στην αρχική οθόνη
και τα επόμενα 4 στα "Recent uploads". Το GitHub μπορεί να καθυστερήσει λίγο τα scheduled runs.
Αν το repo μείνει 60 μέρες χωρίς καμία δραστηριότητα, το GitHub απενεργοποιεί τα scheduled workflows:
ενεργοποίησέ το ξανά από το tab Actions.

## Ρυθμίσεις στο js/main.js

`GAP`, `REACH`, `RISE`, `FALL` στην ενότητα "Interactive dots": απόσταση κουκίδων, ακτίνα φωτισμού,
ταχύτητα που ανάβουν και ταχύτητα που σβήνουν.

## Playlists των θεμάτων

Τα 4 polaroid είναι στο `index.html` (section `#topics`). Κάθε κουμπί έχει `data-playlist="<ID>"`,
δηλαδή το κομμάτι μετά το `list=` του link της playlist. Για να αλλάξεις φωτογραφία, αντικατάστησε το
αρχείο στο `assets/themes/` (τετράγωνο, ~720×720).
