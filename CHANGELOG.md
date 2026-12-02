# Änderungsprotokoll Reisekosten

## 0.5.9 – 02.12.2026

- kopfProjekt(): Kostenstelle der Positionen ins Hauptblatt (Kopf leer → erste Position; Kopf = bisheriger Wert und alle Positionen gleich → neuer Wert); beim Einreichen auch für ältere Entwürfe mit leerem Kopf

## 0.5.8 – 23.11.2026

- PDF-Export als ein Dokument (pdf-lib 1.17.1 vom CDN): Deckblatt aus jsPDF, danach je Beleg Originalseiten (copyPages, Kopfzeile mit Position/Datei), Fotos als JPEG-Seite; geschützte PDFs als Bild über pdf.js; Fußzeile „Seite n von m“ über alle Seiten. Vorher wurden PDF-Belege nur aufgelistet (Rückmeldung Prüfung: nur Deckblatt im Export)

## 0.5.7 – 04.11.2026

- Projektfelder als select (projField) statt Eingabefeld mit datalist: Vorschläge einer datalist erscheinen nur, wenn der vorhandene Text passt, die Liste war dadurch nicht erkennbar; Werte außerhalb der Liste bleiben als Option; ohne Projektliste freies Feld
- Verwaltung: Personenvorschläge über die SharePoint-Personenauswahl (Data.searchPeople, ClientPeoplePickerWebServiceInterface), bereits eingetragene werden ausgeblendet

## 0.5.6 – 04.11.2026

- Kopf-Kostenstelle geändert: Positionen mit dem bisherigen Wert erhalten den neuen (change-Ereignis, Vergleich mit defaultValue); abweichende Projekte bleiben; Meldung mit der Anzahl

## 0.5.5 – 04.11.2026

- Aktion „sync“ (Statusknopf): bei Zustand login Data.login() statt Data.sync() – mit bekanntem Konto und abgelaufenem Token lief der Klick bisher ins Leere (Rückmeldung Prüfung, Bildschirmfoto)
- Data.needsLogin(); Abrechnungsansicht zeigt bei abgelaufener Anmeldung einen Anmeldehinweis; Wechsel in/aus dem Zustand login zeichnet die Ansicht neu

## 0.5.4 – 03.11.2026

- Teams-Deep-Link: initTeams wertet page.subPageId („reise/<id>“) aus und öffnet die Abrechnung
- Flow: Mail_Gruppe entfernt (Rückmeldung Prüfung), Nachricht mit Link „In Teams öffnen“ statt Browser-Adresse; Mail an den Ersteller bleibt

## 0.5.3 – 02.11.2026

- Bewirtung: Anlass → kopf.zweck beim Speichern der Position, wenn der Zweck leer ist oder dem bisherigen Anlass dieser Position entspricht; von Hand eingetragener Zweck bleibt; Anlass wird mit dem Zweck vorbelegt

## 0.5.2 – 30.10.2026 (Ä-34)

- Stapel-Import (bulkAdd/fillFromOcr): „Mehrere Belege“ in der Kostenpositionen-Leiste (Dateiauswahl ohne offene Position) und Ziehen mehrerer Dateien auf die Abrechnung legen je Beleg eine Position an; Belegerkennung je Datei, Kostenart sonst „Sonstiges“; Fortschrittsanzeige; Hinweis auf bereits erfasste Belege (Prüfsumme)
- Markierung p.pruefen („bitte prüfen“) bis zum ersten Speichern der Position; geht nicht in die Prüfsumme ein
- Pflichtprüfung: „Kostenart fehlt“

## 0.5.1 – 30.10.2026

- pollPending: in SharePoint gelöschte Aufträge (RK_Aktionen) über gone() erkennen (nicht nur Status 404) und aus S.pending entfernen – Ursache der bleibenden Meldung „Das Element ist nicht vorhanden“; ebenso beim Entfernen von Listenrechten
- Belegerkennung: AMT ohne Treffer in Datumsangaben (Folgezeichen „.d“ bzw. „. d“); „Quittungsbetrag“ u. a. als Endbetrag; Blöcke „Betrag (inkl. USt.) … USt. % N %“ ergeben die Aufteilung (0/7/19 %); Kostenart Parken für Park-Apps; getestet mit Peuka-Quittung (1,89 € = 1,50 € zu 0 % + 0,39 € zu 19 %)
- Anteil ohne Umsatzsteuer heißt „z. B. Trinkgeld, Parkentgelt“, Anzeige „ohne USt“ statt „Trinkgeld“

