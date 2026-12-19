/**
 * Inqüiline — Darktime Playback Minute Counter (Google Apps Script)
 *
 * Logs total playback and per-track playback in the "Playback" sheet.
 * Paste into Code.gs -> Deploy -> Manage deployments -> Edit -> New version -> Deploy.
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
    const track = String(payload.track || 'Unknown').trim();

    if (seconds <= 0 || seconds > 120) {
      return ContentService.createTextOutput('ignored');
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow(['Track', 'Seconds', 'Minutes', 'Last Updated']);
      sheet.appendRow(['TOTAL', 0, 0, '']);
    }

    const now = new Date();
    updateRow(sheet, 'TOTAL', seconds, now);
    updateRow(sheet, track, seconds, now);

    return ContentService.createTextOutput('ok');
  } catch (err) {
    return ContentService.createTextOutput('error');
  } finally {
    lock.releaseLock();
  }
}

function updateRow(sheet, label, addSeconds, now) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const labels = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < labels.length; i++) {
      if (String(labels[i][0]).trim() === label) {
        const row = i + 2;
        const prevSec = Number(sheet.getRange(row, 2).getValue()) || 0;
        const nextSec = prevSec + addSeconds;
        const nextMin = Math.round((nextSec / 60) * 100) / 100;
        sheet.getRange(row, 2, 1, 3).setValues([[nextSec, nextMin, now]]);
        return;
      }
    }
  }
  const min = Math.round((addSeconds / 60) * 100) / 100;
  sheet.appendRow([label, addSeconds, min, now]);
}
