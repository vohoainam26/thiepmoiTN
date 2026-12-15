const form = document.querySelector("#creator-form");
const resultPanel = document.querySelector("#result-panel");
const resultLink = document.querySelector("#result-link");
const copyButton = document.querySelector("#copy-link");
const apiUrl = String(window.APP_CONFIG?.apiUrl || "").trim().replace(/\/$/, "");
const backendStatusText = document.querySelector("#backend-status-text");
if (backendStatusText) backendStatusText.textContent = apiUrl ? "Đã nối Google Sheets" : "Chưa cấu hình Sheets";

const previewFrame = document.querySelector("#preview-frame");
const previewFullLink = document.querySelector("#preview-full-link");
const musicInput = form.elements.music;
let previewMusicUrl = "";

document.querySelectorAll("[data-font-select]").forEach((select) => {
  const groups = new Map();
  window.InviteFonts.families.forEach((font) => {
    if (!groups.has(font.group)) {
      const group = document.createElement("optgroup");
      group.label = font.group;
      groups.set(font.group, group);
      select.append(group);
    }
    const option = document.createElement("option");
    option.value = font.name;
    option.textContent = font.name;
    groups.get(font.group).append(option);
  });
  select.value = select.dataset.defaultFont;
});

function getFormData() {
  const data = Object.fromEntries([...new FormData(form).entries()].filter(([key]) => key !== "music"));
  ["title", "graduate", "guest"].forEach((part) => {
    ["Uppercase", "Bold"].forEach((style) => {
      data[`${part}${style}`] = String(form.elements[`${part}${style}`].checked);
    });
  });
  return window.InviteData.normalize(data);
}

function updateFontSamples(data) {
  const texts = { title: "Lễ tốt nghiệp", graduate: data.graduateName || "Lê Thị Phương Hảo", guest: data.guestName || "Nguyễn Văn A" };
  ["title", "graduate", "guest"].forEach((part) => {
    const sample = document.querySelector(`[data-font-sample="${part}"]`);
    sample.textContent = texts[part];
    window.InviteFonts.apply(sample, data[`${part}Font`], data[`${part}Uppercase`], data[`${part}Bold`], part === "graduate" ? 500 : 400);
  });
}

function getPreviewData() {
  const data = getFormData();
  if (previewMusicUrl && musicInput.files[0]) {
    data.musicUrl = previewMusicUrl;
    data.musicTitle = musicInput.files[0].name.replace(/\.[^.]+$/, "");
  }
  return data;
}

function musicFilePayload(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, mimeType: musicMimeType(file), base64: String(reader.result).split(",")[1] });
    reader.onerror = () => reject(new Error("Không đọc được file nhạc."));
    reader.readAsDataURL(file);
  });
}

function musicMimeType(file) {
  const extension = file.name.split(".").pop().toLowerCase();
  const types = { mp3: "audio/mpeg", m4a: "audio/mp4", ogg: "audio/ogg", wav: "audio/wav" };
  return types[extension] || "";
}

function validateMusicFile(file) {
  if (!file) return;
  if (!musicMimeType(file)) throw new Error("Hãy chọn file MP3, M4A, OGG hoặc WAV.");
  if (file.size > 5 * 1024 * 1024) throw new Error("File nhạc cần nhỏ hơn 5 MB.");
}

function updatePreview() {
  const data = getFormData();
  updateFontSamples(data);
  const url = new URL("invite.html", window.location.href);
  url.searchParams.set("preview", "1");
  url.searchParams.set("card", window.InviteData.encode(data));
  previewFullLink.href = url.href;
  if (!previewFrame.src) previewFrame.src = url.href;
  else previewFrame.contentWindow?.postMessage({ type: "invite-preview-update", data: getPreviewData() }, window.location.origin);
}

