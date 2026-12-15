(async function () {
const defaults = {
  guestName: "Khách quý",
  graduateName: "Lê Thị Phương Hảo",
  honorific: "Tân cử nhân",
  eventDate: "2026-12-27",
  eventTime: "",
  eventEndTime: "",
  venue: "TRƯỜNG ĐH GTVT HCM",
  address: "Số 2, đường Võ Oanh, phường Thạnh Mỹ Tây, TP. Hồ Chí Minh",
  message: "Sự hiện diện của bạn là niềm vinh hạnh của chúng tôi!",
  primaryPhone: "0974530283",
  familyPhone: "0373941281",
  titleFont: "Bricolage Grotesque",
  titleUppercase: "false",
  titleBold: "true",
  graduateFont: "Bricolage Grotesque",
  graduateUppercase: "false",
  graduateBold: "false",
  guestFont: "Momo Signature",
  guestUppercase: "false",
  guestBold: "false",
};

const apiUrl = String(window.APP_CONFIG?.apiUrl || "").trim().replace(/\/$/, "");
const query = new URLSearchParams(window.location.search);
const inviteId = query.get("id") || "";
const previewMode = query.get("preview") === "1";

async function loadInvite() {
  let invites = {};
  try {
    invites = JSON.parse(localStorage.getItem("graduation-invites") || "{}");
  } catch (error) {
    console.warn("Không thể đọc danh sách thiệp trên thiết bị này.", error);
  }
  const localInvite = inviteId ? invites[inviteId] || {} : {};
  const linkedInvite = window.InviteData.decode(query.get("card"));
  const fallbackInvite = window.InviteData.normalize({ ...localInvite, ...linkedInvite }, defaults);
  const linkedTypography = Object.fromEntries(window.InviteFonts.fields
    .filter((field) => linkedInvite?.[field] !== undefined)
    .map((field) => [field, linkedInvite[field]]));

  if (apiUrl && inviteId) {
    try {
      const response = await fetch(`${apiUrl}?action=getInvite&id=${encodeURIComponent(inviteId)}`);
      const result = await response.json();
      if (result.ok && result.data) {
        const remoteInvite = window.InviteData.normalize({ ...result.data, ...linkedTypography }, defaults);
        invites[inviteId] = remoteInvite;
        try { localStorage.setItem("graduation-invites", JSON.stringify(invites)); } catch (_error) { /* URL còn chứa dữ liệu dự phòng. */ }
        return remoteInvite;
      }
    } catch (error) {
      console.warn("Không thể tải dữ liệu thiệp từ Google Sheets.", error);
    }
  }

  return fallbackInvite;
}

let invite = await loadInvite();
let eventTimestamp = 0;

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
}

function setLink(selector, value, label = value) {
  const element = document.querySelector(selector);
  if (!element) return;
  element.href = value;
  element.textContent = label;
}

function formatDate(value, withMonthName = false) {
  const date = new Date(`${value}T00:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return "Ngày tổ chức";
  if (withMonthName) {
    return new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "long", year: "numeric" }).format(date);
  }
  const [year, month, day] = value.split("-");
  return `${day}.${month}.${year}`;
}

function weekday(value, uppercase = false) {
  const date = new Date(`${value}T00:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return "Ngày tổ chức";
  const text = new Intl.DateTimeFormat("vi-VN", { weekday: "long" }).format(date);
  return uppercase ? text.toUpperCase() : text.charAt(0).toUpperCase() + text.slice(1);
}

function renderInvite(data) {
  invite = window.InviteData.normalize(data, defaults);
  const longDate = formatDate(invite.eventDate, true);
  const dayName = weekday(invite.eventDate);
  eventTimestamp = new Date(`${invite.eventDate}T${invite.eventTime || "00:00"}:00+07:00`).getTime();

  document.title = `Happy Graduation · ${invite.graduateName}`;
  setText("#cover-initial", (invite.graduateName || "L").trim().charAt(0).toUpperCase() || "L");
  setText("#cover-watermark", (invite.graduateName || "L").trim().charAt(0).toUpperCase() || "L");
  setText("#cover-graduate", invite.graduateName);
  setText("#cover-guest", invite.guestName || "Khách quý");
  setText("#invitation-title", invite.graduateName);
  document.querySelector("#invitation-title")?.classList.toggle("is-long", (invite.graduateName || "").length > 12);
  setText("#invite-guest", invite.guestName || "Khách quý");
  window.InviteFonts.apply(document.querySelector(".festia-event-title > span"), invite.titleFont, invite.titleUppercase, invite.titleBold, 400, "Bricolage Grotesque");
  window.InviteFonts.apply(document.querySelector("#invitation-title"), invite.graduateFont, invite.graduateUppercase, invite.graduateBold, 500, "Bricolage Grotesque");
  window.InviteFonts.apply(document.querySelector("#invite-guest"), invite.guestFont, invite.guestUppercase, invite.guestBold, 400, "Momo Signature");
  setText("#hero-weekday", dayName.toUpperCase());
  setText("#hero-date", longDate);
  const heroTime = document.querySelector("#hero-time");
  if (heroTime) {
    heroTime.hidden = !invite.eventTime;
    heroTime.textContent = invite.eventTime
      ? (invite.eventEndTime ? `Khung giờ: ${invite.eventTime} – ${invite.eventEndTime}` : `Bắt đầu lúc ${invite.eventTime}`)
      : "";
  }
  setText("#hero-venue", invite.venue);
  setText("#hero-address", invite.address);
  setText("#hero-message", invite.message);
  setText("#card-date", longDate);
  setText("#card-weekday", dayName);
  setText("#card-venue", invite.venue);
  setText("#card-address", invite.address.split(",")[0]);
  setLink("#hero-primary-phone", `tel:${invite.primaryPhone}`, `◉  ${invite.primaryPhone}`);
  setLink("#hero-family-phone", `tel:${invite.familyPhone}`, invite.familyPhone);
  setLink("#card-primary-phone", `tel:${invite.primaryPhone}`, invite.primaryPhone);
  setLink("#card-family-phone", `tel:${invite.familyPhone}`, `${invite.familyPhone} · Anh Hồng`);
  const mapLink = document.querySelector(".festia-map, .clean-detail--place a, .hero-detail--place a");
  if (mapLink) mapLink.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${invite.venue}, ${invite.address}`)}`;
}

renderInvite(invite);

const musicWidget = document.querySelector(".festia-music");
const musicToggle = document.querySelector("#music-toggle");
const musicMute = document.querySelector("#music-mute");
const musicStatus = document.querySelector("#music-status");
const musicState = {
  key: "", generation: 0, context: null, gain: null, buffer: null,
  source: null, loading: null, requested: false, paused: false, muted: false,
};
const playIcon = '<svg viewBox="0 0 24 24"><path d="m8 5 11 7-11 7V5Z"/></svg>';
const pauseIcon = '<svg viewBox="0 0 24 24"><path d="M8 5v14m8-14v14"/></svg>';
const volumeIcon = '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5Zm4 4a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/></svg>';
const mutedIcon = '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5Zm4 4 5 6m0-6-5 6"/></svg>';

function audioContext() {
  if (!musicState.context) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error("Trình duyệt không hỗ trợ phát nhạc.");
    musicState.context = new AudioContextClass();
    musicState.gain = musicState.context.createGain();
    musicState.gain.gain.value = musicState.muted ? 0 : 0.6;
    musicState.gain.connect(musicState.context.destination);
  }
  return musicState.context;
}

function updateMusicControls() {
  const playing = Boolean(musicState.source && !musicState.paused);
  musicToggle.innerHTML = playing ? pauseIcon : playIcon;
  musicToggle.setAttribute("aria-label", playing ? "Tạm dừng nhạc" : "Phát nhạc");
  musicMute.innerHTML = musicState.muted ? mutedIcon : volumeIcon;
  musicMute.setAttribute("aria-label", musicState.muted ? "Bật tiếng" : "Tắt tiếng");
  if (musicState.paused) musicStatus.textContent = "TẠM DỪNG";
  else if (playing) musicStatus.textContent = musicState.muted ? "ĐANG PHÁT • TẮT TIẾNG" : "ĐANG PHÁT • 60%";
  else if (!musicState.buffer) musicStatus.textContent = "ĐANG TẢI NHẠC…";
  else musicStatus.textContent = "SẴN SÀNG PHÁT";
}

function startMusic() {
  if (!musicState.requested || !musicState.buffer || musicState.source) return;
  const context = audioContext();
  const source = context.createBufferSource();
  source.buffer = musicState.buffer;
  source.loop = true;
  source.connect(musicState.gain);
  source.start();
  musicState.source = source;
  musicState.paused = false;
  updateMusicControls();
}

function requestMusic() {
  if (musicWidget.hidden) return;
  musicState.requested = true;
  try {
    audioContext().resume().catch(() => { musicStatus.textContent = "BẤM PHÁT ĐỂ THỬ LẠI"; });
    startMusic();
  } catch (error) {
    musicStatus.textContent = error.message;
  }
}

function configureMusic() {
  const key = invite.musicFileId || invite.musicUrl || "";
  if (key === musicState.key) return;
  musicState.generation += 1;
  musicState.source?.stop();
  musicState.source = null;
  musicState.buffer = null;
  musicState.loading = null;
  musicState.requested = false;
  musicState.paused = false;
  musicState.key = key;
  musicWidget.hidden = !key;
  if (!key) return;
  document.querySelector("#music-title").textContent = invite.musicTitle || "Nhạc nền";
  updateMusicControls();
  const generation = musicState.generation;
  musicState.loading = (async () => {
    let bytes;
    if (invite.musicFileId) {
      if (!apiUrl || !inviteId) throw new Error("Chưa kết nối nơi lưu nhạc.");
      const response = await fetch(`${apiUrl}?action=getMusic&inviteId=${encodeURIComponent(inviteId)}`);
      const result = await response.json();
      if (!result.ok || !result.base64) throw new Error(result.error || "Không tải được nhạc.");
      bytes = Uint8Array.from(atob(result.base64), (character) => character.charCodeAt(0)).buffer;
    } else {
      const response = await fetch(invite.musicUrl);
      if (!response.ok) throw new Error("Không tải được nhạc.");
      bytes = await response.arrayBuffer();
    }
    const buffer = await audioContext().decodeAudioData(bytes);
    if (generation !== musicState.generation) return;
    musicState.buffer = buffer;
    startMusic();
    updateMusicControls();
  })().catch((error) => {
    if (generation === musicState.generation) musicStatus.textContent = error.message || "Không tải được nhạc.";
  });
}

musicToggle?.addEventListener("click", () => {
  if (!musicState.source) return requestMusic();
  musicState.paused = !musicState.paused;
  if (musicState.paused) musicState.context.suspend();
  else musicState.context.resume();
  updateMusicControls();
});
musicMute?.addEventListener("click", () => {
  musicState.muted = !musicState.muted;
  if (musicState.gain) musicState.gain.gain.value = musicState.muted ? 0 : 0.6;
  updateMusicControls();
});
configureMusic();

const countdownEls = {
  days: document.querySelector("#days"),
  hours: document.querySelector("#hours"),
  minutes: document.querySelector("#minutes"),
  seconds: document.querySelector("#seconds"),
};
const countdownNote = document.querySelector("#countdown-note");

function pad(value) { return String(Math.max(0, value)).padStart(2, "0"); }

function updateCountdown() {
  const distance = eventTimestamp - Date.now();
  if (!Number.isFinite(distance) || distance <= 0) {
    Object.values(countdownEls).forEach((element) => { if (element) element.textContent = "00"; });
    if (countdownNote) countdownNote.textContent = "Ngày vui đã đến rồi — hẹn gặp bạn!";
    return;
  }
  countdownEls.days.textContent = pad(Math.floor(distance / 86400000));
  countdownEls.hours.textContent = pad(Math.floor((distance / 3600000) % 24));
  countdownEls.minutes.textContent = pad(Math.floor((distance / 60000) % 60));
  countdownEls.seconds.textContent = pad(Math.floor((distance / 1000) % 60));
}

updateCountdown();
window.setInterval(updateCountdown, 1000);

document.querySelectorAll("[data-scroll-to]").forEach((button) => {
  button.addEventListener("click", () => {
    document.getElementById(button.dataset.scrollTo)?.scrollIntoView({ behavior: "smooth" });
  });
});

document.querySelector(".festia-announcement button")?.addEventListener("click", () => {
  document.querySelector(".festia-announcement")?.remove();
});

document.querySelectorAll("[data-emoji]").forEach((button) => {
  button.addEventListener("click", () => {
    const selected = button.classList.toggle("is-selected");
    button.setAttribute("aria-pressed", String(selected));
    const emojiField = document.querySelector("input[name=emoji]");
    if (emojiField) emojiField.value = [...document.querySelectorAll("[data-emoji].is-selected")].map((item) => item.dataset.emoji).join(" ");
  });
});

const avatarStyles = {
  Lorelei: "lorelei",
  Notionists: "notionists",
  "Open Peeps": "open-peeps",
  "Pixel Art": "pixel-art",
  "Initial Face": "initial-face",
  Thumbs: "thumbs",
};
const avatarFieldset = document.querySelector(".avatar-field");
const avatarToggle = document.querySelector("#avatar-toggle");
const avatarName = document.querySelector('#rsvp-form input[name="name"]');
function avatarUrl(style) {
  return `https://api.dicebear.com/10.x/${avatarStyles[style] || "lorelei"}/svg?seed=${encodeURIComponent(avatarName?.value.trim() || invite.guestName || "Khách quý")}`;
}
function updateAvatars() {
  document.querySelectorAll("[data-avatar]").forEach((button) => {
    const image = button.querySelector("img");
    if (image) image.src = avatarUrl(button.dataset.avatar);
  });
  const preview = document.querySelector("#avatar-preview-image");
  const selected = document.querySelector("[data-avatar].is-selected");
  if (preview) preview.src = avatarUrl(selected?.dataset.avatar || "Lorelei");
}
avatarName?.addEventListener("input", updateAvatars);
avatarToggle?.addEventListener("change", () => {
  avatarFieldset?.classList.toggle("is-disabled", !avatarToggle.checked);
});
document.querySelectorAll("[data-avatar]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-avatar]").forEach((item) => item.classList.remove("is-selected"));
    button.classList.add("is-selected");
    document.querySelectorAll("[data-avatar]").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    const avatarField = document.querySelector("input[name=avatar]");
    if (avatarField) avatarField.value = button.dataset.avatar;
    updateAvatars();
  });
});
updateAvatars();