## 0.5.0 – 30.10.2026 (Ä-31 bis Ä-33)

- RK_Kostenstellen: neue Spalte „Bezeichnung“ (SCHEMA 3; legt der Administrator beim ersten Öffnen an; bis dahin liest die App ohne die Spalte); Auswahllisten mit label, Anzeige der Bezeichnung unter dem Feld, in Lesesicht, Positionszeile und PDF (projLabel)
- Verwaltung: Nummer und Bezeichnung getrennt erfassen, Bezeichnung bestehender Projekte nachtragen (Data.setProjectName)
- Rechte: RK_Kostenstellen erhält eigene Rechte (perm 'master'): alle lesen wie bisher, Gruppe „RK Pruefung“ zusätzlich „Mitwirken“; Reiter „Verwaltung“ auch für die Prüfung (nur Projektliste, Rollen nur Administrator)
- Position verschieben (applyPos/movePos/choose): in andere bearbeitbare Abrechnung oder neue Auslage/Reise; Belege werden an der Ziel-Abrechnung neu hochgeladen und an der alten entfernt; Projekt folgt der Ziel-Abrechnung, wenn es dem alten Kopfprojekt entsprach
- Startseite: „In Bearbeitung (zwischengespeichert …)“; Hilfe zum Sammeln von Belegen
- Abgleich robust gegen in SharePoint gelöschte Einträge (Fehler „Das Element ist nicht vorhanden“): pushDraft je Entwurf; fehlt der Eintrag nachweislich, wird er neu angelegt und die Belege vom Gerät erneut hochgeladen; fehlende Anlagen beim Löschen gelten als erledigt; „exists“ in Fehlermeldungen nicht mehr als „Datei schon vorhanden“ gewertet (nur „already exists“/„bereits“)
- Test mit nachgebildetem SharePoint (test-sp.html, jetzt mit xlsx/ocr/import/pdf): Schema 3, Rechte RK Pruefung auf RK_Kostenstellen, Wiederanlage nach Löschung, Verschieben mit Anlage

## 0.4.3 – 26.10.2026

- Belegansicht für PDF über pdf.js (Ocr.pdfDoc) statt iframe: Teams sperrt den eingebauten PDF-Betrachter in eingebetteten Apps (weiße Fläche)
- „Datei speichern“ (Originaldatei, saveFile() auch für das Abrechnungs-PDF) und „In SharePoint öffnen“ (Data.fileUrl: Anlage am Eintrag in RK_Abrechnungen, öffnet im Browser)

## 0.4.2 – 22.10.2026

- Drag & Drop für Belege: in die geöffnete Position (fügt Belege hinzu) oder auf eine Reise im Entwurf (öffnet neue Position, Belegerkennung läuft); Rahmen zeigt die Ablagefläche; Hinweis „hierher ziehen“ nur auf Geräten mit Maus
- Beginn/Ende als Datum + Stunde (00–23) + Minute (00–55 in 5er-Schritten) statt datetime-local; unvollständige Zeit meldet die Pflichtprüfung („Uhrzeit fehlt“); ältere Werte mit krummer Minute bleiben sichtbar

## 0.4.1 – 05.10.2026

- PDF je Abrechnung in jedem Status (E-01/E-02, neues Modul pdf.js mit jsPDF 2.5.1 und jspdf-autotable 3.8.2 vom CDN): Kopf, Positionen, Bewirtungs- und Eigenbelegangaben, Summen, Status, Signaturen mit Bild, Prüfsumme; Belegfotos als eigene Seiten, PDF-Belege aufgeführt; Entwürfe mit Hinweis „ENTWURF“
- Rückfragen über eigenen Dialog ask() statt confirm(): Teams blockiert confirm() – „Entwurf löschen“, „Position löschen“, Unterschrift entfernen, Rolle entfernen, Abmelden
- Kopf der Reise neu angeordnet: Projekt | Vorschuss, Ort | Land, Beginn | Ende

