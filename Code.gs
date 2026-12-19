/**
 * Inqüiline — Darktime Playback Minute Counter (Google Apps Script)
 *
 * Setup:
 * 1. Paste into your Google Sheet's Apps Script (Code.gs) and save.
 * 2. Deploy -> Manage deployments -> Edit -> New version -> Deploy.
 *    (Only requires Google Sheets permission; no Gmail needed.)
 */

const SHEET_NAME = 'Playback';

function doPost(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return ContentService.createTextOutput('busy');
  }

  try {
    const payload = JSON.parse(e.postData.contents || '{}');
    const seconds = Number(payload.seconds) || 0;
    const track = String(payload.track || 'unknown').trim();

    if (seconds <= 0 || seconds > 120) {
      return ContentService.createTextOutput('ignored');
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow(['Total Seconds', 'Total Minutes', 'Last Track', 'Last Updated']);
      sheet.appendRow([0, 0, '', '']);
    }

    const prevSeconds = Number(sheet.getRange(2, 1).getValue()) || 0;
    const nextSeconds = prevSeconds + seconds;
    const nextMinutes = Math.round((nextSeconds / 60) * 100) / 100;

    sheet.getRange(2, 1, 1, 4).setValues([[nextSeconds, nextMinutes, track, new Date()]]);
    return ContentService.createTextOutput('ok');
  } catch (err) {
    return ContentService.createTextOutput('error');
  } finally {
    lock.releaseLock();
  }
}
