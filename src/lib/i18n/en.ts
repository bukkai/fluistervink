import type { Dictionary } from './index';

// Engelse teksten (Brits Engels), met dezelfde sleutels als nl.ts: het type
// `Dictionary` meldt een vergeten of verkeerd gespelde sleutel. Geen letterlijke
// vertaling: zoals een Engelse vogelaar het zegt. Eerst alleen achter de
// ontwikkeloptie "English" (docs/plannen/plan-engels.md, stap 3).
//
// Woorden die steeds terugkomen: waarneming = observation, uitspraak = voice
// note, opname = recording, nalopen = review, trektelling = migration count,
// inspreken = speak.

export const en: Dictionary = {
  // Gedeeld
  'common.back': 'Back',
  'common.save': 'Save',
  'common.busy': 'Working…',
  'common.later': 'Later',
  'common.ok': 'OK',
  'common.sessions': { one: '1 session', other: '{n} sessions' },
  'common.recordings': { one: '1 recording', other: '{n} recordings' },
  'common.and': '{a} and {b}',
  'common.defaultSessionName': 'Birding session',
  'common.today': 'today',

  // Opmaak
  'format.moment': '{day} {time}',
  'format.durationHours': '{h} h {m} min',
  'format.durationMinutes': '{m} min',

  // Kop en menu
  'menu.open': 'Menu',
  'menu.close': 'Close menu',
  'menu.sessions': 'Past sessions',
  'menu.howItWorks': 'How does it work?',
  'menu.feedback': 'Feedback',
  'menu.feedbackUnsent': 'Feedback ({n})',
  'menu.sessionsOpen': {
    one: '1 session to review or export',
    other: '{n} sessions to review or export',
  },
  'menu.settings': 'Settings',
  'menu.privacy': 'Privacy',
  'app.dormantTitle': 'Fluistervink is open in another window',
  'app.dormantText': 'Use the app in one place at a time, otherwise they get in each other’s way.',
  'app.dormantContinue': 'Continue here',
  'app.since': 'Since {time}',
  'app.stop': 'Stop',
  'app.confirmStop': 'Stop the session?',
  'app.tuintelLeft': 'Garden count, {time} to go',
  'app.tuintelBefore': 'Garden count: the half hour starts when you start counting',
  'app.tuintelAfter': 'Forgot something? Say it and tap Done',
  'app.tuintelDone': 'Done',

  // Startscherm
  'home.title': 'Ready to go birding?',
  'home.introVoor':
    'Wherever you are: on foot, on a bike, in a hide or in the garden. When you see or hear something, press the button and say it, for example',
  'home.introExample1': '"six Woodpigeons flying over"',
  'home.introOf': 'or',
  'home.introExample2': '"Chaffinch calling"',
  'home.installProblem': 'The app couldn’t sign in ({problem}). Please try again later.',
  'home.staleStopped':
    'Your session from {moment} was still running. After 8 hours without anything said, it stopped by itself.',
  'home.view': 'View',
  'home.toSessions': 'Go to sessions',
  'home.shareTitle': 'Share with the developer?',
  'home.shareText':
    'Fluistervink is new and gets better from what you say. After each session, may the app send the developer what you said (as text), what the app made of it, your corrections, notes and feedback, a log of what the app did, and the locations of your observations? Not the recordings, unless you choose that later yourself. Only the developer can read it; you can switch it off at any time.',
  'home.privacyLink': 'More about privacy',
  'home.shareYes': 'Yes, share',
  'home.shareNo': 'Rather not',
  'home.audioTitle': 'Share your recordings too?',
  'home.audioText':
    'You already share what you say, as text. May the app send the recordings themselves too? Then the developer can hear what the speech recognition gets wrong and make it better. Only the developer can listen to them. Recordings that contain a number sequence or an email address are not sent. You can always change this in Settings.',
  'home.audioYes': 'Yes, share recordings',
  'home.start': 'Start birding',
  'home.startTuintel': 'Garden count: half an hour',
  'home.telweekendTitle': 'This weekend is the Garden Bird Count',
  'home.telweekendText':
    'Count the birds in your garden or from your balcony for half an hour. Afterwards your list is ready for the form.',
  'home.telweekendStart': 'Start the garden count',
  'home.tip':
    'Never tried it? Give it a go in the garden or at the window: one Blackbird is enough.',
  'home.lastSession': 'Last session',

  // Welkom (Welcome.svelte, welcome.ts)
  'welcome.title': 'Welcome to Fluistervink',
  'welcome.lead':
    'Say what you see or hear as you go. Fluistervink takes the notes, so you can keep watching and listening.',
  'welcome.howTalk': 'Press the button and just say it:',
  'welcome.howTalkExample': '"three blackbirds"',
  'welcome.howTrill': 'One short buzz: saved. No need to look at the screen.',
  'welcome.howHome': 'At home you review the list and send it on to waarneming.nl.',
  'welcome.permissionsTitle': 'Microphone and location',
  'welcome.permissionsLeadBefore': 'The first time, your phone asks whether the app may use your',
  'welcome.microphone': 'microphone',
  'welcome.and': 'and',
  'welcome.location': 'location',
  'welcome.permissionsLeadAfter':
    '. Allow it now, so the question doesn’t pop up in the middle of your first observation.',
  'welcome.permissionsHint':
    'The microphone is only on when you ask for it: with the button, or during a count you start yourself. The location puts every observation in the right place.',
  'welcome.permissionsHintApp':
    'While you’re birding, Fluistervink shows a notification; that keeps the app working with your phone in your pocket.',
  'welcome.microphoneStatus': 'Microphone: {status}',
  'welcome.locationStatus': 'Location: {status}',
  'welcome.granted': 'OK',
  'welcome.denied': 'not allowed',
  'welcome.permissionsMissing':
    'Without the microphone you can’t speak anything in, and without location your observations won’t be on the map. You can still switch them on under {path}.',
  'welcome.settingsPathApp': 'your phone’s Settings → Apps → Fluistervink → Permissions',
  'welcome.settingsPathIos': 'your iPhone’s Settings → Apps → Fluistervink',
  'welcome.settingsPathBrowser': 'Chrome: tap the icon to the left of the address → Permissions',
  'welcome.tryTitle': 'Give it a try',
  'welcome.tryLead': 'Say something as if you were outside, for example',
  'welcome.tryExample': '"three blackbirds and a singing robin"',
  'welcome.tryNothingSaved': 'Nothing is saved.',
  'welcome.tuintelLine':
    'Taking part in the Dutch Garden Bird Count (Tuinvogeltelling)? Fluistervink counts along.',
  'welcome.tryExampleTuin': '"two great tits and a blackbird"',
  'welcome.tuintelTitle': 'Garden count',
  'welcome.tuintelLead':
    'Half an hour of counting what is in your garden. Put the phone by the window, tap "Start counting" and say how many you see now, like "three great tits now".',
  'welcome.tuintelHint':
    'Afterwards the highest number per species is ready to copy into the form of the Garden Bird Count.',
  'welcome.tuintelStart': 'Start the garden count',
  'welcome.tuintelSkip': 'Just get started',
  'welcome.shareTitle': 'Will you help?',
  'welcome.shareLead':
    'Fluistervink is new, and the work of a single developer, Stephan. What you say and correct shows where the app still gets things wrong.',
  'welcome.shareText':
    'After each session, may the app send the developer what you said (as text), what the app made of it, your corrections, notes and feedback, a log of what the app did, and the locations of your observations? Not the recordings, unless you choose that later yourself. Only the developer can read it, and you can switch it off at any time.',
  'welcome.asking': 'One moment…',
  'welcome.allow': 'Allow',
  'welcome.start': 'Let’s go',
  'welcome.next': 'Next',
  'welcome.skip': 'Skip',
  'welcome.step': 'Step {i} of {n}',

  // Probeer het eens (TryOut.svelte, tryout.ts)
  'tryout.listening': 'Listening…',
  'tryout.recording': 'Done? Tap again · {s} s',
  'tryout.starting': 'Switching on the microphone…',
  'tryout.again': 'Once more',
  'tryout.tap': 'Tap and say it',
  'tryout.trillNothing': 'Two short buzzes: nothing recognised. Say it again.',
  'tryout.trillUncertain':
    'A short and a long buzz: in a session that means saved, but uncertain. You review it at home.',
  'tryout.trillSaved': 'One short buzz: in a session that means saved.',
  'tryout.micDenied':
    'The app isn’t allowed to use the microphone. You can switch it on under {path}.',
  'tryout.unsupported': 'This browser can’t record.',
  'tryout.heard': 'Fluistervink heard:',
  'tryout.heardNothing': 'Fluistervink didn’t catch anything.',
  'tryout.uncertain': 'uncertain',
  'tryout.note': 'This was just a try: nothing has been saved.',
  'tryout.or': ' or ',
  'tryout.audioLimit': 'The daily limit for speech has been reached. Try again tomorrow.',
  'tryout.messageLimit': 'The daily limit for voice notes has been reached. Try again tomorrow.',
  'tryout.failed': 'That didn’t work just now. Please try again.',
  'tryout.slow': 'That took too long. Please try again.',
  'tryout.offline': 'You have no connection right now. Try again when you’re back online.',

  // Wat is er nieuw? (Changelog.svelte)
  'changelog.title': 'What’s new?',
  'changelog.inDutch': 'The list of changes is only available in Dutch for now.',
  'changelog.version': 'You have version {version}',

  // Herinnering aan de export
  'reminder.unreviewed': {
    one: '1 session from more than a week ago hasn’t been reviewed yet.',
    other: '{n} sessions from more than a week ago haven’t been reviewed yet.',
  },
  'reminder.ready': {
    one: '1 session has been ready for waarneming.nl for a week',
    other: '{n} sessions have been ready for waarneming.nl for a week',
  },
  'reminder.readyEnd': '{text}.',
  'reminder.readyAndUnreviewed': '{text}; {n} not reviewed yet.',

  // Nog aan het vogelen?
  'stillBirding.title': 'Still birding?',
  'stillBirding.text': 'Nothing has been said since {moment}.',
  'stillBirding.keep': 'Yes, carry on',
  'stillBirding.stop': 'No, stop',

  // Bijwerken
  'update.loading': 'Loading new version…',
  'update.updatedTo': 'Updated to version {version}',
  'update.whatsNew': 'What’s new?',

  // Instellingen
  'settings.title': 'Settings',
  'settings.version': 'version {version}',
  'settings.androidApp': 'Android app {version}',
  'settings.iosApp': 'iPhone app {version}',
  'settings.checkUpdate': 'Check for a new version',
  'settings.update.checking': 'Checking for a new version…',
  'settings.update.latest': 'You have the latest version.',
  'settings.update.found': 'New version found, loading it now.',
  'settings.update.deferred': 'A new version is ready. It will load after your session.',
  'settings.update.offline': 'No connection. Try again later.',
  'settings.update.failed': 'Could not check for a new version.',
  'settings.ownerCode': 'Developer code',
  'settings.explain': 'Explanation',
  'settings.codeLabel': 'Code',
  'settings.saveAndTest': 'Save and test',
  'settings.connectedAs': 'Connected as {tester}.',
  'settings.connected': 'Connected to the proxy.',
  'settings.wrongCode': 'That code isn’t right.',
  'settings.signInFailed': 'Can’t sign in: {error}',
  'settings.proxyUnreachable': 'Can’t reach the proxy.',

  // Keuzes
  'prefs.groupUnderstanding': 'What the app understands',
  'prefs.groupField': 'Controls in the field',
  'prefs.groupCounting': 'Counting',
  'prefs.groupReview': 'Review and export',
  'prefs.soortgroepen': 'Other wildlife too',
  'prefs.soortgroepenHint': 'Mammals, reptiles, amphibians, butterflies and dragonflies.',
  'prefs.volumeknop': 'Volume button to speak',
  'prefs.volumeknopHint': 'A Bluetooth selfie button works too.',
  'prefs.volumeknopMore':
    'During a session, pressing a volume button (up or down) starts a recording and the next press stops it. You can’t change the volume with that button during a session. Works with the app on screen; with the screen off only with "Record with the screen off".',
  'prefs.schermAan': 'Keep the screen on during a session',
  'prefs.schermUit': 'Record with the screen off',
  'prefs.oortjesKnop': 'Also the button on your earbuds',
  'prefs.oortjesKnopMore':
    'With the screen off, the button on your earbuds or headphones also starts and stops a recording, just like the volume button. This works best when they are connected only to your phone. A music or podcast app that is open takes the button. To get the button, the app plays a short silent sound; if your headphones are also connected to another device, the music there can briefly stop and the button sometimes does something you don’t expect. If a press right after the screen goes off doesn’t work, press again. The volume button always works.',
  'prefs.oortjesMicrofoon': 'Earbuds microphone',
  'prefs.oortjesMicrofoonHint':
    'Record with the microphone of your earbuds, for when the phone is in your pocket.',
  'prefs.oortjesMicrofoonMore':
    'Works best indoors and without wind; outside, the phone usually hears you better. With Continuous listening and with the screen off, the phone always listens. The app asks for the Nearby devices permission for this; it does not use it to look for other devices.',
  'prefs.oortjesMicrofoonGeweigerd':
    'Without the Nearby devices permission the app cannot hear your earbuds.',
  'prefs.oortjesMicrofoonGeweigerdVoorgoed':
    'Without the Nearby devices permission the app cannot hear your earbuds. You can give it in Android settings → Apps → Fluistervink → Permissions.',
  'prefs.zeldzaamOnzeker': 'Mark rare species as uncertain',
  'prefs.zeldzaamOnzekerMore':
    'If the app picks a species that is rare or very rare on waarneming.nl, the observation is marked uncertain, so you see it at the top when you review at home. Usually it’s a mix-up with a common species.',
  'prefs.exportHerinnering': 'Export reminder',
  'prefs.ebird': 'I use eBird',
  'prefs.ebirdMore':
    'When you stop, the app asks whether you recorded everything, and a session gets an eBird card with the duration and distance. Under Sessions you export the reviewed sessions in one file, which you upload to eBird yourself. Sessions from before you switched this on only count once you answer the question.',
  'prefs.vogelchecklist': 'I use Vogelchecklist',
  'prefs.vogelchecklistMore':
    'For keeping lists on vogelchecklist.nl, a Dutch website. Under Sessions you choose which reviewed sessions become one list together. The app makes a file of them, which you upload to Vogelchecklist yourself.',

  // Back-up
  'backup.title': 'Backup',
  'backup.hint': 'Your sessions are only on this device.',
  'backup.more':
    'A backup saves them as a file, so you can restore them on a new phone or after the app was removed. Put the file somewhere else (Drive, your computer) to be really safe. Recordings are only included for sessions you haven’t reviewed yet.',
  'backup.moreNative':
    'A backup saves them as a file in Downloads, so you can restore them on a new phone or after the app was removed. Put the file somewhere else (Drive, your computer) to be really safe. Recordings are only included for sessions you haven’t reviewed yet.',
  'backup.moreChoose':
    'A backup keeps them as a file, in a place you choose, so you can restore them on a new phone or if the app was removed. Preferably pick a place off the phone (Drive) to be really safe. Recordings are only included for sessions you have not reviewed yet.',
  'backup.last': 'Last backup: {date}.',
  'backup.since': '{sessions} added since.',
  'backup.noneYetOf': 'No backup of your {sessions} yet.',
  'backup.noneYet': 'No backup yet.',
  'backup.make': 'Make a backup',
  'backup.restore': 'Restore a backup',
  'backup.restoreHint': 'Restoring only adds sessions that aren’t here yet.',
  'backup.savedIn': 'Saved in {folder}.',
  'backup.saved': 'Backup saved.',
  'backup.downloaded': 'Backup downloaded.',
  'backup.failed': 'Backup failed: {error}',
  'backup.restoreFailed': 'Restore failed: {error}',

  // Delen
  'share.title': 'Share with the developer',
  'share.hintVoor': 'To improve the recognition. What exactly is shared: see',
  'share.hintNa': '.',
  'share.sessions': 'Share sessions and feedback',
  'share.audio': 'Recordings too (helps to compare speech recognition)',
  'share.now': 'Send now',
  'share.sent': '{what} sent.',
  'share.allSent': 'Everything had already been sent.',
  'share.failed': 'Sending failed: {error}',
  'share.lastSent': 'Last sent: {date}.',
  'share.nothingSent': 'Nothing sent yet.',
  'share.anon': 'Share anonymous numbers per session',
  'share.anonHint': 'Only numbers: not where, when or what you said.',

  // Opnames
  'recordings.title': 'Recordings',
  'recordings.hint': 'If you delete the recordings, the sessions and observations stay.',
  'recordings.onDevice': 'On this device: {recordings}.',
  'recordings.deleteAll': 'Delete all recordings',
  'recordings.none': 'There are no recordings on this device.',
  'recordings.deleted': '{recordings} deleted.',
  'recordings.scopeAll': 'from all sessions',
  'recordings.describe': '{recordings} ({size})',
  'recordings.confirmDelete':
    'Delete {recordings} {scope}? What you said stays as text, and so do the observations. You won’t be able to listen back afterwards.',
  'recordings.sharedAll': {
    one: 'It has already been shared with the developer and stays there. If you want that gone too, ask in your feedback.',
    other:
      'They have already been shared with the developer and stay there. If you want that gone too, ask in your feedback.',
  },
  'recordings.sharedSome': {
    one: '1 of them has already been shared with the developer and stays there. If you want that gone too, ask in your feedback.',
    other:
      '{n} of them have already been shared with the developer and stay there. If you want that gone too, ask in your feedback.',
  },

  // Trektelmodus
  'trektel.label': 'Continuous listening',
  'trektel.wayPress': 'Normally:',
  'trektel.wayPressText': 'you press the button for each sighting and speak it.',
  'trektel.wayListen': 'Continuous listening:',
  'trektel.wayListenText':
    'the microphone stays on and the app processes everything you say, without pressing. Handy when you count from one spot, such as migration counts, in a hide or by a lake. Stay in the same spot; on the move, for example cycling, the normal button works better. Uses more battery.',
  'trektel.hint':
    'Turn this on and a "Start listening" button appears during a session. The normal button keeps working too.',
  'trektel.more1':
    'Silence isn’t sent. In the Android app the volume button stops listening, just like the stop button (not with the screen off).',
  'trektel.more2':
    'The screen stays on while the app keeps listening, which uses battery. If you switch to another app (such as Merlin) or the screen locks, it pauses: the microphone goes off (one long buzz) and back on when you return. After a quarter of an hour away it stops (two long buzzes), and after four hours it stops by itself.',
  'trektel.moreScreenOff':
    'With "Record with the screen off" on (under Controls in the field), the app also keeps listening with the screen locked; only another app using the microphone pauses it then.',
  'trektel.more3':
    'The app processes at most 5 hours of speech a day. Beyond that it stops listening; anything you say after that is kept, and you can have it processed the next day with "Retry".',
  // Sessiescherm
  'session.gpsAccuracy': 'Location ±{m} m',
  'session.gpsSlow': 'No location yet, you can still speak',
  'session.gpsSearching': 'Finding location…',
  'session.gpsDenied': 'No access to location. Allow it in the browser settings.',
  'session.gpsUnavailable': 'Location isn’t available on this device.',
  'session.micStarting': 'Turning on the microphone…',
  'session.trektelStart': 'Start listening',
  'session.trektelStartHint':
    'Continuous listening: the microphone stays on, so you don’t have to keep pressing. For counting from one spot; uses more battery.',
  'session.tuintelStart': 'Start counting',
  'session.tuintelResume': 'Listen again',
  'session.tuintelStartHint':
    'The microphone stays on for half an hour. Say what you see, like "three Great Tits now". Turn off the radio or TV for a moment: the app hears everything that is said.',
  'session.tuintelResumeHint': 'The half hour keeps running.',
  'session.typePlaceholder': 'Or type: six Woodpigeons flying over',
  'session.typeLabel': 'Type what you saw',
  'session.submit': 'Process',
  'session.talk': 'Speak',
  'session.talkStop': 'Stop · {s} s',
  'session.trektelStop': 'Stop listening · {clock}',
  'session.trektelAskStop': 'Stopped listening. Stop the session too?',
  'session.trektelAskStopYes': 'Stop session',
  'session.trektelAskStopNo': 'Keep birding',
  'session.trektelPaused': 'Paused',
  'session.trektelMicStarting': 'Turning on the microphone',
  'session.trektelHearing': 'Hearing speech',
  'session.trektelListening': 'Listening',
  'session.trektelSent': { one: '1 chunk sent', other: '{n} chunks sent' },
  'session.micDenied': 'No access to the microphone. Allow it in the browser settings.',
  'session.micUnsupported': 'This browser can’t record.',
  'session.micFailed': 'The microphone didn’t come on. Tap again.',
  'session.limitAudio': '5 hours have already been spoken today, the daily maximum',
  'session.limitModel':
    'a great many voice notes have already been processed today, the daily maximum',
  'session.trektelStoppedLimit':
    'Stopped listening: {why}. The chunks are kept; tap Retry tomorrow to have them processed.',
  'session.saveFailedFull':
    'Your phone is full: the last recording couldn’t be saved. Free up some space (delete photos or old recordings, for example) and try again.',
  'session.saveFailed': 'The last recording couldn’t be saved. Please try again.',
  'session.trektelTalk':
    'I hear a lot of talking and no birds. That uses up recordings for nothing: tap the stop button if you are doing something else for a while.',
  'session.trektelTalkOk': 'Keep going',
  'session.trektelStoppedSave': 'Stopped listening. {why}',

  // Microfoon
  'mic.headset': 'Listening through your earbuds',
  'mic.phone': 'Listening through the phone, not your earbuds',
  'mic.headsetLost': 'Earbuds disconnected. The phone is listening now.',
  'mic.noPermission':
    'The phone is listening: Fluistervink may not see your earbuds (Nearby devices permission).',

  // Lijst met waarnemingen en uitspraken
  'log.waiting': {
    one: 'No signal: 1 voice note is waiting. It will be processed as soon as there’s a connection.',
    other:
      'No signal: {n} voice notes are waiting. They’ll be processed as soon as there’s a connection.',
  },
  'log.waitingLong': {
    one: 'No signal for over 2 hours: 1 voice note is waiting. It will be processed as soon as there’s a connection.',
    other:
      'No signal for over 2 hours: {n} voice notes are waiting. They’ll be processed as soon as there’s a connection.',
  },
  'log.waitingPaused': {
    one: 'Fluistervink is paused for a moment: 1 voice note is waiting. It will be processed later on its own; you don’t need to do anything.',
    other:
      'Fluistervink is paused for a moment: {n} voice notes are waiting. They will be processed later on their own; you don’t need to do anything.',
  },
  'log.waitingBusy': {
    one: 'Fluistervink is very busy: 1 voice note is waiting. It will be processed later on its own; you don’t need to do anything.',
    other:
      'Fluistervink is very busy: {n} voice notes are waiting. They will be processed later on their own; you don’t need to do anything.',
  },
  'log.retry': 'Try again',
  'log.queued': {
    one: '1 voice note in the queue (see Voice notes)',
    other: '{n} voice notes in the queue (see Voice notes)',
  },
  'log.trektelBacklog':
    'The app kept listening: everything from the last {minutes} minutes is in and is now being processed.',
  'log.observations': 'Observations',
  'log.speciesCount': { one: '1 species', other: '{n} species' },
  'log.observationCount': { one: '1 observation', other: '{n} observations' },
  'log.onlyUncertain': 'Uncertain only ({n})',
  'log.edit': 'Edit observation',
  'log.reviewed': 'Reviewed',
  'log.uncertain': 'Uncertain',
  'log.uncertainBecause': 'Uncertain: {reason}',
  'log.shielded': '{what} on waarneming.nl',
  'log.embargo': 'Embargo until {date}',
  'log.embargoAfter': 'embargo until {date}',
  'obscurity.0': 'Public',
  'obscurity.1': 'Blurred to 1 km',
  'obscurity.5': 'Blurred to 5 km',
  'obscurity.9': 'Hidden',
  'log.note': 'Note: {note}',
  'log.changedByVoice': 'Changed by voice, was: {was}',
  'log.showOnMap': 'Show on the map',
  'log.placedByVoice': 'as spoken',
  'log.placedByHand': 'placed by hand',
  'log.noLocation': 'no location',
  'log.positionOld': 'position {m} min old',
  'log.positionLater': 'position {m} min later',
  'log.discard': 'Remove',
  'log.confirm': 'Correct',
  'log.export': 'Export',
  'log.noUncertainLeft': 'No uncertain observations left.',
  'log.empty': 'Nothing logged yet. Press Speak and say what you see or hear.',
  'log.deleted': 'Deleted ({n})',
  'log.deletedBy.hand': 'deleted by hand',
  'log.deletedBy.voice': 'deleted by voice',
  'log.deletedBy.undo': 'deleted by undo',
  'log.restore': 'Restore',
  'log.notUnderstood': 'Not understood ({n})',
  'log.notUnderstoodHint':
    'The app found no observation in these. Listen back: if there was a bird after all, turn it into an observation.',
  'log.rescue': 'Make it an observation',
  'log.dismiss': 'No observation',
  'log.male': 'male',
  'log.female': 'female',
  'log.utterances': 'Voice notes ({n})',
  'log.utterancesFailed': 'Voice notes ({n}) · {failed} failed',
  'log.audioDeleted': '(recording deleted)',
  'log.recordingOf': 'Recording of {duration}',
  'log.seconds': '{s} s',
  'log.inBackground': '{duration} (app in background)',
  'log.again': 'Retry',
  'log.status.feedback': 'feedback',
  'log.status.undone': 'undone',
  'log.status.waiting': 'waiting for signal',
  'log.status.waitingPaused': 'waiting, paused for a moment',
  'log.status.waitingBusy': 'waiting, it is busy',
  'log.status.queued': 'queued',
  'log.status.transcribing': 'listening…',
  'log.status.processing': 'working…',
  'log.status.failed': 'failed',
  'log.status.ignored': 'not understood',
  'log.status.uncertain': 'uncertain',
  'log.status.done': 'processed',
  // Vorige sessies
  // Jouw bijdrage (Contribution.svelte)
  'contribution.title': 'Your contribution',
  'contribution.period': 'Period',
  'contribution.allTime': 'Since the start',
  'contribution.observations': {
    one: 'observation spoken',
    other: 'observations spoken',
  },
  'contribution.exported': {
    one: '1 of them exported for waarneming.nl',
    other: '{n} of them exported for waarneming.nl',
  },
  'contribution.sessions': 'Sessions',
  'contribution.fieldTime': 'In the field',
  'contribution.species': 'Species',
  'contribution.earliestStart': 'Earliest start',
  'contribution.source':
    'Calculated from the sessions on this phone. If you delete a session, it no longer counts.',
  'contribution.empty':
    'After five sessions with observations you can see here what you have recorded with Fluistervink.',
  'sessions.title': 'Past sessions',
  'sessions.cancel': 'Cancel',
  'sessions.cleanUp': 'Tidy up',
  'sessions.none': 'No sessions yet.',
  'sessions.readyForWaarneming': {
    one: '1 session ready for waarneming.nl',
    other: '{n} sessions ready for waarneming.nl',
  },
  'sessions.howToWaarneming': 'How your observations get to waarneming.nl',
  'sessions.toReview': {
    one: '1 session still to review: open it below and tap "All correct". Then it’s ready for step 1.',
    other:
      '{n} sessions still to review: open them below and tap "All correct". Then they’re ready for step 1.',
  },
  'sessions.step1': 'Export',
  'sessions.step1Hint': 'The app makes one file with all sessions that are ready.',
  'sessions.step1Nothing': 'No session is ready yet.',
  'sessions.exportWaarneming': 'Export',
  'sessions.step2': 'Import at waarneming.nl',
  'sessions.step2Hint':
    'Log in at waarneming.nl, choose the file and import it. Keep the site in Dutch (NL, top right; that’s the default): behaviour and method are in Dutch in the file.',
  'sessions.toImport': 'Go to the waarneming.nl import',
  'import.question': 'Did the import at waarneming.nl work?',
  'import.questionHint':
    'If you choose "No", you can tell us what went wrong. Your answer is included in the anonymous numbers, if those are on.',
  'import.dismiss': 'Close question',
  'sessions.forEbird': { one: '1 session for eBird', other: '{n} sessions for eBird' },
  'sessions.ebirdQuestion': 'Did you record everything you could identify?',
  'sessions.yes': 'Yes',
  'sessions.no': 'No',
  'sessions.notToEbird': 'Not for eBird',
  'sessions.exportEbird': 'Export for eBird',
  'sessions.answerFirst': {
    one: 'First answer the question for 1 session.',
    other: 'First answer the question for {n} sessions.',
  },
  'sessions.ebirdHintVoor': 'Import the file at',
  'sessions.ebirdHintNa':
    'and choose "eBird Record Format (Extended)" under Format. Species eBird doesn’t recognise, you pick there yourself.',
  'sessions.selectHint': 'Tick the sessions you want to delete.',
  'sessions.selectAll': 'Tick all',
  'sessions.selectNone': 'Untick all',
  'sessions.selectExported': 'All exported',
  'sessions.selectEmpty': 'All empty ({n})',
  'sessions.nothingSelected': 'Nothing ticked',
  'sessions.deleteSelected': { one: 'Delete 1 session', other: 'Delete {n} sessions' },
  'sessions.confirmDelete': {
    one: 'Permanently delete 1 session, with all its observations and recordings?',
    other: 'Permanently delete {n} sessions, with all their observations and recordings?',
  },
  'sessions.confirmNotExported': {
    one: 'One of them hasn’t been exported yet.',
    other: '{n} of them haven’t been exported yet.',
  },
  'sessions.confirmDevNotes': {
    one: '1 feedback message will be deleted too.',
    other: '{n} feedback messages will be deleted too.',
  },
  'sessions.confirmUnprocessed': {
    one: '1 voice note hasn’t been processed yet (no signal, for example) and will be lost.',
    other: '{n} voice notes haven’t been processed yet (no signal, for example) and will be lost.',
  },
  'sessions.kindTuintel': 'Garden count',
  'sessions.kindTrektel': 'With continuous listening',
  'sessions.utterances': { one: '1 voice note', other: '{n} voice notes' },
  'sessions.devNotes': { one: '1 feedback message', other: '{n} feedback messages' },
  'sessions.unprocessed': '{n} not processed',
  'sessions.filedAway': {
    one: '1 finished session from over a week ago',
    other: '{n} finished sessions from over a week ago',
  },
  'sessions.badgeWaarneming': 'waarneming.nl ✓',
  'sessions.badgeExported': 'exported',
  'sessions.badgeReady': 'ready',
  'sessions.badgeNotExported': 'not exported',
  'sessions.badgeEbird': 'eBird ✓',
  'sessions.badgeVogelchecklist': 'Vogelchecklist ✓',
  'sessions.when': '{day}, {time}',

  // Eén sessie nalopen
  'past.back': 'Sessions',
  'past.confirmResume': 'Resume this session?',
  'past.confirmDelete':
    'Permanently delete this session, with all its observations and recordings?',
  'past.confirmDeleteNotExported':
    'Permanently delete this session, with all its observations and recordings?\n\nThis session hasn’t been exported yet.',
  'recordings.scopeSession': 'from this session',
  'past.renamePrompt':
    'Name of the session (leave empty for automatic, from the area with the most observations):',
  'past.confirmReady': {
    one: '1 uncertain observation left. It stays uncertain and goes to waarneming.nl as "not certain". Mark the session ready anyway?',
    other:
      '{n} uncertain observations left. They stay uncertain and go to waarneming.nl as "not certain". Mark the session ready anyway?',
  },
  'past.ebirdQuestionLabel': 'Question for eBird',
  'past.forEbird': 'For eBird',
  'past.done': 'Done',
  'past.notNow': 'Not now',

  // Garden count (TuintelResult.svelte, tuintelling.ts)
  'tuintel.title': 'Garden count',
  'tuintel.introVoor':
    'For each species, the highest number you said at once, as Vogelbescherming asks. Submit it yourself at',
  'tuintel.introNa': ', with the date and the time you started.',
  'tuintel.started': 'Started on {date} at {time}',
  'tuintel.none':
    'No birds counted in the garden. A count without birds is still worth submitting.',
  'tuintel.extraTitle': 'Add these yourself with "vogelsoort toevoegen"',
  'tuintel.unknownTitle': 'Choose a species first',
  'tuintel.unknownText':
    'These can’t be submitted as they are. Tap the observation in the list below and choose the species, or untick it.',
  'tuintel.flyoversTitle': 'Flying over, not counted',
  'tuintel.uncertain': 'unsure',
  'tuintel.uncertainHint':
    'Review the unsure ones first: once submitted, a count can’t be corrected.',
  'tuintel.copy': 'Copy',
  'tuintel.copied': 'Copied',
  'tuintel.copyHeader': 'Garden count {date}, started at {time}',
  'tuintel.copyExtra': 'Add yourself:',
  'tuintel.open': 'Open the count form',
  'tuintel.forgotTitle': 'Forgot something?',
  'tuintel.forgotText': "Saw a bird you didn't mention? Say it now and it still counts.",
  'tuintel.forgotButton': 'Add something',

  'past.savedTitle': '✓ Session saved',
  'past.savedText':
    'Everything is safely on your phone. Review the observations and mark the session ready for waarneming.nl.',
  'past.rename': 'Rename',
  'past.when': '{date}, {from}–{to}',
  'past.duration': 'Duration',
  'past.species': 'Species',
  // Met een zacht afbreekstreepje voor een heel smalle telefoon
  'past.observations': 'Obser­vations',
  'past.uncertainCount': '{n} uncertain',
  'past.tuintelExportTitle': 'Also submit to waarneming.nl or eBird?',
  'past.tuintelExportText':
    'Then your garden birds also count towards the distribution maps, all year round. You don’t have to.',
  'past.tuintelExportOpen': 'Show me how',
  'past.readyTitle': 'Finished reviewing?',
  'past.toReadyLabel': 'Go to Finished reviewing, at the bottom',
  'past.exportedOn': 'Exported on {date} at {time}.',
  'past.isReady': 'This session is ready. Export all ready sessions in one go under Sessions.',
  'past.toSessions': 'Go to Sessions',
  'past.notReadyYet': 'Not ready after all',
  'past.unprocessed': {
    one: '1 voice note is still waiting to be processed, for example because there was no signal. That happens by itself once there’s a connection; after that you can mark the session ready.',
    other:
      '{n} voice notes are still waiting to be processed, for example because there was no signal. That happens by itself once there’s a connection; after that you can mark the session ready.',
  },
  'past.uncertainLeft': {
    one: '1 uncertain observation left. Go through it at the top, or tap it in the list.',
    other: '{n} uncertain observations left. Go through them at the top, or tap them in the list.',
  },
  'past.allCorrect': 'All correct, ready for waarneming.nl',
  'past.allCorrectEbird': 'All correct, ready to export',
  'past.readyHint':
    'The observations then count as reviewed. You export sessions that are ready later, in one file, under Sessions.',
  'past.readyHintEbird':
    'The observations then count as reviewed. You export sessions that are ready later, in one file for waarneming.nl and one for eBird, under Sessions.',
  'past.exportOnlyThis': 'Export just this session',
  'past.exportOnlyThisEbird': 'Export just this session for waarneming.nl',
  'past.step1Hint': 'A separate file with only this session, even if it is not ready yet.',
  'past.resume': 'Stopped by accident? Resume',
  'past.deleteRecordings': 'Delete only the recordings',
  'past.delete': 'Delete session',

  // Onzeker nalopen
  'review.title': 'Review uncertain',
  'review.left': '{n} left',
  'review.skippedCount': '{n} skipped',
  'review.whichSpecies': 'Which species was it?',
  'review.edit': 'Edit',
  'review.skip': 'Skip',
  'review.skipped': {
    one: 'Skipped. Edit it in the list, or confirm it at the bottom with "All correct".',
    other: 'Skipped. Edit them in the list, or confirm them at the bottom with "All correct".',
  },
  'review.again': 'Go through again',

  // Samenvatting
  'summary.title': 'Summary',
  'summary.copy': 'Copy',
  'summary.copied': 'Copied',
  'summary.heading': '{title}, {date}: {n} species',
  'summary.reviewedIn': {
    one: '1 observation, reviewed in {time}',
    other: '{n} observations, reviewed in {time}',
  },
  'summary.minutes': { one: '1 minute', other: '{n} minutes' },
  'summary.underAMinute': 'less than a minute',
  // Bewerkformulier
  'editor.species': 'Species',
  'editor.speciesList': 'Species',
  'editor.count': 'Count',
  'editor.chooseSpecies': 'Choose a species from the list.',
  'editor.activity': 'Behaviour',
  'editor.method': 'Method',
  'editor.lifeStage': 'Age/plumage',
  'editor.sex': 'Sex',
  'editor.countingMethod': 'Counting method',
  'editor.more': 'More',
  'editor.location': 'Location',
  'editor.placeByVoice': 'as spoken, ±{m} m',
  'editor.placeByHand': 'placed by hand (±{m} m)',
  'editor.placeGps': 'GPS, ±{m} m',
  'editor.changeLocation': 'Change location',
  'editor.spoken': 'Said: {text}',
  'editor.backToRecorded': 'Back to the recorded spot',
  'editor.backToRecordedNone': 'Back to the recorded spot (no location)',
  'editor.obscurity': 'On waarneming.nl',
  'editor.embargo': 'Embargo until',
  'editor.privateNote': 'Private note (not included in the export)',
  'editor.remarks': 'Remarks for waarneming.nl',
  'editor.uncertain': 'Uncertain',
  'editor.uncertainBecause': 'Uncertain ({reason})',
  'editor.copy': 'Copy',
  'editor.delete': 'Delete',
  'editor.gone':
    'This observation has been deleted in the meantime, by voice for example. You can restore it under "Deleted" in the session.',
  'editor.cancel': 'Cancel',

  // Plek kiezen
  'picker.markerTitle': 'Spot of the observation (drag to move)',
  'picker.tilesFailed':
    'The map won’t load. "Current location" still works; you can tap the map later, when you have signal again.',
  'picker.tilesFailedOffline':
    'The map won’t load: no signal. "Current location" still works; you can tap the map later, when you have signal again.',
  'picker.hint': 'Tap the map or drag the dot to where the bird was.',
  'picker.locating': 'Finding your spot…',
  'picker.here': 'Current location',
  'unplaced.question': {
    one: 'Where were you standing? The observation without a location goes there.',
    other: 'Where were you standing? All {n} observations without a location go there.',
  },
  'unplaced.choose': { one: 'Choose a spot', other: 'Choose a spot for all {n}' },

  // Kaart van een sessie
  'map.zoomIn': 'Zoom in',
  'map.uncertain': '(uncertain)',
  'map.uncertainTitle': 'uncertain',
  'map.mapsApp': 'maps app',
  'map.accuracy': '± {m} m · ',
  'map.clusterCount': '{n} observations',
  'map.clusterCountScreenReader': ' observations',
  'map.withoutLocation': {
    one: '1 observation without a location isn’t on the map.',
    other: '{n} observations without a location aren’t on the map.',
  },
  'map.reload': 'Reload map',

  // Soortgroepen
  'group.1': 'Birds',
  'group.2': 'Mammals',
  'group.3': 'Reptiles and amphibians',
  'group.4': 'Butterflies',
  'group.5': 'Dragonflies',
  'group.16': 'Beetles',
  'group.15': 'Bugs',
  'group.17': 'Bees, wasps and ants',
  'group.8': 'Moths',
  'group.14': 'Grasshoppers and crickets',
  'group.18': 'Hoverflies',

  // Zeldzaamheid
  'rarity.1': 'common',
  'rarity.2': 'fairly common',
  'rarity.3': 'rare',
  'rarity.4': 'very rare',
  // eBird bij een sessie
  'ebird.title': 'eBird',
  'ebird.duration': 'Duration',
  'ebird.minutes': '{n} min',
  'ebird.protocol': 'Protocol',
  'ebird.protocolAutomatic': 'Automatic: {protocol}',
  'ebird.protocol.Stationary': 'Stationary',
  'ebird.protocol.Traveling': 'Traveling',
  'ebird.protocol.Incidental': 'Incidental',
  'ebird.distance': 'Distance in km',
  'ebird.distancePlaceholder': 'e.g. 3.5',
  'ebird.miles': '{miles} miles for eBird.',
  'ebird.measured': 'Measured: {km} km.',
  'ebird.backToMeasured': 'Back to measured',
  'ebird.notMeasured': 'Not measured (session from before 11 November).',
  'ebird.skip': 'This session doesn’t need to go to eBird',
  'ebird.skipHint': 'It then won’t be included in "Export for eBird" on the Sessions screen.',
  'ebird.exportedOn': 'Exported on {date}.',
  'ebird.answerFirst': 'First answer the question above.',
  'ebird.importHintVoor': 'Import the file at',
  'ebird.importHintNa':
    'and choose "eBird Record Format (Extended)" under Format: eBird picks the other format itself, and then the import fails with "Missing location name". Species eBird doesn’t recognise, you pick there yourself.',
  'checklist.complete': 'Did you record everything you could identify?',
  'checklist.completeHint':
    'That doesn’t mean you counted every bird, just that you didn’t deliberately leave out a species.',
  'checklist.observers': 'Number of observers',
  'checklist.fewer': 'One fewer',
  'checklist.more': 'One more',

  // Na een export
  'export.continue': 'Export anyway?',
  'export.saveFailed': 'Couldn’t save: {error}',
  'export.toDownloads': 'Goes to Downloads.',
  'export.changePlace': 'change',
  'export.savedIn': 'The file is in {folder}.',
  'export.obscurityLater': {
    one: '1 observation was to be hidden or blurred to 5 km: the waarneming.nl import only knows "obscured". Set it there yourself after importing.',
    other:
      '{n} observations were to be hidden or blurred to 5 km: the waarneming.nl import only knows "obscured". Set them there yourself after importing.',
  },
  'export.excluded': '{n} unticked and not exported.',
  'export.noneWithLocation': 'No observations with a location to export.',
  'export.uncertain': {
    one: '1 observation is still uncertain and goes in as "not certain".',
    other: '{n} observations are still uncertain and go in as "not certain".',
  },
  'export.earlierThis':
    'This session has been exported before. Waarneming.nl rejects the whole import if it contains an observation that has already been entered.',
  'export.earlierSome':
    '{n} of these sessions have been exported before. Waarneming.nl rejects the whole import if it contains an observation that has already been entered.',
  'export.done': {
    one: '1 observation exported.',
    other: '{n} observations exported.',
  },
  'export.doneFromSessions': {
    one: '1 observation from {sessions} sessions exported.',
    other: '{n} observations from {sessions} sessions exported.',
  },
  'export.skippedNoLocation': '{n} without a location skipped; enter those by hand.',
  'export.unknownSpecies': {
    one: '1 observation with a species the app no longer knows skipped; enter it by hand.',
    other: '{n} observations with a species the app no longer knows skipped; enter those by hand.',
  },
  'ebirdExport.sessionPrefix': '{name}: ',
  'ebirdExport.defaultSessionName': 'Session',
  'ebirdExport.needComplete': '{prefix}first say whether you recorded everything.',
  'ebirdExport.needDistance': '{prefix}a traveling count needs a distance.',
  'ebirdExport.long':
    '{prefix}longer than 8 km. eBird recommends shorter traveling counts; you can still split it on eBird.',
  'ebirdExport.midnight': '{prefix}runs past midnight and becomes one checklist on the start date.',
  'ebirdExport.uncertain': {
    one: '1 observation is still uncertain. eBird has no "not certain": it goes in as a normal record.',
    other:
      '{n} observations are still uncertain. eBird has no "not certain": they go in as normal records.',
  },
  'ebirdExport.notReady': 'Not ready for eBird yet:',
  'ebirdExport.none': 'No observations to export.',
  'ebirdExport.earlierThis':
    'This session has been exported for eBird before. Don’t import it twice.',
  'ebirdExport.earlierSome':
    '{n} of these sessions have been exported for eBird before. Don’t import them twice.',
  'ebirdExport.done': {
    one: '1 species exported for eBird.',
    other: '{n} species exported for eBird.',
  },
  'ebirdExport.notBirds': {
    one: '1 observation of other wildlife left out: eBird is for birds only.',
    other: '{n} observations of other wildlife left out: eBird is for birds only.',
  },
  'ebirdExport.shielded': {
    one: '1 hidden observation left out: eBird cannot hide observations.',
    other: '{n} hidden observations left out: eBird cannot hide observations.',
  },

  // Vogelchecklist
  'vogelchecklist.forList': 'For Vogelchecklist',
  'vogelchecklist.chooseHint': 'The ticked sessions become one list together.',
  'vogelchecklist.earlier': {
    one: 'Choose from 1 earlier session',
    other: 'Choose from {n} earlier sessions',
  },
  'vogelchecklist.chooseFirst': 'Tick a session first',
  'vogelchecklist.export': 'Export for Vogelchecklist',
  'vogelchecklist.exportSessions': {
    one: 'Export 1 session for Vogelchecklist',
    other: 'Export {n} sessions for Vogelchecklist',
  },
  'vogelchecklist.hintBefore': 'Upload the file at',
  'vogelchecklist.hintAfter':
    'when you create a new checklist there. Counts, sex and plumage are not included; for each species the first observation sets the time, place and note.',
  'vogelchecklistExport.none': 'No observations to export.',
  'vogelchecklistExport.done': {
    one: '1 species exported for Vogelchecklist.',
    other: '{n} species exported for Vogelchecklist.',
  },
  'vogelchecklistExport.uncertain': {
    one: '1 uncertain observation left out: Vogelchecklist has no "not certain".',
    other: '{n} uncertain observations left out: Vogelchecklist has no "not certain".',
  },
  'vogelchecklistExport.shielded': {
    one: '1 hidden observation left out: Vogelchecklist cannot hide observations.',
    other: '{n} hidden observations left out: Vogelchecklist cannot hide observations.',
  },
  'vogelchecklistExport.notBirds': {
    one: '1 observation of other wildlife left out: Vogelchecklist is for birds only.',
    other: '{n} observations of other wildlife left out: Vogelchecklist is for birds only.',
  },
  'vogelchecklistExport.noLocation': {
    one: '1 observation without a location left out.',
    other: '{n} observations without a location left out.',
  },

  // Back-up terugzetten
  'import.none': 'No new sessions found.',
  'import.added': {
    one: '1 session restored, under Past sessions.',
    other: '{n} sessions restored, under Past sessions.',
  },
  'import.skipped': { one: '1 was already here.', other: '{n} were already here.' },
  'import.feedback': '{n}× separate feedback restored.',
  'import.notOurs': 'This isn’t a Fluistervink export.',
  'import.invalid': 'Invalid export: {what}',
  // Feedback
  'notes.title': 'Feedback',
  'notes.copy': 'Copy as Markdown',
  'notes.copied': 'Copied ✓',
  'notes.introVoor': 'What struck you about the app? Type it below.',
  'notes.introSharing':
    'Feedback goes straight to the developer, or after you stop during a session.',
  'notes.introNotSharingVoor': 'Feedback goes to the developer if you switch on sharing (',
  'notes.introNotSharingNa': ').',
  'notes.introNa': 'Sent feedback stays here; you can always remove it.',
  'notes.placeholder': 'What struck you? For example: it didn’t recognise Bar-tailed Godwit',
  'notes.label': 'New feedback',
  'notes.add': 'Add',
  'notes.location': 'location',
  'notes.sent': 'sent ✓',
  'notes.afterSession': 'sent after the session',
  'notes.notSent': 'not sent yet',
  'notes.none': 'No feedback yet.',
  'notes.allSent': 'All feedback has been sent.',
  'notes.earlier': 'Sent earlier ({n})',
  'notes.confirmDelete': 'Remove this feedback?\n\n"{text}"',

  // Fouten bij verbinding en aanmelden
  'error.proxyUnreachable': 'Can’t reach the proxy',
  'error.offline': 'No internet connection',
  'error.captivePortal': 'No answer from the proxy (a wifi login page?)',
  'error.noCodeSignIn': 'Signing in without a code is switched off; enter a code',
  'error.turnstileLoad': 'Couldn’t load the Cloudflare check',
  'error.turnstileSlow': 'The Cloudflare check took too long',
  'error.turnstileFailed': 'The Cloudflare check failed ({code})',
  'error.transcribePrefix': 'Speech recognition: {message}',
  'error.timeout': 'Timed out: no answer within {s} s',
  'error.audioLimit': 'Daily limit reached: 5 hours of speech today already. Try again tomorrow.',
  'error.messageLimit':
    'Daily limit reached: a great many voice notes processed today already. Try again tomorrow.',
  'error.tooMany': 'Too many requests in a row; try again in a moment',
  'error.unauthorized': 'Invalid or missing access code or installation',
  'error.proxyInternal': 'Internal error in the proxy',
  'error.refused': 'Request refused (HTTP {status})',
  'error.modelRefused': 'The model refused to process the voice note',
  'error.modelTruncated': 'The model did not finish its answer, so nothing was saved. Try again.',
  'error.recordingUnreadable': 'The recording can no longer be read',
  'error.interrupted': 'Processing kept being interrupted. The recording has been kept.',
  'error.unknownSpecies': '{tool}: unknown species ID {id}',
  'error.invalidCount': '{tool}: invalid count {count}',
  'error.invalidAddCount': '{tool}: invalid count to add {count}',
  'error.invalidCode': '{tool}: invalid code',
  'error.missingSpeciesOrCount': '{tool}: species or count missing',
  'error.unknownRef': '{tool}: reference #{ref} doesn’t exist',
  'error.unknownTool': 'unknown tool {tool}',

  // Locatie
  'location.unsupported': 'This phone or browser doesn’t give a location.',
  'location.denied':
    'The app isn’t allowed to use your location. Switch it on in your phone’s settings.',
  'location.notFound': 'Couldn’t find where you are. Try again outside, or tap the map.',
  'location.notFoundOffline':
    'Couldn’t find where you are: without signal the GPS sometimes takes minutes. Tap the map, or try again later.',

  // Afspelen
  'player.pause': 'Pause recording',
  'player.play': 'Play recording',

  // Trektelling
  'trektel.leave': 'Listening stops on another screen. Leave anyway?',
  'trektel.micNotBack':
    'Stopped listening: the microphone wouldn’t come back on. Start again; what you already said has been kept.',
  'trektel.micLost':
    'Stopped listening: the microphone dropped out. Start again; what you already said has been kept.',
  'trektel.micFailed': 'The microphone won’t come on.',

  // Waarom de app een waarneming onzeker maakt
  'reason.rare': 'Rare species ({species}): is that right?',
  'reason.accidental': 'Recorded by accident? {s} s recording, heard: "{transcript}"',
  'reason.notUnderstood': 'Not understood, heard: "{transcript}". Choose the species',
  'reason.belowOne': '{base} − {minus} isn’t possible: set to 1',
  'reason.onlyNumber':
    'Only heard "{transcript}"; perhaps "a …" (new observation). Was {count} × {species}',
  'reason.vagrant': 'Vagrant, not in the standard list (said: "{named}")',
  'reason.insect': 'Insect, looked up (said: "{named}")',
  'reason.embargoNoDate': 'Under embargo, but without a date: choose the date',
  'reason.place': 'Spot mentioned: "{text}"; put it on the map',

  // Zeemeeuwen
  'gulls.label': 'There’s no such thing as a seagull',
  'gulls.shout': 'SEAGULL?!',
  'gulls.notExist': 'There’s no such thing as a seagull.',
  'gulls.which': 'Herring Gull? Black-headed Gull? Common Gull? Great Black-backed Gull?',
  'gulls.hint': 'Tap to calm the gulls',

  // Just a buzzard and the lifer
  'egg.hint': 'Tap to carry on',
  'buizerd.label': 'Just a buzzard',
  'buizerd.cry': 'PEE-YOO!',
  'buizerd.hashtag': '#justabuzzard',
  'buizerd.message': 'It’s always a buzzard.',
  'lifer.label': 'A lifer',
  'lifer.shout': 'LIFER!',
  'lifer.congrats': 'Congratulations on your new species!',
};
