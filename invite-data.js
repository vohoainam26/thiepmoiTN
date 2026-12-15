(function () {
  const fields = [
    "guestName", "graduateName", "honorific", "eventDate", "eventTime",
    "eventEndTime", "venue", "address", "message", "primaryPhone", "familyPhone",
    "musicFileId", "musicTitle", "musicUrl",
    ...window.InviteFonts.fields,
  ];

  function date(value) {
    const text = String(value || "").trim();
    const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
    if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
    const local = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
    if (local) return `${local[3]}-${local[2].padStart(2, "0")}-${local[1].padStart(2, "0")}`;
    return "";
  }

  function time(value) {
    const text = String(value || "").trim();
    const match = /^(\d{1,2}):(\d{2})/.exec(text) || /T(\d{2}):(\d{2})/.exec(text);
    if (!match) return "";
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return "";
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }

  function normalize(raw, defaults = {}) {
    const value = { ...defaults };
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return value;
    fields.forEach((field) => {
      if (raw[field] !== undefined && raw[field] !== null) {
        value[field] = String(raw[field]).trim();
      }
    });
    value.eventDate = date(value.eventDate) || date(defaults.eventDate);
    value.eventTime = time(value.eventTime);
    value.eventEndTime = time(value.eventEndTime);
    ["titleFont", "graduateFont", "guestFont"].forEach((field) => {
      if (value[field] && !window.InviteFonts.has(value[field])) value[field] = defaults[field] || "";
    });
    window.InviteFonts.fields.filter((field) => field.endsWith("Uppercase") || field.endsWith("Bold")).forEach((field) => {
      if (value[field] !== undefined) value[field] = value[field] === "true" ? "true" : "false";
    });
    if (value.eventTime && value.eventEndTime && value.eventEndTime <= value.eventTime) {
      value.eventEndTime = "";
    }
    return value;
  }

  function encode(value) {
    const bytes = new TextEncoder().encode(JSON.stringify(normalize(value)));
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decode(value) {
    if (!value || value.length > 5000) return null;
    try {
      const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
      const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
      return normalize(JSON.parse(new TextDecoder().decode(bytes)));
    } catch (_error) {
      return null;
    }
  }

  window.InviteData = Object.freeze({ normalize, encode, decode });
})();
