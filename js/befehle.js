// Die /Befehle von Claude Code: Lektionen, Übersicht und Trainer. Stand der Befehle: code.claude.com/docs, Dezember 2026.
// Lektionsform wie in profi.js. Stufe 3, damit keine Niveau-Einstellung sie als „kann ich schon“ ausblendet.
const CMD_LESSONS = [
  ['/Befehle finden', '/Befehle aufrufen und nachschlagen', 'Im Chat / tippen;Liste durchsuchen;Befehl wählen;Enter', 'Ein /Befehl steht am Anfang deiner Nachricht. Alles danach gibst du ihm mit. Welche es gibt, hängt von Version und Oberfläche ab, deine Liste siehst du beim Tippen von /.',
    ['Wie beginnt ein Befehl?|Mit einem Schrägstrich am Anfang|Mit einer Raute|Mit drei Punkten|Zum Beispiel /help.', 'Was zeigt /help?|Hilfe und verfügbare Befehle|Deine Festplatte|Den Kontostand|Guter Startpunkt.', 'Was listet /skills auf?|Die verfügbaren Skills|Deine Passwörter|Alle Chats|Skills rufst du auch mit / auf.'], 'Tippe in Claude Code nur / und lies die Liste einmal durch.'],
  ['/clear, /compact, /context', 'den Kontext sauber halten', '/context: Was füllt den Speicher?;/compact: zusammenfassen;/clear: neu anfangen', 'Je voller der Kontext, desto teurer und ungenauer wird es. Neues Thema heißt /clear, langes selbes Thema heißt /compact.',
    ['Neues, unabhängiges Thema. Was passt?|/clear|/compact|/copy|Frischer, leerer Kontext.', 'Was macht /compact?|Fasst das Gespräch zusammen und schafft Platz|Löscht dein Projekt|Macht den PC schneller|Du kannst dazuschreiben, was wichtig ist.', 'Womit siehst du, was den Kontext belegt?|/context|/color|/exit|Zeigt die Verteilung.'], 'Schau bei einem langen Chat mit /context nach.'],
  ['/rewind, /resume, /branch', 'zurückspringen und alte Gespräche fortsetzen', '/rewind: zu früherem Stand;/resume: alten Chat öffnen;/branch: Abzweig probieren;/rename: benennen', 'Geht etwas schief, musst du nicht alles von Hand zurückbauen. /rewind springt zu einem Kontrollpunkt, für echte Sicherung nimm trotzdem Git.',
    ['Claude ist falsch abgebogen. Was hilft?|/rewind|/theme|/mobile|Zurück zu einem Kontrollpunkt.', 'Womit setzt du ein Gespräch von gestern fort?|/resume|/clear|/plan|Auch /continue genannt.', 'Wozu /branch?|Eine andere Richtung probieren, ohne die alte zu verlieren|Dateien löschen|Den Ton ändern|Das Gespräch wird abgezweigt.'], 'Benenne ein wichtiges Gespräch mit /rename.'],
  ['/plan und /goal', 'Aufgaben planen lassen und ein Ziel setzen', '/plan mit Beschreibung;Plan lesen;Freigeben;/goal: dranbleiben bis erfüllt', 'Mit /plan schreibt Claude erst den Plan, bevor es etwas ändert. Mit /goal nennst du eine Bedingung, und Claude arbeitet über mehrere Runden darauf hin.',
    ['Was bewirkt /plan?|Erst planen, dann ändern|Sofort alles umbauen|Den Rechner planen|Du prüfst vorher.', 'Wozu /goal?|Weiterarbeiten, bis eine Bedingung erfüllt ist|Ein Spiel starten|Den Chat löschen|Mit /goal clear hörst du auf.', 'Wann lohnt /plan am meisten?|Bei Änderungen an vielen Stellen|Bei einem Tippfehler|Bei einer Grußformel|Falsche Richtung früh erkennen.'], 'Lass dir eine Idee für diese App erst planen.'],
  ['/model, /effort, /usage', 'Modell, Denkaufwand und Verbrauch steuern', '/model: Modell wechseln;/effort: wie gründlich;/fast: schnellere Ausgabe;/usage: Verbrauch', 'Schweres braucht ein starkes Modell und mehr Aufwand, Kleinkram nicht. Das spart dein Limit.',
    ['Womit wechselst du das Modell?|/model|/memory|/diff|Gilt auch für neue Sitzungen.', 'Was stellt /effort ein?|Wie viel nachgedacht wird|Die Lautstärke|Die Schriftgröße|Mehr Aufwand kostet mehr.', 'Wo siehst du deine Limits?|/usage|/init|/branch|/cost ist ein anderer Name dafür.'], 'Schau mit /usage, wie viel du schon verbraucht hast.'],
  ['/init und /memory', 'Claude mein Projekt dauerhaft erklären', '/init: CLAUDE.md anlegen;Regeln prüfen;/memory: ansehen und ändern;Kurz halten', 'CLAUDE.md wird in jeder Sitzung mitgelesen. Hinein gehört, was Claude sonst falsch machen würde.',
    ['Was legt /init an?|Eine CLAUDE.md für das Projekt|Ein neues Windows|Ein Video|Als Startpunkt.', 'Womit bearbeitest du Gemerktes?|/memory|/usage|/exit|Dort liegen CLAUDE.md und Auto-Memory.', 'Was gehört in CLAUDE.md?|Befehle und Regeln, die sonst keiner errät|Passwörter|Ganze Bücher|Kurz wirkt besser.'], 'Lege in einem Projekt eine CLAUDE.md an und streiche Überflüssiges.'],
  ['/diff, /code-review, /verify', 'Ergebnisse prüfen lassen', '/diff: Änderungen ansehen;/code-review: Fehler suchen;/simplify: aufräumen;/verify: in der App testen', 'Nicht der Behauptung glauben, sondern prüfen. /security-review sucht zusätzlich nach Sicherheitslücken.',
    ['Womit siehst du, was geändert wurde?|/diff|/clear|/theme|Zeile für Zeile.', 'Was sucht /code-review?|Fehler in deinen Änderungen|Neue Handys|Musik|Mit --fix auch gleich beheben.', 'Was macht /simplify?|Code aufräumen und Änderungen anwenden|Alles löschen|Das Fenster verkleinern|Fehlersuche ist /code-review.'], 'Lass /code-review über eine kleine Änderung laufen.'],
  ['/btw, /tasks, /loop, /schedule', 'nebenbei fragen und Aufgaben laufen lassen', '/btw: kurze Zwischenfrage;/tasks: laufende Arbeit;/loop: regelmäßig wiederholen;/schedule: später in der Cloud', 'So unterbrichst du die Arbeit nicht. /loop läuft nur, solange die Sitzung offen ist, /schedule läuft in der Cloud.',
    ['Kurze Frage, ohne den Verlauf zu füllen?|/btw|/init|/export|Kommt nicht in die Historie.', 'Alle 5 Minuten etwas prüfen, Sitzung bleibt offen?|/loop|/rename|/copy|Abstand davor schreiben, etwa 5m.', 'Was läuft weiter, wenn dein PC aus ist?|Eine Aufgabe aus /schedule|Ein /loop|Gar nichts geht je|Sie läuft in der Cloud.'], 'Stell mit /btw eine Frage, während Claude arbeitet.'],
  ['/plugin, /mcp, /permissions', 'Claude erweitern und Rechte steuern', '/plugin: Pakete verwalten;/mcp: Dienste verbinden;/permissions: erlauben oder sperren;Sparsam vergeben', 'Erweiterungen handeln in deinem Namen. Installiere nur, was du brauchst und wem du vertraust.',
    ['Womit verwaltest du MCP-Verbindungen?|/mcp|/diff|/btw|Verbinden, abschalten, anmelden.', 'Wo legst du fest, was ohne Nachfrage darf?|/permissions|/color|/recap|Erlauben, fragen, verbieten.', 'Worauf achtest du bei Plugins?|Woher sie kommen und was sie dürfen|Auf die Farbe|Auf nichts|Sie laufen mit deinen Rechten.'], 'Räume eine Verbindung weg, die du nicht nutzt.'],
  ['Eigene /Befehle bauen', 'mir eigene /Befehle als Skill bauen', 'Ordner .claude/skills/name;Datei SKILL.md;Beschreibung und Schritte;Aufruf mit /name', 'Ein eigener Befehl ist eine gespeicherte Anleitung. In deinem Benutzerordner gilt er überall, im Projektordner nur dort. $ARGUMENTS steht für das, was du hinter den Befehl schreibst.',
    ['Welche Datei braucht ein Skill?|SKILL.md|start.exe|index.html|In einem eigenen Ordner.', 'Wofür steht $ARGUMENTS?|Für den Text hinter dem Befehl|Für dein Passwort|Für den Dateinamen|So wird der Befehl flexibel wie ein Formular.', 'Wo liegt ein Skill, der in allen Projekten gilt?|~/.claude/skills|Auf dem Desktop|Im Papierkorb|Projekt-Skills liegen unter .claude/skills im Projekt.'], 'Baue dir einen Befehl /erklaer, der ein Thema einfach erklärt.'],
];
P('claude', 3, CMD_LESSONS);
const CMD_TITLES = new Set(CMD_LESSONS.map(l => l[0]));

