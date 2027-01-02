import type { Article } from './types'

const articles: Article[] = [
  {
    id: 'electronic-digital-wet-signatures',
    title: 'Elektronische, digitale und handschriftliche Unterschriften',
    summary: 'Drei Dinge, die man „Unterschrift“ nennt, und welches davon diese App erstellt.',
    group: 'Grundlagen',
    body: `Mit dem Wort „Unterschrift“ sind ganz unterschiedliche Dinge gemeint. Es hilft, sie auseinanderzuhalten.

## Die handschriftliche Unterschrift

Das ist die klassische Unterschrift: Du schreibst deinen Namen mit Tinte auf Papier. Im Englischen spricht man von einer „nassen“ Unterschrift, weil die Tinte auf dem Blatt noch feucht ist.

## Die elektronische Signatur

Eine elektronische Signatur ist jede elektronische Möglichkeit, dein Einverständnis mit einem Dokument zu zeigen. Das kann ganz einfach ein Bild deiner handschriftlichen Unterschrift auf einem PDF sein, ein getippter Name oder ein Häkchen auf einer Website. Viele Länder erkennen elektronische Signaturen für eine breite Palette alltäglicher Vereinbarungen an. Für manche Dokumente, etwa im Immobilien-, Familien- oder Gerichtsbereich, können jedoch zusätzliche Regeln gelten.

## Die digitale Signatur

Eine digitale Signatur ist eine bestimmte technische Art der elektronischen Signatur. Sie versiegelt das Dokument mithilfe von Kryptografie und einem Zertifikat, das meist von einer vertrauenswürdigen Stelle ausgestellt wird. Ändert später jemand die Datei, kann Software wie ein PDF-Reader das erkennen und die Signatur als ungültig anzeigen.

## Was Universal Signatures erstellt

Universal Signatures erstellt **elektronische Signaturen**. Die App setzt ein Bild deiner gezeichneten oder getippten Unterschrift auf eine Seite eines PDFs. Eine zertifikatsbasierte digitale Signatur fügt sie der Datei nicht hinzu.

Wenn du ein Signaturzertifikat hinzufügst (siehe „Signaturzertifikate und überprüfbare Einträge“), erhältst du zusätzlich einen unabhängigen Eintrag mit dem Fingerabdruck des Dokuments. Damit lässt sich später leichter zeigen, dass eine Datei die ist, die du unterschrieben hast. Das ist ein nützlicher Nachweis, aber nicht dasselbe wie eine zertifikatsbasierte digitale Signatur.

## Ein Hinweis zur Rechtslage

Ob eine elektronische Signatur ausreicht, hängt davon ab, wo du dich befindest, um welches Dokument es geht und was die anderen Beteiligten akzeptieren. Dies sind allgemeine Informationen und keine Rechtsberatung. Wenn ein Dokument wirklich wichtig ist, kläre, was der Empfänger akzeptiert, oder hole dir fachkundigen Rat.`,
  },
  {
    id: 'signature-image-formats',
    title: 'Warum deine Unterschrift ein transparentes PNG ist',
    summary: 'Bildformate erklärt, und warum Transparenz bei einer Unterschrift wichtig ist.',
    group: 'Grundlagen',
    body: `Jede Unterschrift, die du in dieser App erstellst, ob gezeichnet, getippt oder auf dem Handy gezeichnet, wird in ein PNG-Bild mit transparentem Hintergrund umgewandelt. Hier ist der Grund.

## Pixel und Formate

Ein digitales Bild ist ein Raster aus winzigen farbigen Quadraten, den Pixeln. Ein Bildformat ist einfach eine vereinbarte Art, dieses Raster in einer Datei zu speichern. Die gängigsten sind:

- **JPEG** ist für Fotos gedacht. Es macht Dateien klein, indem es Details weglässt, die dem Auge kaum auffallen. Es kennt keine Transparenz, jedes Pixel hat also eine volle Farbe, rund um eine Unterschrift meist Weiß.
- **PNG** speichert jedes Pixel genau so, wie es war („verlustfrei“), und unterstützt Transparenz, sodass Pixel ganz oder teilweise durchsichtig sein können.
- **WebP** ist ein neueres Format, das beide Arten der Kompression beherrscht und ebenfalls Transparenz unterstützt, aber ältere Software kommt nicht immer damit zurecht.

## Warum Transparenz wichtig ist

Dokumente sind selten rein weiß. Genau dort, wo du unterschreiben möchtest, kann eine Unterschriftslinie, ein schattiertes Feld, ein Formularfeld oder gedruckter Text sein. Eine JPEG-Unterschrift läge als weißes Rechteck darüber und würde alles darunter verdecken. Ein transparentes PNG lässt nur die Tinte übrig, und die Seite bleibt rund um die Striche sichtbar, genau wie bei einem Stift.

## Warum verlustfrei wichtig ist

Unterschriften bestehen aus dünnen Linien mit scharfen Kanten. Die JPEG-Kompression lässt solche Kanten gern verschwimmen und hinterlässt leichte Schlieren. PNG hält die Linien scharf.

## Auch getippte Unterschriften werden zu Bildern

Wenn du deinen Namen tippst, schreibt die App ihn in der gewählten Schreibschrift und speichert das Ergebnis als PNG. So sieht eine getippte Unterschrift auf jedem Computer gleich aus, der das PDF öffnet, auch wenn die Schrift dort nicht installiert ist.`,
  },
  {
    id: 'how-signing-works',
    title: 'Was beim Unterschreiben eines PDFs passiert',
    summary: 'Alles geschieht in deinem Browser, und das Dokument wird nie hochgeladen.',
    group: 'So funktioniert es',
    body: `Das Unterschreiben eines PDFs mit Universal Signatures geschieht vollständig in deinem Webbrowser, auf deinem eigenen Gerät.

## Die Schritte

1. Du erstellst eine Unterschrift, indem du sie mit Maus, Finger oder Stift zeichnest, deinen Namen in einer Schreibschrift tippst oder sie auf deinem Handy zeichnest.
2. Du wählst ein PDF. Dein Browser liest die Datei und zeigt ihre Seiten an, ohne sie irgendwohin zu senden.
3. Du wählst Seite, Position und Größe. Du kannst die Unterschrift an einer Ecke, an einem Rand oder in der Mitte ausrichten oder eine genaue Stelle in einer Vorschau der Seite wählen.
4. Wenn du einen Namen, ein Datum oder eine Uhrzeit hinzugefügt hast, kannst du diese unter die Unterschrift setzen.
5. Die App setzt das Bild der Unterschrift auf die Seite und bietet dir eine neue Datei zum Speichern an, deren Name um „-signed“ ergänzt ist.

Deine Originaldatei bleibt unverändert. Die unterschriebene Kopie ist eine neue Datei.

## Es funktioniert offline

Da das Unterschreiben keinen Server braucht, kannst du ein PDF auch ohne Internetverbindung unterschreiben. Nur die optionalen Extras brauchen eine Verbindung: auf dem Handy unterschreiben, ein Signaturzertifikat hinzufügen und ein Dokument zur Unterschrift senden.

## Was die App kann und was nicht

- Sie setzt ein Bild deiner Unterschrift auf eine Seite des Dokuments. Sie füllt keine Formularfelder aus und fügt keine Dokumente zusammen.
- Sie sperrt das PDF nicht. Wer die passende Software hat, könnte die unterschriebene Kopie weiterhin bearbeiten. Ein Signaturzertifikat speichert einen Fingerabdruck des nicht unterschriebenen Originals. Damit lässt sich später zeigen, welches Dokument du unterschrieben hast, Änderungen an der unterschriebenen Kopie erkennt es aber nicht.
- Getippte Unterschriften verwenden eine der eingebauten Schreibschriften oder eine Schriftdatei, die du selbst importierst. Eine importierte Schrift wird nur auf deinem Gerät und nur in dieser Sitzung verwendet.

## Tipps

- Unterschreibe mit einem ruhigen Strich. Du kannst jederzeit auf „Löschen“ tippen und es erneut versuchen.
- Verwende den Größenregler statt der Seitenvergrößerung, damit die Unterschrift im Verhältnis zum Dokument bleibt.
- Bewahre das nicht unterschriebene Original auf, wenn du ein Signaturzertifikat hinzufügen möchtest. Der Fingerabdruck im Zertifikat beschreibt genau dieses Original.`,
  },
  {
    id: 'sign-on-your-phone',
    title: 'Auf dem Handy unterschreiben',
    summary: 'Wie QR-Code und PIN eine Unterschrift vom Handy auf den Computer bringen.',
    group: 'So funktioniert es',
    body: `Mit der Maus zu unterschreiben ist umständlich. Beim Unterschreiben auf dem Handy nutzt du deinen Finger auf dem Touchscreen, während das Dokument auf deinem Computer bleibt.

## So funktioniert es

1. Wähle auf deinem Computer die Handy-Option. Die App zeigt einen QR-Code und eine 6-stellige PIN.
2. Scanne den QR-Code mit der Kamera deines Handys. Im Browser des Handys öffnet sich eine Unterschriftsseite.
3. Gib die PIN auf dem Handy ein und zeichne deine Unterschrift.
4. Die Unterschrift erscheint auf deinem Computer und ist sofort einsatzbereit.

## Wie die Unterschrift übertragen wird

Dein Handy und dein Computer können nicht direkt miteinander sprechen. Deshalb gelangt das Bild der Unterschrift über das Internet durch ein Live-Relay auf den Computer. Das Relay leitet die Nachricht weiter, sobald sie ankommt. Sie wird nicht in einer Datenbank gespeichert, und es funktioniert gleich, ob du angemeldet bist oder nicht.

Nur das Bild der Unterschrift nimmt diesen Weg. Das PDF bleibt die ganze Zeit auf deinem Computer.

## Was die Übertragung schützt

- Der QR-Code enthält einen zufälligen Einmalcode, der schwer zu erraten ist. Nur wer deinen Bildschirm sieht, kann die richtige Seite öffnen.
- Dein Computer nimmt nur eine Unterschrift an, die die PIN von seinem eigenen Bildschirm trägt. Alles andere wird ignoriert.
- Wenn du neu beginnen möchtest, kannst du einen neuen QR-Code und eine neue PIN anfordern.

Behandle QR-Code und PIN wie jeden kurzlebigen Code: Teile kein Foto deines Bildschirms, solange sie angezeigt werden.`,
  },
  {
    id: 'signing-certificates',
    title: 'Signaturzertifikate und überprüfbare Einträge',
    summary: 'Was die optionale Zertifikatsseite und der QR-Code festhalten, und was sie belegen.',
    group: 'So funktioniert es',
    body: `Wenn du mit einer Universal ID angemeldet bist, kannst du vor dem Unterschreiben **Signaturzertifikat hinzufügen** ankreuzen. Das ist optional und kostenlos.

## Was du erhältst

- Eine **Zertifikatsseite** am Ende des unterschriebenen PDFs.
- Einen kleinen **QR-Code** neben deiner Unterschrift mit der Beschriftung „Zum Prüfen scannen“.
- Einen **Eintrag** auf unseren Servern, den jeder mit dem Link abrufen kann.

## Was der Eintrag enthält

- Die E-Mail-Adresse deiner Universal ID.
- Den ursprünglichen Dateinamen.
- Einen SHA-256-Fingerabdruck (einen „Hash“) des Dokuments, wie es vor deiner Unterschrift war.
- Den Zeitpunkt, zu dem der Eintrag angelegt wurde, nach der Uhr unseres Servers.

Das Dokument selbst wird nie hochgeladen. Ein Hash ist eine kurze Folge aus Buchstaben und Ziffern, die aus dem Inhalt der Datei berechnet wird. Dieselbe Datei ergibt immer denselben Hash, eine Datei, die sich um nur ein Zeichen unterscheidet, einen völlig anderen, und aus dem Hash lässt sich die Datei nicht wiederherstellen.

## Die Zertifikatsseite

Die Seite trennt Angaben, die unser Server festgehalten hat (deine bestätigte E-Mail-Adresse, der Zeitpunkt, die Zertifikats-ID), von Angaben, die dein eigenes Gerät gemeldet hat (seine Uhrzeit und seine Zeitzone). Die zweite Gruppe ist als Selbstauskunft gekennzeichnet, weil sich die Uhr eines Computers beliebig einstellen lässt. Es wird kein Standort erfasst.

## Ein Dokument prüfen

Wer den QR-Code scannt oder den auf der Zertifikatsseite gedruckten Link öffnet, sieht den Eintrag: wer unterschrieben hat, den Dateinamen, wann der Eintrag angelegt wurde und den Fingerabdruck. Um zu bestätigen, dass eine Kopie die unterschriebene ist, berechnest du den SHA-256-Hash des nicht unterschriebenen Originals und vergleichst ihn mit dem angezeigten. Stimmen sie überein, bezieht sich der Eintrag genau auf diese Datei.

## Was er nicht belegt

Der Eintrag zeigt, dass eine bestimmte Universal ID den Fingerabdruck dieses Dokuments zu diesem Zeitpunkt festgehalten hat. Er bestätigt die Identität der unterschreibenden Person nicht über ihre E-Mail-Adresse hinaus und hält nichts darüber fest, wo sie sich befand.

## Denk an den Dateinamen

Der Dateiname ist eine echte Information. Ein Name wie „Kündigungsschreiben.pdf“ sagt etwas aus, auch wenn der Inhalt dein Gerät nie verlässt. Wenn das wichtig ist, benenne die Datei vorher um oder lass das Kästchen leer. Das Unterschreiben funktioniert ohne es genauso.`,
  },
  {
    id: 'privacy-and-storage',
    title: 'Wo deine Unterschrift gespeichert wird',
    summary: 'Auf diesem Gerät speichern, in einer Datei speichern, und was dein Gerät verlässt.',
    group: 'Datenschutz und Sicherheit',
    body: `Du kannst Universal Signatures ohne Konto nutzen, und ohne dass etwas, das du unterschreibst, dein Gerät verlässt. Hier steht genau, was wo gespeichert wird.

## Auf diesem Gerät gespeichert

Du kannst bis zu sechs Unterschriften in diesem Browser aufbewahren, um sie später wiederzuverwenden. Sie liegen im Speicher deines Browsers auf diesem Gerät, und ein Konto ist nicht nötig. Eine angemeldet gespeicherte Unterschrift ist nur zu sehen, solange dieses Konto angemeldet ist. Eine ohne Anmeldung gespeicherte sehen alle, die diesen Browser benutzen. Wenn du die Browserdaten für diese Website löschst, werden sie gelöscht, und sie stehen auf anderen Geräten oder in anderen Browsern nicht zur Verfügung.

## In einer Datei gespeichert

Um deine gespeicherten Unterschriften in einem anderen Browser oder auf einem anderen Gerät zu nutzen, wähle **In einer Datei speichern**. Du erhältst eine kleine .json-Datei mit dem Bild jeder gespeicherten Unterschrift, ihrem Namen und ihrer Bezeichnung, der Angabe, ob sie gezeichnet oder getippt wurde, und dem Datum. Öffne sie auf dem anderen Gerät mit **Datei öffnen**, dann werden die Unterschriften zu den dort bereits gespeicherten hinzugefügt. Es wird nichts hochgeladen: Die Datei landet dort, wo du sie ablegst.

- Du kannst die Datei mit einem Passwort versehen. Sie wird dann verschlüsselt (AES-256) und lässt sich nur mit diesem Passwort öffnen. Ein vergessenes Passwort kann nicht wiederhergestellt werden.
- Ohne Passwort kann jeder, der die Datei erhält, deine Unterschriften sehen – bewahre sie also an einem privaten Ort auf.
- Das Öffnen einer Datei ersetzt nie, was bereits gespeichert ist. Eine Unterschrift, die schon vorhanden ist, wird nicht doppelt hinzugefügt.

Es gibt keine Online-Kopie deiner gespeicherten Unterschriften. Wenn du mit einer Universal ID angemeldet bist und dort eine Hauptunterschrift hinterlegt hast (gespeichert auf der Seite „Me“ im UNI·SIM Hub), zeigt die App sie an, damit du mit ihr unterschreiben kannst.

## Was dein Gerät verlässt, und wann

- **Nie:** ein PDF, das du selbst unterschreibst, bei keiner Funktion dieser App.
- **Beim Unterschreiben auf dem Handy:** das Bild der gezeichneten Unterschrift, weitergeleitet über ein Live-Relay und nicht gespeichert.
- **Beim Hinzufügen eines Signaturzertifikats:** deine E-Mail-Adresse, der Dateiname und der Fingerabdruck des Dokuments. Der Nachweis wird aufbewahrt, solange deine Universal ID besteht.
- **Wenn du ein PDF zur Unterschrift an jemand anderen sendest:** das PDF, deine E-Mail-Adresse und die der anderen Person. Wenn diese es öffnet und unterschreibt, speichert der Server außerdem die Zeitpunkte, ihre IP-Adresse, das zugehörige Land und ihren Browser (die öffentliche Zertifikatsseite zeigt nur das Land). Eine abgeschlossene Anfrage (das PDF, die unterschriebene Kopie, diese Angaben und ihre Zertifikatsseite) wird 7 Jahre nach der Unterschrift aufbewahrt und dann gelöscht; lade eine Kopie herunter, um sie länger zu behalten. Wird eine noch nicht unterschriebene Anfrage zurückgezogen, wird sie sofort gelöscht. Inhaber oder Admins des Unternehmens (bei einer Anfrage ohne Unternehmen die Person, die sie gesendet hat) können eine abgeschlossene Anfrage früher löschen; die unterschriebenen Kopien werden dann über Nacht entfernt.
- **Wenn du angemeldet bist:** ein Hinweis, dass die App geöffnet wurde, damit die Aktivitätsseite deines Kontos stimmt. Er sagt nichts über deine Dokumente aus.
- **Einmal am Tag, beim ersten Öffnen der App:** Nach deinem ersten Klick oder Tastendruck wird die anonyme Zählung der täglichen Öffnungen um eins erhöht. Sie enthält nur den Namen der App und die Art der Plattform (Web): keine Kennung, kein Konto und nichts über deine Dokumente. Eine Markierung „heute schon gezählt“ bleibt auf diesem Gerät und wird nie gesendet.

Die App enthält keine Werbe- oder Tracking-Skripte von Drittanbietern.

## Deine Universal ID

Deine Universal ID ist das eine Konto, das alle UNI·SIM-Apps gemeinsam nutzen. Du brauchst sie nur für zwei Dinge, bei denen eine andere Person beteiligt ist: ein Signaturzertifikat, das andere prüfen können, und das Senden eines Dokuments zur Unterschrift. Zum Unterschreiben eines PDFs und zum Speichern oder Übertragen deiner Unterschriften ist sie nie nötig.`,
  },
]

export default articles
