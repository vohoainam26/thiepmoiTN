const SHEET_NAMES = {
  invites: "Invites",
  responses: "Responses",
};

const INVITE_HEADERS = [
  "id",
  "guestName",
  "graduateName",
  "honorific",
  "eventDate",
  "eventTime",
  "venue",
  "address",
  "message",
  "primaryPhone",
  "familyPhone",
  "createdAt",
  "eventEndTime",
  "musicFileId",
  "musicTitle",
];

const RESPONSE_HEADERS = [
  "responseId",
  "inviteId",
  "inviteGuestName",
  "respondentName",
  "attendance",
  "emoji",
  "avatar",
  "message",
  "submittedAt",
];

function doGet(e) {
  const params = (e && e.parameter) || {};
  if (params.action === "getMusic" && params.inviteId) {
    try { return json_(getMusic_(params.inviteId)); }
    catch (error) { return json_({ ok: false, error: error.message || "Không thể tải nhạc." }); }
  }
  if (params.action === "getInvite" && params.id) {
    const invite = findRowAsObject_(getSheet_(SHEET_NAMES.invites, INVITE_HEADERS), INVITE_HEADERS, params.id);
    return json_({ ok: Boolean(invite), data: invite || null });
  }
  if (params.action === "listResponses" && params.inviteId) {
    return json_({ ok: true, data: listResponses_(params.inviteId) });
  }
  try {
    spreadsheet_().getName();
    return json_({ ok: true, service: "graduation-invites", features: ["music"] });
  } catch (error) {
    return json_({ ok: false, error: error.message || "Không mở được Google Sheet." });
  }
}

function doPost(e) {
  try {
    const body = parseBody_(e);
    const action = body.action;

    if (action === "createInvite") {
      return json_(createInvite_(body));
    }

    if (action === "submitResponse") {
      return json_(submitResponse_(body));
    }

    return json_({ ok: false, error: "Hành động không hợp lệ." });
  } catch (error) {
    return json_({ ok: false, error: error.message || "Không thể lưu dữ liệu." });
  }
}

function createInvite_(body) {
  const sheet = getSheet_(SHEET_NAMES.invites, INVITE_HEADERS);
  const id = clean_(body.id, 64) || Utilities.getUuid().replace(/-/g, "").slice(0, 16);
  const guestName = clean_(body.guestName);
  const eventTime = clean_(body.eventTime, 5);
  const eventEndTime = clean_(body.eventEndTime, 5);
  if (!guestName) throw new Error("Thiếu tên khách mời.");
  if (!/^\d{2}:\d{2}$/.test(eventTime) || !/^\d{2}:\d{2}$/.test(eventEndTime) || eventEndTime <= eventTime) {
    throw new Error("Khung giờ mời không hợp lệ.");
  }
  const music = body.musicFile ? saveMusic_(body.musicFile, id) : { fileId: "", title: "" };
  const row = [
    id,
    guestName,
    clean_(body.graduateName),
    clean_(body.honorific),
    clean_(body.eventDate),
    eventTime,
    clean_(body.venue),
    clean_(body.address),
    clean_(body.message, 2000),
    clean_(body.primaryPhone, 40),
    clean_(body.familyPhone, 40),
    now_(),
    eventEndTime,
    music.fileId,
    music.title,
  ];

  const existing = findRow_(sheet, INVITE_HEADERS, id);
  sheet.getRange(existing || sheet.getLastRow() + 1, 1, 1, row.length)
    .setNumberFormat("@")
    .setValues([row]);
  return { ok: true, id: id, musicFileId: music.fileId, musicTitle: music.title };
}

function saveMusic_(musicFile, inviteId) {
  const mimeType = clean_(musicFile.mimeType, 80);
  if (!["audio/mpeg", "audio/mp4", "audio/ogg", "audio/wav", "audio/x-wav"].includes(mimeType)) {
    throw new Error("Định dạng nhạc không được hỗ trợ.");
  }
  const base64 = String(musicFile.base64 || "");
  if (!base64 || base64.length > 7000000 || !/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) {
    throw new Error("File nhạc không hợp lệ hoặc lớn hơn 5 MB.");
  }
  const bytes = Utilities.base64Decode(base64);
  if (bytes.length > 5 * 1024 * 1024) throw new Error("File nhạc lớn hơn 5 MB.");
  const name = clean_(musicFile.name, 120) || "Nhạc nền";
  const blob = Utilities.newBlob(bytes, mimeType, "ThiepMoi-" + inviteId + "-" + name);
  const file = DriveApp.createFile(blob);
  return { fileId: file.getId(), title: name.replace(/\.[^.]+$/, "") };
}

