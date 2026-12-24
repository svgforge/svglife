# 🎨 Regenerative SVG Art Generator

Ein interaktiver Generator für generative SVG-Kunst mit 5 verschiedenen Modi.

![SVG Art](https://img.shields.io/badge/SVG-Art-6c63ff)
![React](https://img.shields.io/badge/React-18-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)

## ✨ Features

- **5 Kunst-Modi:**
  - 🌊 Flow Fields - Animiertes Strömungsfeld
  - 🔮 Mandalas - Symmetrische Kompositionen
  - 🌿 L-Systeme - Fraktale Bäume
  - ✨ Partikel - Schwarm-Simulation
  - ◎ Kreise - Generative Kreis-Muster

- **Einstellbarer Dialog** (Taste `P`):
  - 6 Farbpaletten (Ozean, Sonnenuntergang, Wald, Neon, Pastell, Monochrom)
  - 3 Hintergrund-Styles (Dunkel, Hell, Transparent)
  - Slider für Anzahl, Geschwindigkeit, Deckkraft
  - SVG-Export Funktion

## 🚀 Lokal starten

```bash
npm install
npm run dev
```

Öffne [http://localhost:3000](http://localhost:3000)

## 📦 Build

```bash
npm run build
```

## 🌐 Auf GitHub veröffentlichen

### Schritt 1: Repository auf GitHub erstellen

1. Gehe zu [github.com/new](https://github.com/new)
2. Erstelle ein neues Repository (z.B. `svg-art-generator`)
3. **NICHT** "Initialize with README" anhaken

### Schritt 2: Repository-Namen anpassen

Öffne `vite.config.js` und ändere Zeile 8:

```javascript
const repositoryName = 'DEIN-REPO-NAME'; // <-- Hier deinen Repo-Namen eintragen
```

### Schritt 3: Git initialisieren und pushen

```bash
git init
git add .
git commit -m "Initial commit: SVG Art Generator"
git branch -M main
git remote add origin https://github.com/DEIN-USERNAME/DEIN-REPO-NAME.git
git push -u origin main
```

### Schritt 4: GitHub Pages aktivieren

1. Gehe zu deinem Repository auf GitHub
2. **Settings** → **Pages**
3. Unter "Source" wähle: **GitHub Actions**
4. Der Workflow wird automatisch bei jedem Push ausgeführt

### Schritt 5: Seite aufrufen

Nach 1-2 Minuten ist deine Seite verfügbar unter:
```
https://DEIN-USERNAME.github.io/DEIN-REPO-NAME/
```

## 🛠️ Technologie

- React 18
- TypeScript
- Vite
- Tailwind CSS
- Pure SVG (kein Canvas)

## 📝 Lizenz

MIT