## 0.4.0 – 02.10.2026 (Ä-30)

- Abrechnungsart „Auslage ohne Reise“ (kopf.art = 'auslage'): Pflicht nur Zweck und Projekt; Reiseziel, Beginn, Ende entfallen; Anzeige mit Belegzeitraum aus den Positionen
- Startseite: Knopf „Auslage“ neben „Neue Reise“; im Entwurf Umschalter Dienstreise / Auslage ohne Reise (Reiseangaben bleiben erhalten, zählen bei Auslagen nicht)
- Prüfsumme: bei Auslagen Kopf { art, zweck, kostenstelle, vorschuss }; Dienstreisen unverändert, ältere Prüfsummen bleiben gültig
- Prüfung/Freigabe zeigen die Art; Änderungsprotokoll (F-17) nennt einen Wechsel der Art
- Hilfe ergänzt

## 0.3.3 – 02.10.2026

- Taschenrechner (Knopf „Rechner“) für den Anteil zu 7 % und das Trinkgeld: Tastenfeld mit + − × ÷ und Klammern (auch auf dem iPhone, dessen Zahlentastatur kein „+“ hat), „Übernehmen“ trägt das Ergebnis ein
- Belegerkennung liefert die Einzelpositionen (Text und Betrag) bis zur Summen- bzw. Steuerzeile; im Rechner als antippbare Beträge
- Betragsfelder werten Rechenausdrücke aus (parseMoney → calcMoney), z. B. „13,90+13,40+15,90+15,90“

## 0.3.2 – 02.10.2026

- Belegerkennung, Fotos: Zeilen der Steuertabelle mit verrauschtem Anfang („A 8 7,0 55,23 3,87 59,10“) werden erkannt, wenn Netto + Steuer = Brutto aufgeht; „MuSt“ als Lesefehler für MwSt; getestet mit dem fotografierten ALEX-Beleg (59,10 € zu 7 %, 20,20 € zu 19 %, 5,70 € Trinkgeld)
- Datum auch mit Leerzeichen nach dem Punkt („30.09. 2026“)
- Aussteller ohne vorangestellte Bruchstücke vom Bildrand

## 0.3.1 – 02.10.2026

- Belegerkennung, Steuersatz: zusätzlich ohne %-Zeichen hinter MwSt/USt/Steuersatz und aus Steuerbetrag ÷ (Brutto − Steuer) zurückgerechnet
- Erkannter (oder von Hand gesetzter) Steuersatz wird bei späterer Wahl der Kostenart nicht mehr durch deren Standardsatz ersetzt
- Belegerkennung, Ort: Postleitzahl und Ort aus der Anschrift im Kopf des Belegs; Übernahme in Bemerkung, Ort der Bewirtung und leeres Reiseziel
- Gemischte Steuersätze je Position (p.ustSplit: 7 %, 19 %, 0 % Trinkgeld); Umsatzsteuersatz „gemischt“, bei Bewirtung voreingestellt; geht nur bei Aufteilung in die Prüfsumme ein (ältere Abrechnungen unverändert)
- Belegerkennung: Steuertabellen („A= 19.0 Netto MwSt Brutto“), Trinkgeld, Datum mit Monatsnamen, Endbetrag in der Folgezeile, Aussteller mit Rechtsform, Stichwort „Total“ nicht mehr als Tankstelle

## 0.3.0 – 01.10.2026

- Belegerkennung (B-12) im Browser: PDF-Text über pdf.js, Fotos über Tesseract (deutsch); Vorschlag für Kostenart, Betrag, Datum, Umsatzsteuersatz und Aussteller; Hinweis bei gemischten Steuersätzen; abschaltbar im Profil
- Neue Position: Beleg zuerst fotografieren oder wählen, die Kostenart ergibt sich aus dem Beleg
- Fahrtenimport aus Excel (.xlsx) oder CSV mit Prüfung je Zeile und Vorschau; Vorlage mit Auswahlliste der Projekte
- Projekt je Position (vorbelegt mit dem Projekt der Reise); geht in die Prüfsumme ein
- Projektliste unter „Verwaltung“ pflegen (vorher Reiter „Rollen“), auch im lokalen Testbetrieb
- Umsatzsteuer: enthaltener Betrag je Position und in den Summen
- Beleg „digitales Original“ (PDF vorbelegt); geht in die Prüfsumme ein; Prüfung sieht die Zahl der erwarteten Papierbelege
- Ort der Bewirtung mit dem Reiseziel vorbelegt

