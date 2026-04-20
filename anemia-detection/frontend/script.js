(() => {
  let palmFile = null;
  let currentLanguage = "en";
  let lastResult = null;
  const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
  const MIN_IMAGE_DIMENSION = 160;
  const DEFAULT_API_PORT = "8000";

  const i18n = {
    en: {
      title: "Non-Invasive AI-Based Anemia Risk Detection System",
      subtitle:
        "Upload a palm image to receive a non-invasive anemia risk screening.",
      voiceGuidance: "Voice Guidance",
      instructionsTitle: "How to Capture Images",
      instLight: "Bright light",
      instPalm: "Palm open",
      instFocus: "Clear photo",
      instNoFilter: "No filters",
      palmTitle: "Palm Image",
      palmHint: "Upload a clear photo of your palm (JPG or PNG, max 5MB).",
      uploadPalm: "Capture Palm (Camera)",
      uploadPalmGallery: "Choose Palm From Gallery",
      analyzeButton: "Analyze Anemia Risk",
      resultTitle: "Screening Result",
      probabilityLabel: "Estimated Probability:",
      descriptionLabel: "Summary:",
      recommendationsLabel: "Recommendations:",
      disclaimer:
        "This is a screening tool only and does not replace professional medical diagnosis. Always consult a qualified healthcare provider for medical advice.",
      downloadReport: "Download Text Report",
      historyTitle: "Recent Screenings",
      historyHint: "Only stored on this device (last 5 results).",
      footerNote:
        "This tool provides a screening estimate. For medical advice, consult a healthcare professional.",
    },
    hi: {
      title: "गैर-आक्रामक एआई आधारित एनीमिया जोखिम जाँच प्रणाली",
      subtitle:
        "एनीमिया जोखिम की गैर-आक्रामक स्क्रीनिंग के लिए अपनी हथेली की तस्वीर अपलोड करें।",
      voiceGuidance: "वॉइस मार्गदर्शन",
      instructionsTitle: "चित्र कैसे लें",
      instLight: "अच्छी रोशनी",
      instPalm: "हथेली खुली",
      instFocus: "साफ फोटो",
      instNoFilter: "फिल्टर नहीं",
      palmTitle: "हथेली की तस्वीर",
      palmHint: "अपनी हथेली की साफ तस्वीर अपलोड करें (JPG या PNG, अधिकतम 5MB)।",
      uploadPalm: "हथेली कैमरे से लें",
      uploadPalmGallery: "गैलरी से हथेली की फोटो चुनें",
      analyzeButton: "एनीमिया जोखिम विश्लेषण करें",
      resultTitle: "स्क्रीनिंग परिणाम",
      probabilityLabel: "अनुमानित संभावना:",
      descriptionLabel: "सारांश:",
      recommendationsLabel: "सुझाव:",
      disclaimer:
        "यह केवल स्क्रीनिंग उपकरण है, यह चिकित्सीय निदान का विकल्प नहीं है। किसी भी समस्या के लिए हमेशा योग्य चिकित्सक से सलाह लें।",
      downloadReport: "टेक्स्ट रिपोर्ट डाउनलोड करें",
      historyTitle: "हाल की स्क्रीनिंग",
      historyHint: "केवल इस डिवाइस पर संग्रहीत (अधिकतम 5 परिणाम)।",
      footerNote:
        "यह उपकरण केवल स्क्रीनिंग अनुमान देता है। चिकित्सीय सलाह के लिए स्वास्थ्यकर्मी/डॉक्टर से संपर्क करें।",
    },
  };

  function applyLanguage(lang) {
    currentLanguage = lang;
    const dict = i18n[lang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) {
        el.textContent = dict[key];
      }
    });
  }

  function getApiBaseUrl() {
    const queryApiBase = new URLSearchParams(window.location.search).get("apiBase");
    if (queryApiBase) {
      const cleaned = queryApiBase.trim().replace(/\/+$/, "");
      localStorage.setItem("anemiaApiBase", cleaned);
      return cleaned;
    }

    const saved = localStorage.getItem("anemiaApiBase");
    if (saved && /^https?:\/\//i.test(saved)) {
      return saved.replace(/\/+$/, "");
    }

    const host = window.location.hostname;
    const protocol = window.location.protocol === "https:" ? "https:" : "http:";
    const isLocalHost =
      host === "localhost" || host === "127.0.0.1" || host === "::1";
    const apiHost = isLocalHost ? "localhost" : host;
    return `${protocol}//${apiHost}:${DEFAULT_API_PORT}`;
  }

  function getApiUrl() {
    return `${getApiBaseUrl()}/predict`;
  }

  function formatPercentage(prob) {
    return `${(prob * 100).toFixed(1)}%`;
  }

  function updateRiskBadge(riskLevel) {
    const badge = document.getElementById("riskBadge");
    badge.classList.remove(
      "risk-badge-neutral",
      "risk-badge-low",
      "risk-badge-moderate",
      "risk-badge-high"
    );

    const normalized = (riskLevel || "").toLowerCase();
    if (normalized.includes("low")) {
      badge.classList.add("risk-badge-low");
    } else if (normalized.includes("moderate")) {
      badge.classList.add("risk-badge-moderate");
    } else if (normalized.includes("high")) {
      badge.classList.add("risk-badge-high");
    } else {
      badge.classList.add("risk-badge-neutral");
    }
  }

  function clearErrors() {
    document.getElementById("palmError").textContent = "";
    document.getElementById("overallError").textContent = "";
  }

  function validateFiles() {
    clearErrors();
    let isValid = true;

    if (!palmFile) {
      document.getElementById("palmError").textContent =
        currentLanguage === "hi"
          ? "कृपया हथेली की तस्वीर चुनें।"
          : "Please select a palm image.";
      isValid = false;
    } else if (!palmFile.type.startsWith("image/")) {
      document.getElementById("palmError").textContent =
        currentLanguage === "hi"
          ? "फ़ाइल एक मान्य छवि होनी चाहिए।"
          : "File must be a valid image.";
      isValid = false;
    } else if (palmFile.size > MAX_FILE_SIZE_BYTES) {
      document.getElementById("palmError").textContent =
        currentLanguage === "hi"
          ? "फ़ाइल आकार 5MB से कम होना चाहिए।"
          : "File size must be less than 5MB.";
      isValid = false;
    }

    const analyzeBtn = document.getElementById("analyzeBtn");
    analyzeBtn.disabled = !isValid;

    return isValid;
  }

  function showPreview(file, imgElementId, containerId) {
    const container = document.getElementById(containerId);
    const img = document.getElementById(imgElementId);

    if (!file) {
      container.style.display = "none";
      img.src = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      img.src = e.target.result;
      container.style.display = "block";
    };
    reader.readAsDataURL(file);
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Unable to decode image"));
      };
      img.src = objectUrl;
    });
  }

  function estimateSharpness(ctx, width, height) {
    const step = Math.max(1, Math.floor(Math.min(width, height) / 180));
    const imageData = ctx.getImageData(0, 0, width, height).data;
    let sum = 0;
    let sumSq = 0;
    let count = 0;

    for (let y = step; y < height - step; y += step) {
      for (let x = step; x < width - step; x += step) {
        const idx = (y * width + x) * 4;
        const left = (y * width + (x - step)) * 4;
        const right = (y * width + (x + step)) * 4;
        const up = ((y - step) * width + x) * 4;
        const down = ((y + step) * width + x) * 4;
        const c =
          0.299 * imageData[idx] +
          0.587 * imageData[idx + 1] +
          0.114 * imageData[idx + 2];
        const l =
          0.299 * imageData[left] +
          0.587 * imageData[left + 1] +
          0.114 * imageData[left + 2];
        const r =
          0.299 * imageData[right] +
          0.587 * imageData[right + 1] +
          0.114 * imageData[right + 2];
        const u =
          0.299 * imageData[up] +
          0.587 * imageData[up + 1] +
          0.114 * imageData[up + 2];
        const d =
          0.299 * imageData[down] +
          0.587 * imageData[down + 1] +
          0.114 * imageData[down + 2];
        const laplace = Math.abs(4 * c - l - r - u - d);

        sum += laplace;
        sumSq += laplace * laplace;
        count += 1;
      }
    }

    if (!count) return 0;
    const mean = sum / count;
    return sumSq / count - mean * mean;
  }

  async function validatePalmLikeImage(file) {
    const image = await loadImageFromFile(file);
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;

    if (width < MIN_IMAGE_DIMENSION || height < MIN_IMAGE_DIMENSION) {
      return {
        valid: false,
        code: "too_small",
      };
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      return { valid: true };
    }

    canvas.width = Math.min(320, width);
    canvas.height = Math.min(320, height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let skinLikePixels = 0;
    let brightPixels = 0;
    let veryDarkPixels = 0;
    let sampledPixels = 0;

    for (let i = 0; i < data.length; i += 16) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const delta = max - min;
      const intensity = (r + g + b) / 3;

      const isSkinLike =
        r > 60 &&
        g > 35 &&
        b > 20 &&
        r > g &&
        r > b &&
        delta > 15 &&
        Math.abs(r - g) > 10;

      if (isSkinLike) skinLikePixels += 1;
      if (intensity > 225) brightPixels += 1;
      if (intensity < 28) veryDarkPixels += 1;
      sampledPixels += 1;
    }

    const skinRatio = skinLikePixels / Math.max(1, sampledPixels);
    const brightRatio = brightPixels / Math.max(1, sampledPixels);
    const darkRatio = veryDarkPixels / Math.max(1, sampledPixels);
    const sharpnessScore = estimateSharpness(ctx, canvas.width, canvas.height);

    if (brightRatio > 0.45 || darkRatio > 0.45 || sharpnessScore < 12) {
      return {
        valid: false,
        code: "unclear_image",
      };
    }

    if (skinRatio < 0.14) {
      return {
        valid: false,
        code: "not_palm",
      };
    }

    return { valid: true };
  }

  function getPalmValidationMessage(code) {
    if (currentLanguage === "hi") {
      if (code === "too_small") {
        return "चित्र बहुत छोटा है। कृपया हथेली की स्पष्ट और नज़दीकी फोटो चुनें।";
      }
      if (code === "unclear_image") {
        return "फोटो बहुत धुंधली/अस्पष्ट है। कृपया साफ रोशनी में हथेली की फोटो लें।";
      }
      return "केवल साफ हथेली की फोटो अपलोड करें। अन्य फोटो स्वीकार नहीं हैं।";
    }

    if (code === "too_small") {
      return "Image is too small. Please upload a close, clear palm photo.";
    }
    if (code === "unclear_image") {
      return "Image is unclear. Please upload a clean palm image in good light.";
    }
    return "Only clean palm images are allowed. Please upload a clean palm image only.";
  }

  function setLoading(isLoading) {
    const btn = document.getElementById("analyzeBtn");
    const spinner = document.getElementById("analyzeSpinner");
    btn.disabled = isLoading;
    spinner.style.display = isLoading ? "inline-block" : "none";
  }

  function saveToHistory(entry) {
    try {
      const key = "anemiaHistory";
      const existing = localStorage.getItem(key);
      const history = existing ? JSON.parse(existing) : [];
      history.unshift(entry);
      const trimmed = history.slice(0, 5);
      localStorage.setItem(key, JSON.stringify(trimmed));
      renderHistory(trimmed);
    } catch {
      // If localStorage fails, history is simply not persisted.
    }
  }

  function loadHistory() {
    try {
      const key = "anemiaHistory";
      const existing = localStorage.getItem(key);
      if (!existing) {
        renderHistory([]);
        return;
      }
      const history = JSON.parse(existing);
      renderHistory(Array.isArray(history) ? history : []);
    } catch {
      renderHistory([]);
    }
  }

  function getLocalSuggestionPack(risk) {
    const packs = {
      "Low Risk": {
        en: {
          description: "Low risk. Keep healthy diet and habits.",
          recommendations: [
            "Eat iron-rich foods (spinach, lentils, jaggery, dates).",
            "Include vitamin C foods (lemon, amla) with meals.",
          ],
        },
        hi: {
          description: "कम जोखिम। स्वस्थ आहार और आदतें बनाए रखें।",
          recommendations: [
            "आयरन वाला भोजन लें (पालक, दाल, गुड़, खजूर)।",
            "भोजन के साथ विटामिन C (नींबू, आंवला) लें।",
          ],
        },
      },
      "Moderate Risk": {
        en: {
          description: "Moderate risk. Improve diet and consider a Hb test.",
          recommendations: [
            "Increase iron + protein foods (eggs, legumes, leafy greens).",
            "If tiredness/dizziness exists, request a hemoglobin test.",
          ],
        },
        hi: {
          description: "मध्यम जोखिम। आहार सुधारें और Hb जाँच पर विचार करें।",
          recommendations: [
            "आयरन + प्रोटीन बढ़ाएँ (अंडा, दालें, हरी सब्जियाँ)।",
            "अगर थकान/चक्कर हों तो हीमोग्लोबिन जाँच कराएँ।",
          ],
        },
      },
      "High Risk": {
        en: {
          description: "High risk. Please consult a healthcare worker soon.",
          recommendations: [
            "Consult doctor/ASHA/ANM and get Hb/CBC test.",
            "Do not self-medicate; follow medical advice for supplements.",
          ],
        },
        hi: {
          description: "उच्च जोखिम। कृपया जल्द स्वास्थ्यकर्मी/डॉक्टर से संपर्क करें।",
          recommendations: [
            "डॉक्टर/आशा/एएनएम से मिलें और Hb/CBC जाँच कराएँ।",
            "खुद से दवा न लें; सप्लीमेंट केवल सलाह से लें।",
          ],
        },
      },
    };
    const safeRisk =
      risk === "Low Risk" || risk === "Moderate Risk" || risk === "High Risk"
        ? risk
        : "Moderate Risk";
    const pack = packs[safeRisk];
    return pack[currentLanguage] || pack.en;
  }

  function renderHistory(history) {
    const list = document.getElementById("historyList");
    list.innerHTML = "";
    if (!history || history.length === 0) {
      const li = document.createElement("li");
      li.textContent =
        currentLanguage === "hi"
          ? "अभी तक कोई परिणाम सहेजा नहीं गया है।"
          : "No screenings saved yet.";
      li.style.fontSize = "0.9rem";
      li.style.color = "#78909c";
      list.appendChild(li);
      return;
    }

    history.forEach((item) => {
      const li = document.createElement("li");
      li.className = "history-item";

      const left = document.createElement("div");
      left.className = "history-left";

      const dateEl = document.createElement("span");
      dateEl.className = "history-date";
      dateEl.textContent = item.date;

      const summaryEl = document.createElement("span");
      summaryEl.className = "history-summary";
      summaryEl.textContent = `${item.probability} • ${item.risk}`;

      left.appendChild(dateEl);
      left.appendChild(summaryEl);

      const right = document.createElement("span");
      right.className = "history-risk";
      const riskLower = (item.risk || "").toLowerCase();
      if (riskLower.includes("low")) {
        right.classList.add("low");
      } else if (riskLower.includes("moderate")) {
        right.classList.add("moderate");
      } else if (riskLower.includes("high")) {
        right.classList.add("high");
      }
      right.textContent = item.risk;

      li.appendChild(left);
      li.appendChild(right);
      list.appendChild(li);
    });
  }

  function updateResultCard(data) {
    const prob = typeof data.probability === "number" ? data.probability : 0;
    const risk = typeof data.risk === "string" ? data.risk : "Moderate Risk";
    const pack = getLocalSuggestionPack(risk);

    lastResult = {
      probability: prob,
      risk,
      description: pack.description,
      recommendations: pack.recommendations,
    };
    const probabilityText = formatPercentage(prob);

    document.getElementById("probabilityValue").textContent = probabilityText;
    document.getElementById("riskLevelLabel").textContent = risk;
    document.getElementById("descriptionValue").textContent = pack.description;

    const list = document.getElementById("recommendationsList");
    list.innerHTML = "";
    pack.recommendations.forEach((rec) => {
      const li = document.createElement("li");
      li.textContent = rec;
      list.appendChild(li);
    });

    updateRiskBadge(risk);

    const card = document.getElementById("resultCard");
    card.classList.add("visible");

    const entry = {
      date: new Date().toLocaleString(),
      probability: probabilityText,
      risk,
    };
    saveToHistory(entry);
  }

  function generateReportText() {
    if (!lastResult) {
      return "";
    }
    const lines = [];
    lines.push("Non-Invasive AI-Based Anemia Risk Detection System");
    lines.push("--------------------------------------------------");
    lines.push(`Date: ${new Date().toLocaleString()}`);
    lines.push("");
    lines.push(`Estimated Probability: ${formatPercentage(lastResult.probability)}`);
    lines.push(`Risk Level: ${lastResult.risk}`);
    lines.push("");
    lines.push("Summary:");
    lines.push(lastResult.description);
    lines.push("");
    lines.push("Recommendations:");
    (lastResult.recommendations || []).forEach((rec, index) => {
      lines.push(`${index + 1}. ${rec}`);
    });
    lines.push("");
    lines.push(
      "Note: This report is generated using a placeholder AI model and is for demonstration only. It is not a medical diagnosis."
    );
    return lines.join("\n");
  }

  function downloadReport() {
    if (!lastResult) {
      document.getElementById("overallError").textContent =
        currentLanguage === "hi"
          ? "कृपया पहले विश्लेषण चलाएँ, फिर रिपोर्ट डाउनलोड करें।"
          : "Please run an analysis before downloading the report.";
      return;
    }
    const text = generateReportText();
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "anemia_screening_report.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function speakGuidance() {
    if (!("speechSynthesis" in window)) {
      document.getElementById("overallError").textContent =
        currentLanguage === "hi"
          ? "आपका ब्राउज़र वॉइस मार्गदर्शन का समर्थन नहीं करता।"
          : "Your browser does not support voice guidance.";
      return;
    }

    const text =
      currentLanguage === "hi"
        ? "कृपया अच्छी रोशनी में अपनी हथेली की साफ तस्वीर लें, तस्वीर चुनें और फिर एनीमिया जोखिम विश्लेषण बटन दबाएँ।"
        : "Please capture a clear palm photo in good lighting, select the image, and then press the Analyze Anemia Risk button.";

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = currentLanguage === "hi" ? "hi-IN" : "en-US";
    utterance.rate = 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  async function runBackendInference() {
    if (!validateFiles()) {
      return;
    }
    clearErrors();
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("palm_image", palmFile);

      const response = await fetch(getApiUrl(), {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        let detailMessage =
          currentLanguage === "hi"
            ? "सर्वर से त्रुटि प्राप्त हुई।"
            : "Received an error from the server.";

        try {
          const errorData = await response.json();
          if (errorData && errorData.detail) {
            if (typeof errorData.detail === "string") {
              detailMessage = errorData.detail;
            } else if (typeof errorData.detail === "object") {
              const firstKey = Object.keys(errorData.detail)[0];
              if (firstKey) {
                detailMessage = errorData.detail[firstKey];
              }
            }
          }
        } catch {
          // Ignore JSON parse errors.
        }

        document.getElementById("overallError").textContent = detailMessage;
        return;
      }

      const data = await response.json();
      if (
        typeof data.probability !== "number" ||
        typeof data.risk !== "string"
      ) {
        document.getElementById("overallError").textContent =
          currentLanguage === "hi"
            ? "अनपेक्षित प्रतिक्रिया प्राप्त हुई।"
            : "Received an unexpected response from the server.";
        return;
      }

      updateResultCard(data);
    } catch (error) {
      document.getElementById("overallError").textContent =
        currentLanguage === "hi"
          ? "नेटवर्क/सर्वर त्रुटि। कृपया बैकएंड चालू करें और फिर प्रयास करें।"
          : "Network/server error. Please start the backend and try again.";
    } finally {
      setLoading(false);
    }
  }

  function init() {
    const palmInput = document.getElementById("palmInput");
    const palmGalleryInput = document.getElementById("palmGalleryInput");
    const analyzeBtn = document.getElementById("analyzeBtn");
    const languageToggle = document.getElementById("languageToggle");
    const voiceGuidanceBtn = document.getElementById("voiceGuidanceBtn");
    const downloadReportBtn = document.getElementById("downloadReportBtn");

    applyLanguage(currentLanguage);
    loadHistory();

    if (window.location.protocol === "file:") {
      const message =
        currentLanguage === "hi"
          ? "ऐप को सही चलाने के लिए इसे HTTP सर्वर से खोलें (file:// से नहीं)।"
          : "Open this app through an HTTP server (not via file://) for reliable mobile/laptop testing.";
      document.getElementById("overallError").textContent = message;
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./service-worker.js").catch(() => {
        // If registration fails, app still works online.
      });
    }

    async function handleSelection(file, inputEl) {
      clearErrors();
      analyzeBtn.disabled = true;

      if (!file) {
        palmFile = null;
        showPreview(null, "palmPreview", "palmPreviewContainer");
        validateFiles();
        return;
      }

      if (!file.type || !file.type.startsWith("image/")) {
        const msg =
          currentLanguage === "hi"
            ? "फ़ाइल एक मान्य छवि होनी चाहिए।"
            : "File must be a valid image.";
        document.getElementById("palmError").textContent = msg;
        inputEl.value = "";
        palmFile = null;
        showPreview(null, "palmPreview", "palmPreviewContainer");
        validateFiles();
        return;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        const msg =
          currentLanguage === "hi"
            ? "फ़ाइल आकार 5MB से कम होना चाहिए।"
            : "File size must be less than 5MB.";
        document.getElementById("palmError").textContent = msg;
        inputEl.value = "";
        palmFile = null;
        showPreview(null, "palmPreview", "palmPreviewContainer");
        validateFiles();
        return;
      }

      try {
        const palmCheck = await validatePalmLikeImage(file);
        if (!palmCheck.valid) {
          document.getElementById("palmError").textContent =
            getPalmValidationMessage(palmCheck.code);
          inputEl.value = "";
          palmFile = null;
          showPreview(null, "palmPreview", "palmPreviewContainer");
          validateFiles();
          return;
        }
      } catch {
        document.getElementById("palmError").textContent =
          currentLanguage === "hi"
            ? "चित्र सत्यापित नहीं हो सका। कृपया साफ हथेली की फोटो चुनें।"
            : "Could not validate the image. Please upload a clean palm image only.";
        inputEl.value = "";
        palmFile = null;
        showPreview(null, "palmPreview", "palmPreviewContainer");
        validateFiles();
        return;
      }

      palmFile = file;
      showPreview(palmFile, "palmPreview", "palmPreviewContainer");

      validateFiles();
    }

    palmInput.addEventListener("change", async (event) => {
      const file = event.target.files && event.target.files[0];
      await handleSelection(file || null, palmInput);
    });

    if (palmGalleryInput) {
      palmGalleryInput.addEventListener("change", async (event) => {
        const file = event.target.files && event.target.files[0];
        await handleSelection(file || null, palmGalleryInput);
      });
    }

    analyzeBtn.addEventListener("click", () => {
      if (!analyzeBtn.disabled) {
        runBackendInference();
      }
    });

    languageToggle.addEventListener("click", () => {
      currentLanguage = currentLanguage === "en" ? "hi" : "en";
      applyLanguage(currentLanguage);
      loadHistory();
      validateFiles();
    });

    voiceGuidanceBtn.addEventListener("click", () => {
      speakGuidance();
    });

    downloadReportBtn.addEventListener("click", () => {
      downloadReport();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