previewFrame.addEventListener("load", () => {
  previewFrame.contentWindow?.postMessage({ type: "invite-preview-update", data: getPreviewData() }, window.location.origin);
});
musicInput.addEventListener("change", () => {
  if (previewMusicUrl) URL.revokeObjectURL(previewMusicUrl);
  try { validateMusicFile(musicInput.files[0]); }
  catch (error) {
    musicInput.value = "";
    window.alert(error.message);
  }
  previewMusicUrl = musicInput.files[0] ? URL.createObjectURL(musicInput.files[0]) : "";
  updatePreview();
});
form.addEventListener("input", (event) => {
  if (event.target.matches('[name="guestName"], [name="eventTime"], [name="eventEndTime"]')) {
    event.target.setCustomValidity("");
    form.elements.eventEndTime.setCustomValidity("");
  }
  updatePreview();
});
form.addEventListener("change", updatePreview);
updatePreview();

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = getFormData();
  if (!data.guestName) {
    form.elements.guestName.setCustomValidity("Vui lòng nhập tên khách mời.");
    form.elements.guestName.reportValidity();
    return;
  }
  if (data.eventEndTime <= data.eventTime) {
    form.elements.eventEndTime.setCustomValidity("Giờ kết thúc phải sau giờ bắt đầu.");
    form.elements.eventEndTime.reportValidity();
    return;
  }
  const submitButton = form.querySelector("button[type=submit]");
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Đang lưu thiệp…";
  }

  let id = (crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`).replaceAll("-", "").slice(0, 16);

  try {
    const musicFile = musicInput.files[0];
    validateMusicFile(musicFile);
    if (musicFile && !apiUrl) throw new Error("Cần kết nối Google Sheets và Apps Script để lưu file nhạc cho khách mở trên thiết bị khác.");
    if (musicFile) {
      const capabilityResponse = await fetch(apiUrl);
      const capability = await capabilityResponse.json();
      if (!capability.features?.includes("music")) throw new Error("Apps Script chưa được cập nhật để lưu nhạc. Hãy triển khai phiên bản Code.gs mới.");
    }
    if (apiUrl) {
      const response = await fetch(apiUrl, {
        method: "POST",
        body: JSON.stringify({ action: "createInvite", id, ...data, ...(musicFile ? { musicFile: await musicFilePayload(musicFile) } : {}) }),
      });
      const result = await response.json();
      if (!result.ok) throw new Error(result.error || "Không thể lưu thiệp.");
      id = result.id || id;
      if (musicFile) {
        if (!result.musicFileId) throw new Error("Apps Script chưa trả về file nhạc đã lưu.");
        data.musicFileId = result.musicFileId;
        data.musicTitle = result.musicTitle || musicFile.name.replace(/\.[^.]+$/, "");
      }
    }

    try {
      const invites = JSON.parse(localStorage.getItem("graduation-invites") || "{}");
      invites[id] = { ...data, createdAt: new Date().toISOString() };
      localStorage.setItem("graduation-invites", JSON.stringify(invites));
    } catch (error) {
      console.warn("Không thể lưu bản sao thiệp trên thiết bị này.", error);
    }

    const link = new URL("invite.html", window.location.href);
    link.searchParams.set("id", id);
    link.searchParams.set("card", window.InviteData.encode(data));
    resultLink.href = link.href;
    resultLink.textContent = link.href;
    document.querySelector("#result-copy").textContent = `Gửi cho ${data.guestName} · ${data.eventTime} – ${data.eventEndTime}:`;
    resultPanel.hidden = false;
    resultPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (error) {
    window.alert(`Không thể lưu thiệp: ${error.message}`);
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.innerHTML = "Tạo link thiệp cho khách mời <span>↗</span>";
    }
  }
});

copyButton.addEventListener("click", async () => {
  if (!resultLink.href) return;
  await navigator.clipboard.writeText(resultLink.href);
  copyButton.textContent = "Đã sao chép";
  window.setTimeout(() => { copyButton.textContent = "Sao chép"; }, 1600);
});