const COMMANDS = [
  ['/help', 'Hilfe und Befehlsliste'], ['/clear', 'Neues Gespräch mit leerem Kontext'], ['/compact', 'Gespräch zusammenfassen, Platz schaffen'],
  ['/context', 'Zeigen, was den Kontext belegt'], ['/rewind', 'Zu einem früheren Kontrollpunkt zurück'], ['/resume', 'Früheres Gespräch fortsetzen'],
  ['/branch', 'Gespräch abzweigen'], ['/rename', 'Sitzung umbenennen'], ['/plan', 'Erst planen, dann umsetzen'], ['/goal', 'Arbeiten, bis ein Ziel erfüllt ist'],
  ['/model', 'Modell wechseln'], ['/effort', 'Denkaufwand einstellen'], ['/fast', 'Schnellen Modus an oder aus'], ['/usage', 'Verbrauch und Limits'],
  ['/init', 'CLAUDE.md für das Projekt anlegen'], ['/memory', 'Gemerktes ansehen und ändern'], ['/diff', 'Änderungen ansehen'],
  ['/code-review', 'Änderungen auf Fehler prüfen'], ['/simplify', 'Code aufräumen'], ['/security-review', 'Sicherheitslücken suchen'],
  ['/verify', 'Änderung in der laufenden App bestätigen'], ['/btw', 'Zwischenfrage ohne Verlauf'], ['/tasks', 'Hintergrundarbeit verwalten'],
  ['/loop', 'Auftrag regelmäßig wiederholen'], ['/schedule', 'Aufgabe zeitgesteuert in der Cloud'], ['/plugin', 'Plugins verwalten'],
  ['/mcp', 'MCP-Verbindungen verwalten'], ['/permissions', 'Rechte für Werkzeuge regeln'], ['/skills', 'Skills auflisten'],
  ['/export', 'Gespräch als Text speichern'], ['/copy', 'Letzte Antwort kopieren'], ['/deep-research', 'Gründliche Web-Recherche mit Quellen'],
  ['/doctor', 'Einrichtung auf Probleme prüfen'],
];