## 0.2.1 – 01.10.2026

- SharePoint-Berechtigung AllSites.FullControl statt AllSites.Manage: Ohne sie verweigert SharePoint das Anlegen der Gruppen und Listenrechte beim ersten Start („Access is denied“)

## 0.2.0 – 01.10.2026 (Etappe B: Prüfung und Freigabe)

- Eine Abrechnung ist genau ein Eintrag in RK_Abrechnungen (vorher RK_Entwuerfe); beim Einreichen sperrt der Flow den Eintrag für den Ersteller, bei einer Zurückweisung gibt er ihn wieder frei
- Neue Listen RK_Signaturen und RK_Protokoll, Gruppen „RK Pruefung“ und „RK Freigabe“, Rechtestufe „RK Alle lesen“ – legt die App beim ersten Öffnen durch einen Administrator an
- Kaufmännische Prüfung: Positionen abhaken und kommentieren (B-09), Ablageort (N-04), Häkchen erst nach Prüfung aller Positionen (P-02), Unterschrift
- Finale Freigabe: gesperrt ohne Originalbeleg-Häkchen (P-03), Vier-Augen-Prinzip (P-07), Unterschrift; Storno mit Begründung (P-08)
- Zurückweisen mit Pflichtbegründung durch Prüfung oder Freigabe (F-14), Hinweise der Prüfung bei den Positionen, erneutes Einreichen mit Protokoll der Änderungen (F-17)
- Auszahlung mit Datum durch die Prüfung
- Reiter „Prüfung“ und „Freigabe“ mit Zähler offener Vorgänge, Suche und Statusfilter (F-13, F-18)
- Rollenverwaltung für Administratoren (Gruppen der SharePoint-Website)
- Prüfsumme wird bei jeder Anzeige nachgerechnet; ein Status, der nicht durch den Ablauf gesperrt ist, wird als ungültig angezeigt
- Im lokalen Testbetrieb werden alle Flow-Regeln nachgebildet

## 0.1.0 – 01.10.2026 (Etappe A: Erfassung)

- Reisen anlegen mit Reisezweck, Projekt/Kostenstelle, Reiseziel, Beginn, Ende und Vorschuss (F-02)
- Kostenpositionen mit Kostenart, Datum, Betrag, Umsatzsteuersatz, Zahlungsart und Bemerkung (F-03, F-04)
- Privat-Pkw mit Strecke und Kilometern; der Betrag wird aus dem Kilometersatz mit „gültig ab“ berechnet (F-05, N-11)
- Bewirtung mit Pflichtangaben Anlass, Teilnehmer und Ort (F-08)
- Summen: Auslagen, davon Firmenkarte, Kilometergeld, Vorschuss, Auszahlungsbetrag (F-09)
- Belege per Kamera oder Datei; Prüfung der Dateitypen, Verkleinerung großer Fotos, SHA-256-Prüfsumme, Vorschau, Hinweis auf doppelte Belege (B-01 bis B-07, B-10)
- Eigenbeleg mit Pflichtbegründung (B-06)
- Entwürfe werden laufend gespeichert und mit SharePoint abgeglichen; Belege hängen als Anlagen am Entwurf (F-10, B-08)
- Pflichtfeldprüfung vor dem Einreichen mit Meldung je Feld (F-11)
- Unterschrift per Finger, Stift oder hinterlegtem Bild, Bestätigung der Richtigkeit, Prüfsumme des Abrechnungsstands (P-01, P-04)
- Einreichen über einen Auftrag in RK_Aktionen; ohne config.js wird das Einreichen im lokalen Testbetrieb nachgebildet
- Beim ersten Öffnen durch einen Administrator legt die App die SharePoint-Listen an und belegt die Stammdaten vor
- Teams-App-Paket (mit Kamerafreigabe) lässt sich im Profil herunterladen
