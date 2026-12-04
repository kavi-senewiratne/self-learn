#!/usr/bin/env node
/* Tauscht die Snapshot-Datei einer bestehenden Syflo-HTML-Quelle gegen eine neue Fassung aus,
   ohne die Quelle neu anzulegen: Markierungen (Zitat-Anker in html_highlights) bleiben erhalten,
   solange die markierten Sätze im neuen Text noch stehen. Chunks baut Syflo beim nächsten Retrieval
   selbst neu (ensureSourceChunks vergleicht den Text-Hash).
   Aufruf: node tools/syflo_swap.js <quellen-id> <neue.html> [<quellen-id> <neue.html> ...]  */
const fs = require('fs'), path = require('path');
const BACKEND = path.join(process.env.HOME, 'syflo', 'backend');
const Database = require(path.join(BACKEND, 'node_modules', 'better-sqlite3'));
const { extractSections } = require(path.join(BACKEND, 'html-source'));
const { freezeResources } = require(path.join(BACKEND, 'html-freeze'));
const db = new Database(path.join(process.env.HOME, '.syflo', 'syflo.db'), { timeout: 5000 });
const args = process.argv.slice(2);
if (!args.length || args.length % 2) { console.error('Aufruf: syflo_swap.js <id> <datei> [...]'); process.exit(2); }
(async () => {
  for (let i = 0; i < args.length; i += 2) {
    const id = args[i], file = args[i + 1];
    const row = db.prepare('SELECT * FROM html_sources WHERE id = ?').get(id);
    if (!row) { console.error('Quelle unbekannt:', id); process.exit(1); }
    const html = fs.readFileSync(file, 'utf8');
    const { html: frozen, unfrozen } = await freezeResources(html, {});
    const { title, text, sections } = await extractSections(frozen);
    const marks = db.prepare('SELECT anchor_json FROM html_highlights WHERE html_source_id = ?').all(id);
    const lost = marks.filter(m => !text.includes(JSON.parse(m.anchor_json).exact));
    if (lost.length) { console.error(`${row.title}: ${lost.length} Markierung(en) fehlen im neuen Text, Abbruch.`); lost.forEach(m => console.error('  ', JSON.parse(m.anchor_json).exact.slice(0, 80))); process.exit(1); }
    const bak = row.html_path + '.bak-' + new Date().toISOString().replace(/[:.]/g, '-');
    fs.copyFileSync(row.html_path, bak);
    fs.writeFileSync(row.html_path, frozen);
    db.prepare('UPDATE html_sources SET extracted_text = ?, sections_json = ?, unfrozen_json = ? WHERE id = ?')
      .run(text, JSON.stringify(sections), JSON.stringify(unfrozen), id);
    console.log(`${row.title}: ersetzt (${(frozen.length / 1e6).toFixed(2)} MB, ${sections.length} Abschnitte, ${marks.length} Markierungen gefunden, Sicherung ${path.basename(bak)})`);
  }
})();
