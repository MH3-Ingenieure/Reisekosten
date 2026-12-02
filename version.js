// Version der App – bei jeder Änderung hier, in CHANGELOG.md und in sw.js (CACHE) mitziehen
const APP_VERSION = '0.5.9';
const APP_CHANGES = [
  {
    v: '0.5.9', d: '02.12.2026', items: [
      'Die Kostenstelle eines Belegs wird ins Hauptblatt übernommen, wenn dort noch keine steht oder alle Positionen gemeinsam gewechselt sind'
    ]
  },
  {
    v: '0.5.8', d: '23.11.2026', items: [
      'PDF-Export: Deckblatt und alle Belege in einem Dokument – PDF-Belege (z. B. Rechnungen per Mail) mit ihren Originalseiten, Fotos als eigene Seite, in der Reihenfolge der Positionen, mit durchgehender Seitenzählung'
    ]
  },
  {
    v: '0.5.7', d: '04.11.2026', items: [
      'Projekt / Kostenstelle ist jetzt eine echte Auswahlliste mit Nummer und Bezeichnung; ein alter Wert außerhalb der Liste bleibt sichtbar und lässt sich umstellen',
      'Verwaltung: Beim Eintragen von Personen schlägt die App beim Tippen Kolleginnen und Kollegen aus dem Firmenverzeichnis vor'
    ]
  },
  {
    v: '0.5.6', d: '04.11.2026', items: [
      'Wird oben die Kostenstelle geändert, wechseln die Positionen mit, die noch die bisherige Kostenstelle tragen; abweichend gesetzte Projekte bleiben'
    ]
  },
  {
    v: '0.5.5', d: '04.11.2026', items: [
      'Behoben: Der Knopf „Anmelden“ oben rechts tat nichts, wenn die Anmeldung im Browser abgelaufen war – er startet jetzt die Anmeldung',
      'Statt „Diese Abrechnung gibt es nicht“ erscheint bei abgelaufener Anmeldung der Hinweis, sich anzumelden'
    ]
  },
  {
    v: '0.5.4', d: '03.11.2026', items: [
      'Link „In Teams öffnen“ aus der Benachrichtigung öffnet die Abrechnung direkt in der Teams-App',
      'Prüfung und Freigabe werden nur noch über Teams benachrichtigt, nicht mehr zusätzlich per Mail; der Ersteller erhält weiter beides'
    ]
  },
  {
    v: '0.5.3', d: '02.11.2026', items: [
      'Bewirtung: Der Anlass wird in „Wofür?“ bzw. den Reisezweck übernommen, solange dort nichts anderes steht; umgekehrt wird der Anlass mit „Wofür?“ vorbelegt'
    ]
  },
  {
    v: '0.5.2', d: '30.10.2026', items: [
      'Mehrere Belege auf einmal (z. B. 10 Monatsrechnungen eines Abos): Knopf „Mehrere Belege“ oder mehrere Dateien auf die Abrechnung ziehen – je Beleg eine eigene Position mit Betrag, Datum und Umsatzsteuer aus der Belegerkennung, nach Datum sortiert',
      'So angelegte Positionen sind als „bitte prüfen“ markiert, bis sie einmal geöffnet und gespeichert wurden'
    ]
  },
  {
    v: '0.5.1', d: '30.10.2026', items: [
      'Behoben: Meldung „Das Element ist nicht vorhanden“ blieb, wenn Aufträge in SharePoint gelöscht wurden – die App vergisst solche Aufträge jetzt',
      'Belegerkennung: Datumsangaben („29.10.2026“) werden nicht mehr als Betrag gelesen; „Quittungsbetrag“ als Endbetrag; Park-Apps (z. B. Peuka, EasyPark) als Parken',
      'Belege mit Anteilen zu 0 % und 19 % (z. B. Parkentgelt + Gebühr) werden automatisch aufgeteilt'
    ]
  },
  {
    v: '0.5.0', d: '30.10.2026', items: [
      'Projekte mit Bezeichnung: bei der Auswahl stehen Nummer und Bezeichnung, unter dem Feld die Bezeichnung des gewählten Projekts; auch in Prüfung und PDF',
      'Position verschieben: Position mit Belegen in eine andere offene Abrechnung oder in eine neue Auslage/Reise übernehmen – z. B. aus einer Belegsammlung',
      'Die kaufmännische Prüfung pflegt die Projektliste (Reiter „Verwaltung“); Rollen vergibt weiterhin der Administrator',
      'Behoben: „Das Element ist nicht vorhanden“ – wurde eine Abrechnung in SharePoint gelöscht, während auf dem Gerät noch Änderungen offen waren, legt die App sie mit den Belegen neu an'
    ]
  },
  {
    v: '0.4.3', d: '26.10.2026', items: [
      'PDF-Belege werden wieder angezeigt, auch in Teams und auf dem iPhone (die App zeichnet die Seiten selbst)',
      'Belegansicht: „Datei speichern“ für die Originaldatei; zusätzlich „In SharePoint öffnen“ – öffnet das Original im Browser, dort lässt es sich immer speichern'
    ]
  },
  {
    v: '0.4.2', d: '22.10.2026', items: [
      'Belege per Drag & Drop: Fotos oder PDFs in die Position ziehen – oder direkt auf die Reise, dann öffnet sich eine neue Position mit dem Beleg',
      'Beginn und Ende: Datum, volle Stunde und Minute in 5-Minuten-Schritten zur Auswahl'
    ]
  },
  {
    v: '0.4.1', d: '05.10.2026', items: [
      'PDF der Abrechnung in jedem Status (Knopf „PDF“ oben rechts): Angaben, Positionen, Bewirtung, Summen, Unterschriften, Prüfsumme und die Belegfotos',
      '„Entwurf löschen“ und „Position löschen“ funktionieren jetzt auch in Teams (eigene Rückfrage statt Browser-Dialog)',
      'Neue Reise: Beginn und Ende nebeneinander, Ort und Land darüber, Vorschuss neben dem Projekt'
    ]
  },
  {
    v: '0.4.0', d: '02.10.2026', items: [
      'Neu: „Auslage“ für einzelne Ausgaben ohne Dienstreise (z. B. Material, Porto) – nur Zweck und Projekt, ohne Reiseziel, Beginn und Ende; Prüfung und Freigabe wie bei Reisen',
      'Art der Abrechnung (Dienstreise / Auslage ohne Reise) lässt sich im Entwurf umstellen'
    ]
  },
  {
    v: '0.3.3', d: '02.10.2026', items: [
      'Taschenrechner bei „Aufteilung nach Steuersatz“: Anteil zu 7 % und Trinkgeld zusammenrechnen; die auf dem Beleg erkannten Einzelpositionen lassen sich antippen',
      'Betragsfelder rechnen selbst: z. B. „13,90+13,40+15,90“ eintippen'
    ]
  },
  {
    v: '0.3.2', d: '02.10.2026', items: [
      'Belegerkennung bei Fotos: Steuertabelle auch dann, wenn die Texterkennung sie verrauscht liest („A 8 7,0 55,23 3,87 59,10“); dadurch Aufteilung 7 % / 19 % / Trinkgeld auch beim fotografierten Bewirtungsbeleg',
      'Belegerkennung: Datum auch mit Leerzeichen („30.09. 2026“), Aussteller ohne Bruchstücke vom Bildrand'
    ]
  },
  {
    v: '0.3.1', d: '02.10.2026', items: [
      'Belegerkennung übernimmt den Steuersatz zuverlässiger: auch ohne %-Zeichen („MwSt A 19“) und aus dem ausgewiesenen Steuerbetrag zurückgerechnet',
      'Erkannter Steuersatz bleibt erhalten, wenn die Kostenart danach von Hand gewählt wird',
      'Ort des Ausstellers wird erkannt: in die Bemerkung, bei Bewirtung in „Ort der Bewirtung“, bei leerem Reiseziel auch dorthin',
      'Gemischte Steuersätze: Betrag einer Position auf 7 %, 19 % und Trinkgeld (ohne USt) aufteilen; bei Bewirtung voreingestellt; die Belegerkennung liest die Aufteilung aus Steuertabellen wie „A= 19,0 … B= 7,0 …“',
      'Belegerkennung: Datum auch als „30-Sep-26“, Endbetrag auch in der Zeile unter „Total“, Firmenname mit Rechtsform als Aussteller'
    ]
  },
  {
    v: '0.3.0', d: '01.10.2026', items: [
      'Belegerkennung: Foto oder PDF zuerst – die App liest Kostenart, Betrag, Datum, Umsatzsteuer und Aussteller aus (läuft auf dem Gerät, ohne Lizenz)',
      'Fahrten mit dem Privat-Pkw aus einer Excel-Liste übernehmen; Vorlage mit Projektauswahl zum Herunterladen',
      'Projekt je Position; eigene Projektliste, gepflegt unter „Verwaltung“',
      'Anzeige der im Bruttobetrag enthaltenen Umsatzsteuer je Position und in den Summen',
      'Beleg als „digitales Original“ kennzeichnen (z. B. PDF-Rechnung per E-Mail); die Prüfung sieht, welche Papierbelege erwartet werden',
      'Ort der Bewirtung wird mit dem Reiseziel vorbelegt'
    ]
  },
  {
    v: '0.2.1', d: '01.10.2026', items: [
      'Einrichtung: SharePoint-Berechtigung AllSites.FullControl statt AllSites.Manage, damit die App Gruppen und Listenrechte anlegen kann (Fehler „Access is denied“)'
    ]
  },
  {
    v: '0.2.0', d: '01.10.2026', items: [
      'Etappe B: kaufmännische Prüfung mit Abhaken je Position, Kommentaren, Ablageort und Häkchen „Alle Belege liegen im Original vor“',
      'Finale Freigabe mit Sperre ohne Originalbeleg-Häkchen und Vier-Augen-Prinzip; Zurückweisen mit Begründung, Auszahlung, Storno',
      'Abrechnung wird beim Einreichen gesperrt; nach einer Zurückweisung behält sie ihre Nummer und die Änderungen erscheinen im Protokoll',
      'Rollenverwaltung in der App für Administratoren; Reiter „Prüfung“ und „Freigabe“ mit Zähler und Suche',
      'Signaturen aller drei Stufen mit Prüfsummenkontrolle; Änderungsprotokoll für Prüfung und Freigabe'
    ]
  },
  {
    v: '0.1.0', d: '01.10.2026', items: [
      'Erste Fassung (Etappe A): Reisen anlegen, Positionen mit Kilometergeld und Bewirtungsangaben, Belege per Kamera oder Datei',
      'Fotos werden automatisch verkleinert, jede Belegdatei erhält eine SHA-256-Prüfsumme',
      'Entwürfe werden laufend gespeichert und mit SharePoint abgeglichen',
      'Pflichtfeldprüfung vor dem Einreichen, Unterschrift per Finger, Stift oder hinterlegtem Bild',
      'Teams-App-Paket lässt sich im Profil herunterladen'
    ]
  }
];