if (previewMode) {
  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin || event.source !== window.parent || event.data?.type !== "invite-preview-update") return;
    renderInvite(event.data.data);
    configureMusic();
    if (avatarName) avatarName.value = invite.guestName || "";
    updateAvatars();
    updateCountdown();
  });
}

const revealCards = document.querySelectorAll(".reveal-on-scroll");
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: .12, rootMargin: "0px 0px -40px 0px" });
  revealCards.forEach((card) => revealObserver.observe(card));
  document.body.classList.add("has-motion");
} else {
  revealCards.forEach((card) => card.classList.add("is-visible"));
}

const openingCover = document.querySelector("#opening-cover");
const openInvitationButton = document.querySelector("#open-invitation");
if (previewMode) {
  openingCover?.remove();
} else if (openingCover && openInvitationButton) {
  document.body.classList.add("is-cover-locked");
  openInvitationButton.addEventListener("click", () => {
    requestMusic();
    openInvitationButton.disabled = true;
    openingCover.classList.add("is-triggered");
    window.setTimeout(() => openingCover.classList.add("is-opening"), 600);
    window.setTimeout(() => {
      openingCover.classList.add("is-leaving");
      document.body.classList.remove("is-cover-locked");
      window.scrollTo({ top: 0, behavior: "instant" });
    }, 5000);
    window.setTimeout(() => openingCover.remove(), 5850);
  }, { once: true });
}

