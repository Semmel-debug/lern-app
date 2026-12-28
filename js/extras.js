// Farben, Mitmach-Übungen für die ersten beiden Welten, Shortcuts und Video-Clips.
WORLD_KI.color = '#6a5ae0';
WORLD_DAVINCI.color = '#f26b38';

const PLAY_EXTRA = {
  ki1: ['match', 'Was gehört wohin?', [['Läuft auf deinem PC', 'Lokale KI'], ['Läuft bei einer Firma', 'Cloud-KI'], ['Kostet pro Nutzung oder Abo', 'Oft bei Cloud']]],
  ki2: ['match', 'Ordne zu', [['GPU', 'rechnet'], ['VRAM', 'Speicher der Grafikkarte'], ['Festplatte', 'lagert Modelle']]],
  ki4: ['order', 'So startest du dein erstes Modell', ['Ollama installieren', 'Terminal öffnen', 'ollama run eingeben', 'Frage stellen']],
  ki8: ['order', 'So arbeitet RAG', ['Du fragst', 'Passende Stellen suchen', 'Stellen an die KI geben', 'Antwort lesen und prüfen']],
  dv1: ['match', 'Welche Seite wofür?', [['Color', 'Farbe'], ['Fairlight', 'Ton'], ['Fusion', 'Effekte'], ['Deliver', 'Export']]],
  dv2: ['order', 'Projektstart', ['Projekt anlegen', 'Bildrate einstellen', 'Clips importieren', 'Ersten Clip in die Timeline ziehen']],
  dv4: ['match', 'Taste und Wirkung', [['J', 'rückwärts'], ['K', 'Stopp'], ['L', 'vorwärts'], ['B', 'Klinge']]],
  dv8: ['order', 'Farbe in der richtigen Reihenfolge', ['Belichtung und Weißabgleich', 'Kontrast', 'Clips angleichen', 'Look']],
  dv9: ['order', 'So fließt das Bild in Fusion', ['MediaIn', 'Effekt-Node', 'MediaOut']],
};
for (const w of [WORLD_KI, WORLD_DAVINCI]) for (const l of w.lessons) if (PLAY_EXTRA[l.id]) l.play = PLAY_EXTRA[l.id];

const SHORTCUTS = [
  ['Leertaste', 'Abspielen / Pause'], ['J', 'Rückwärts abspielen'], ['K', 'Stopp'], ['L', 'Vorwärts abspielen'],
  ['A', 'Auswahl-Werkzeug'], ['B', 'Klinge'], ['Strg + B', 'Am Abspielkopf teilen'], ['Entf', 'Löschen, Lücke schließt'],
  ['Backspace', 'Löschen, Lücke bleibt'], ['Strg + Z', 'Rückgängig'], ['Strg + I', 'Material importieren'],
  ['Shift + Z', 'Ganze Timeline zeigen'], ['I', 'In-Punkt setzen'], ['O', 'Out-Punkt setzen'], ['M', 'Marker setzen'],
  ['N', 'Einrasten an/aus'], ['Strg + T', 'Standard-Übergang'], ['Shift + 4', 'Edit-Seite'], ['Shift + 6', 'Color-Seite'],
];

// Lektion-ID -> Video-Datei
const CLIPS = { dv1: 'clips/dv1.mp4', dv3: 'clips/dv3.mp4', dv7: 'clips/dv7.mp4', dv8: 'clips/dv8.mp4', dv9: 'clips/dv9.mp4' };
