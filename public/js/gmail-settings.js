/** Nessuna connessione Gmail nell’edizione pubblica. */
import {openDialog} from './ui.js';
import {uiMarkup} from './i18n.js';
export const consumeGmailResult=()=>'';
export function gmailSettingsDialog(){openDialog('Email simulate',uiMarkup('<p>La DEMO non collega caselle email e non invia messaggi reali.</p>'));}
