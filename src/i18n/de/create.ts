import type { Messages } from '../en'

const create: Messages['create'] = {
  // Signature studio (left column, "Create your signature")
  'studio_title': 'Ihre Unterschrift erstellen',
  'studio_folded_hint': 'Zum Senden eines Dokuments nicht nötig. Öffnen Sie diesen Bereich, um trotzdem eine zu erstellen.',
  'page_headline': 'Ihre Unterschrift, auf jedem PDF',
  'page_lead': 'Zeichnen oder tippen Sie Ihre Unterschrift und unterschreiben Sie damit ein PDF. Kostenlos, in diesem Browser, ohne Konto.',
  'mode_draw': 'Zeichnen',
  'mode_type': 'Tippen',
  'mode_phone': 'Auf dem Handy',
  'labels_heading': 'Name, Datum & Uhrzeit hinzufügen',
  'labels_add_name': 'Ihren Namen hinzufügen',
  'labels_name_placeholder': 'Ihr Name',
  'labels_add_date': 'Heutiges Datum hinzufügen {date}',
  'labels_add_time': 'Uhrzeit hinzufügen {time}',
  'labels_align': 'Ausrichten',
  'align_left': 'Links',
  'align_center': 'Mitte',
  'align_right': 'Rechts',
  'labels_preview': 'Vorschau',
  'labels_preview_alt': 'Ihre Unterschrift mit Name, Datum und Uhrzeit darunter',
  'labels_preview_building': 'Vorschau wird erstellt…',
  'labels_preview_empty': 'Fügen Sie oben Ihre Unterschrift hinzu, um die Vorschau zu sehen.',
  'labels_note': 'Steht unter Ihrer Unterschrift. Beim Unterschreiben eines PDFs können Sie wählen, ob es mit draufkommt.',
  // Privacy note: completes the SDK's German sentence. ⚠️ The SDK still says du
  // to the free Universal Apps (its register.ts) until that is changed there.
  'privacy_subject': 'Ihre Unterschrift',
  'privacy_except': 'auf Ihrem Handy unterschreiben oder ein Dokument zum Unterschreiben senden',

  // Draw pad
  // Seen by the person asked to sign as well as by the user, so the pad addresses nobody.
  'pad_aria': 'Unterschriftsfeld. Mit Maus, Finger oder Stift unterschreiben. Für die Tastatur „Tippen“ wählen.',
  'pad_hint': 'Oben unterschreiben',
  'pad_rather_type': 'Lieber tippen?',
  'pad_undo': 'Rückgängig',
  'pad_clear': 'Löschen',

  // Typed signature
  // Seen by the person asked to sign as well as by the user, so the tab addresses nobody.
  'type_placeholder': 'Namen eintippen',
  'font_flowing': 'Fließend',
  'font_elegant': 'Elegant',
  'font_fine': 'Fein',
  'font_bold': 'Kräftig',
  'type_import_title': 'Schriftdatei importieren',
  'type_import': 'Schrift importieren',
  'type_imported_font': 'Importiert',
  'type_import_error': 'Diese Schrift konnte nicht geladen werden. Möglich sind .woff2-, .woff-, .ttf- und .otf-Dateien.',
  'type_preview_empty': 'Hier erscheint die Vorschau der getippten Unterschrift',

  // Main signature (kept on the Universal ID)
  'main_alt': 'Ihre Hauptunterschrift',
  'main_title': 'Ihre Hauptunterschrift',
  'main_saved': 'In Ihrer Universal ID gespeichert',
  'main_in_use': 'Wird verwendet ✓',
  'main_use': 'Verwenden',

  // Sign on phone (desktop side)
  // Seen by the person asked to sign as well as by the user, so the panel addresses nobody.
  'phone_received_alt': 'Vom Handy empfangene Unterschrift',
  'phone_received': 'Unterschrift empfangen ✓',
  'phone_received_hint': 'Unten Name, Datum oder Uhrzeit hinzufügen und dann damit ein PDF unterschreiben.',
  'phone_attested_check': 'Prüfen',
  'phone_sign_again': 'Erneut auf dem Handy unterschreiben',
  'phone_expired': 'Dieser Code ist abgelaufen',
  'phone_codes_last_one': 'Codes sind {count} Minute gültig. Bitte einen neuen anfordern und mit dem Handy scannen.',
  'phone_codes_last_other': 'Codes sind {count} Minuten gültig. Bitte einen neuen anfordern und mit dem Handy scannen.',
  'phone_get_new_code': 'Neuen Code anfordern',
  'phone_enlarge_aria': 'QR-Code vergrößern',
  'phone_qr_label': 'Unterschreiben auf dem Handy',
  'phone_tap_to_enlarge': 'Zum Vergrößern tippen',
  'phone_scan_then_pin': 'Mit der Handykamera scannen und dann diese PIN eingeben:',
  'phone_expires_in': 'Code läuft ab in {time}',
  'phone_new_code': 'Neuer Code',
  'phone_too_many_pins': 'Zu viele falsche PINs, deshalb gibt es einen neuen Code. Bitte erneut scannen.',
  'phone_waiting': 'Warten auf das Handy…',
  'phone_offline_demo': 'Offline-Demo: Unterschriften vom Handy lassen sich nur mit einer echten Sitzung (VITE_REAL_AUTH=1) oder in der bereitgestellten App empfangen.',
  'phone_lightbox_title': 'Die Handykamera auf diesen Code richten',
  'phone_lightbox_hint': 'Dann diese PIN auf dem Handy eingeben:',

  // Sign on phone (the phone's page)
  // Seen by the person asked to sign as well as by the user, so the page addresses nobody.
  'mobile_invalid': 'Bitte eine Unterschrift zeichnen und die 6-stellige PIN eingeben, die auf dem Computer angezeigt wird.',
  'mobile_wrong_pin': 'Diese PIN stimmt nicht. Bitte die 6 Ziffern auf dem Computer prüfen und erneut senden.',
  'mobile_refused': 'Der Computer konnte diese Zeichnung nicht verwenden. Bitte löschen, neu zeichnen und senden.',
  'mobile_error': 'Der Computer ist nicht erreichbar. Bitte die Verbindung prüfen und es erneut versuchen.',
  'mobile_expired_title': 'Dieser Code ist abgelaufen',
  'mobile_expired_body': 'Am Computer auf „Neuen Code anfordern“ klicken und dann den neuen Code mit dem Handy scannen.',
  'mobile_sent_title': 'Unterschrift gesendet',
  'mobile_sent_body': 'Weiter geht es auf der Seite, von der der Code gescannt wurde: Die Unterschrift liegt dort bereit.',
  'mobile_unconfirmed_body': 'Weiter geht es auf der Seite, von der der Code gescannt wurde. Falls die Unterschrift dort nicht erscheint, bitte prüfen, ob der Code noch angezeigt wird, und ihn erneut scannen.',
  'mobile_title': 'Auf dem Handy unterschreiben',
  'mobile_intro': 'Die Unterschrift zeichnen, die auf dem Computer angezeigte PIN eingeben und dann senden.',
  'mobile_pad_aria': 'Unterschriftsfeld. Mit dem Finger oder einem Stift unterschreiben.',
  'mobile_undo': 'Rückgängig',
  'mobile_clear': 'Löschen',
  'mobile_pin': 'PIN',
  'mobile_sending': 'Wird gesendet…',
  'mobile_send': 'An den Computer senden',

  // Initials ("initials on every page, signature on the last")
  'initials_title': 'Ihre Initialen',
  'initials_mode_type': 'Tippen',
  'initials_mode_draw': 'Zeichnen',
  'initials_placeholder': 'z. B. JM',
  'initials_preview': 'Vorschau',
  'initials_pad_aria': 'Feld für Initialen. Zeichnen Sie Ihre Initialen mit Maus, Finger oder Stift, oder wählen Sie „Tippen“.',
  'initials_undo': 'Rückgängig',
  'initials_clear': 'Löschen',
  'initials_position': 'Position der Initialen',
  'initials_position_aria': 'Wo die Initialen auf jeder Seite stehen',
  'corner_top_left': 'Oben links',
  'corner_top_center': 'Oben mittig',
  'corner_top_right': 'Oben rechts',
  'corner_bottom_left': 'Unten links',
  'corner_bottom_center': 'Unten mittig',
  'corner_bottom_right': 'Unten rechts',
  'initials_size': 'Größe der Initialen ({pct} %)',
  'initials_include_last': 'Auch die unterschriebene Seite mit Initialen versehen, nicht nur unterschreiben',
}

export default create