const form = document.querySelector("#rsvp-form");
const status = document.querySelector("#form-status");
const thanksPanel = document.querySelector("#rsvp-thanks");
document.querySelector("#rsvp-send-again")?.addEventListener("click", () => {
  thanksPanel.hidden = true;
  form.hidden = false;
  status.textContent = "";
  form.querySelector('[name="message"]')?.focus();
});
if (form) {
  const guestField = form.querySelector("[name=name]");
  if (guestField && invite.guestName !== defaults.guestName) {
    guestField.value = invite.guestName;
    updateAvatars();
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (previewMode) {
      status.textContent = "Đây là bản xem trước. Phản hồi chỉ được gửi từ thiệp của khách mời.";
      return;
    }
    const data = Object.fromEntries(new FormData(form).entries());
    const payload = {
      action: "submitResponse",
      inviteId: inviteId || "sample",
      inviteGuestName: invite.guestName,
      respondentName: data.name,
      attendance: data.attendance,
      emoji: data.emoji || "",
      avatar: data.avatarEnabled ? data.avatar || "" : "",
      message: data.message || "",
    };

    const submitButton = form.querySelector("button[type=submit]");
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Đang gửi…";
    }

    try {
      let synced = false;
      if (apiUrl) {
        const response = await fetch(apiUrl, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        const result = await response.json();
        if (!result.ok) throw new Error(result.error || "Không thể lưu phản hồi.");
        synced = true;
      }

      try {
        const savedResponses = JSON.parse(localStorage.getItem("graduation-rsvp") || "[]");
        const localResponses = Array.isArray(savedResponses) ? savedResponses : (savedResponses ? [savedResponses] : []);
        localResponses.push({ ...payload, savedAt: new Date().toISOString(), synced });
        localStorage.setItem("graduation-rsvp", JSON.stringify(localResponses));
      } catch (storageError) {
        console.warn("Không thể lưu bản sao phản hồi trên thiết bị này.", storageError);
      }
      if (synced) {
        document.querySelector("#rsvp-thanks-title").textContent = `Cảm ơn ${data.name.trim()}!`;
        document.querySelector("#rsvp-thanks-message").textContent = data.attendance === "yes"
          ? "Mình đã nhận được xác nhận và lời chúc của bạn. Hẹn gặp bạn trong ngày tốt nghiệp nhé!"
          : "Mình đã nhận được phản hồi và lời chúc của bạn. Cảm ơn bạn đã dành thời gian cho mình!";
        form.hidden = true;
        thanksPanel.hidden = false;
        thanksPanel.scrollIntoView({ behavior: "smooth", block: "center" });
        thanksPanel.focus({ preventScroll: true });
      } else {
        status.textContent = "Đã lưu trên thiết bị này. Hãy cấu hình Google Sheets để đồng bộ online ♥";
      }
    } catch (error) {
      status.textContent = `Chưa gửi được phản hồi: ${error.message}`;
      status.scrollIntoView({ behavior: "smooth", block: "center" });
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = "Gửi xác nhận & lời chúc <span>♥</span>";
      }
    }
  });
}

})();