function viewCommands() {
  const lessons = WORLDS.find(w => w.id === 'claude').lessons.filter(l => CMD_TITLES.has(l.title));
  $view.innerHTML = `<p style="margin-top:8px"><a class="muted" href="#/welt/claude">← Claude</a></p><h1>⌨️ /Befehle</h1>
    <button class="btn orange" id="go">Befehle abfragen</button>
    <h2>Lektionen · ${lessons.filter(passed).length} von ${lessons.length}</h2>
    ${lessons.map(l => `<a class="card" href="#/lektion/${l.id}">${passed(l) ? '✓' : '○'} ${esc(l.title)}</a>`).join('')}
    <h2>Spickzettel</h2><div class="card">${COMMANDS.map(([c, text]) => `<p><strong>${c}</strong><br><span class="muted">${esc(text)}</span></p>`).join('')}</div>
    <p class="muted">Gilt für Claude Code. Nicht jeder Befehl gibt es in jeder Version und Oberfläche.</p>`;
  $('#go').onclick = runCommands;
}

function runCommands() {
  const rounds = shuffle(COMMANDS).slice(0, 8);
  let index = 0, right = 0;
  const step = () => {
    window.scrollTo(0, 0);
    if (index === rounds.length) {
      confetti();
      $view.innerHTML = `<div class="hero">${mascot()}<div class="bubble">${right} von ${rounds.length} Befehlen gewusst!</div></div>
        <button class="btn" id="again">Neue Runde</button><a class="btn ghost" href="#/befehle">Zurück</a>`;
      $('#again').onclick = runCommands;
      return;
    }
    const [cmd, meaning] = rounds[index];
    const wrong = shuffle(COMMANDS.filter(c => c[0] !== cmd)).slice(0, 2).map(c => c[0]);
    ask(head(index, rounds.length, null), [`Welcher Befehl passt: ${meaning}?`, [cmd, ...wrong], `${cmd}: ${meaning}`], (ok, why) => {
      if (ok) right++;
      index++;
      feedback(ok, why, step);
    });
  };
  step();
}