function getMusic_(inviteId) {
  const invite = findRowAsObject_(getSheet_(SHEET_NAMES.invites, INVITE_HEADERS), INVITE_HEADERS, inviteId);
  if (!invite || !invite.musicFileId) throw new Error("Thiệp này không có nhạc nền.");
  const blob = DriveApp.getFileById(invite.musicFileId).getBlob();
  return { ok: true, mimeType: blob.getContentType(), base64: Utilities.base64Encode(blob.getBytes()) };
}

function submitResponse_(body) {
  const sheet = getSheet_(SHEET_NAMES.responses, RESPONSE_HEADERS);
  const inviteId = clean_(body.inviteId, 64);
  if (!inviteId) throw new Error("Thiếu mã thiệp.");

  const row = [
    Utilities.getUuid(),
    inviteId,
    clean_(body.inviteGuestName),
    clean_(body.respondentName),
    clean_(body.attendance, 32),
    clean_(body.emoji, 200),
    clean_(body.avatar, 64),
    clean_(body.message, 2000),
    now_(),
  ];
  sheet.appendRow(row);
  return { ok: true, message: "Đã lưu phản hồi." };
}

function listResponses_(inviteId) {
  const sheet = getSheet_(SHEET_NAMES.responses, RESPONSE_HEADERS);
  if (sheet.getLastRow() < 2) return [];
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, RESPONSE_HEADERS.length).getValues();
  return rows
    .filter((row) => String(row[1]) === String(inviteId) && String(row[6]).trim())
    .slice(-50)
    .reverse()
    .map((row) => RESPONSE_HEADERS.reduce((result, header, index) => {
      result[header] = row[index];
      return result;
    }, {}));
}

function getSheet_(name, headers) {
  const spreadsheet = spreadsheet_();
  let sheet = spreadsheet.getSheetByName(name);
  if (!sheet) sheet = spreadsheet.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  } else {
    const existingHeaders = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    headers.forEach((header, index) => {
      if (!existingHeaders[index]) sheet.getRange(1, index + 1).setValue(header);
    });
  }
  return sheet;
}

function findRow_(sheet, headers, id) {
  if (sheet.getLastRow() < 2) return null;
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues();
  const index = values.findIndex((row) => String(row[0]) === String(id));
  return index === -1 ? null : index + 2;
}

function findRowAsObject_(sheet, headers, id) {
  const rowNumber = findRow_(sheet, headers, id);
  if (!rowNumber) return null;
  const values = sheet.getRange(rowNumber, 1, 1, headers.length).getValues()[0];
  const timeZone = spreadsheet_().getSpreadsheetTimeZone();
  return headers.reduce((result, header, index) => {
    const value = values[index];
    result[header] = value instanceof Date
      ? Utilities.formatDate(value, timeZone, header === "eventDate" ? "yyyy-MM-dd" : header === "eventTime" || header === "eventEndTime" ? "HH:mm" : "yyyy-MM-dd HH:mm:ss")
      : value;
    return result;
  }, {});
}

function parseBody_(e) {
  const raw = e && e.postData && e.postData.contents;
  if (raw) return JSON.parse(raw);
  return (e && e.parameter) || {};
}

function spreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if (!id) throw new Error("Thiếu Script Property SPREADSHEET_ID.");
  return SpreadsheetApp.openById(id);
}

function clean_(value, maxLength) {
  const limit = maxLength || 500;
  return String(value == null ? "" : value).trim().slice(0, limit);
}

function now_() {
  return Utilities.formatDate(new Date(), "Asia/Ho_Chi_Minh", "yyyy-MM-dd HH:mm:ss");
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
