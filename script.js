
/* =========================================
   NEXAAI - COMPLETE APP SCRIPT
   Auth + Dashboard + Profile + Chat History
   Settings + Theme + AI Chat + Image Studio
========================================= */

// 1. SUPABASE CONFIG

const SUPABASE_URL = "https://ztbwfwxkcycmbvnemlgn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8zPGRSe1EWi0gr2dJB2Fcw_6J530jFJ";

if (!window.supabase) {
  alert("Supabase library load nahi hui. Internet connection check karo.");
  throw new Error("Supabase library missing");
}

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// 2. APP STATE

let authMode = "login";
let currentUser = null;
let currentConversationId = null;
let conversations = [];
let isSending = false;
let nexaSelectedImage = null;

const $ = (id) => document.getElementById(id);

// 3. VISIBILITY HELPERS

function setVisible(element, visible) {
  if (!element) return;

  element.style.display = visible ? "" : "none";
  element.classList.toggle("hidden", !visible);
}

// 4. AUTH MODAL

function openAuthModal(mode = "login") {
  authMode = mode;

  const modal = $("authModal");
  if (!modal) return;

  modal.classList.remove("hidden");
  modal.style.display = "flex";
  modal.classList.add("active");

  if ($("authMessage")) $("authMessage").textContent = "";

  if ($("authSubmit")) {
    $("authSubmit").textContent =
      mode === "login" ? "Login" : "Create Account";
  }

  if ($("authName")) {
    $("authName").style.display =
      mode === "signup" ? "block" : "none";
  }

  $("loginTab")?.classList.toggle("active", mode === "login");
  $("signupTab")?.classList.toggle("active", mode === "signup");
}

function closeAuthModal() {
  const modal = $("authModal");
  if (!modal) return;

  modal.classList.remove("active");
  modal.classList.add("hidden");
  modal.style.display = "none";
}

$("loginBtn")?.addEventListener("click", () => openAuthModal("login"));
$("closeModal")?.addEventListener("click", closeAuthModal);
$("loginTab")?.addEventListener("click", () => openAuthModal("login"));
$("signupTab")?.addEventListener("click", () => openAuthModal("signup"));
$("heroLoginBtn")?.addEventListener("click", () => openAuthModal("login"));
$("workspaceLoginBtn")?.addEventListener("click", () => openAuthModal("login"));

$("getStartedBtn")?.addEventListener("click", () => {
  if (currentUser) showDashboard();
  else openAuthModal("signup");
});

$("authModal")?.addEventListener("click", (event) => {
  if (event.target === $("authModal")) closeAuthModal();
});

// 5. EMAIL LOGIN AND SIGNUP

$("authForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = $("authName")?.value.trim() || "";
  const email = $("authEmail")?.value.trim() || "";
  const password = $("authPassword")?.value || "";
  const button = $("authSubmit");
  const message = $("authMessage");

  if (!email || !password) {
    if (message) message.textContent = "Email and password required.";
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = "Please wait...";
  }

  try {
    let result;

    if (authMode === "signup") {
      result = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name },
          emailRedirectTo: window.location.origin + "/NexaAI/"
        }
      });
    } else {
      result = await supabaseClient.auth.signInWithPassword({
        email,
        password
      });
    }

    if (result.error) throw result.error;

    if (authMode === "signup" && !result.data.session) {
      if (message) {
        message.textContent =
          "Account created! Please verify your email.";
      }
      return;
    }

    currentUser = result.data.user;
    closeAuthModal();
    await enterDashboard();

  } catch (error) {
    if (message) message.textContent = error.message;
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent =
        authMode === "login" ? "Login" : "Create Account";
    }
  }
});

// 6. GOOGLE LOGIN

$("googleLoginBtn")?.addEventListener("click", async () => {
  try {
    const { error } = await supabaseClient.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin + "/NexaAI/"
      }
    });

    if (error) throw error;

  } catch (error) {
    if ($("authMessage")) {
      $("authMessage").textContent = error.message;
    }
  }
});

// 7. HOME AND DASHBOARD

function showHome() {
  setVisible($("homePage"), true);
  setVisible($("dashboardPage"), false);
  setVisible($("mainFooter"), true);

  setVisible($("loginBtn"), !currentUser);
  setVisible($("dashboardBtn"), !!currentUser);
  setVisible($("logoutBtn"), !!currentUser);
}

async function enterDashboard() {
  if (!currentUser) return;

  setVisible($("homePage"), false);
  setVisible($("dashboardPage"), true);
  setVisible($("mainFooter"), false);

  updateUserDetails();
  showDashboardPanel("overview");

  await loadDashboardData();
}

function showDashboard() {
  if (!currentUser) {
    openAuthModal("login");
    return;
  }

  enterDashboard();
}

// 8. DASHBOARD PANELS

function showDashboardPanel(panel) {
  const panels = document.querySelectorAll(".dashboard-panel");

  panels.forEach((item) => {
    item.style.display = "none";
    item.classList.add("hidden");
  });

  const selected = $(panel + "Panel");

  if (selected) {
    selected.style.display = "block";
    selected.classList.remove("hidden");
  } else {
    console.warn("NexaAI panel not found:", panel + "Panel");
  }

  if (panel === "chat") $("chatInput")?.focus();

  const activeButtons = {
    overview: $("dashboardHomeBtn"),
    chat: $("openChatBtn"),
    profile: $("profileBtn"),
    settings: $("settingsBtn")
  };

  Object.values(activeButtons).forEach((button) => {
    button?.classList.remove("active");
  });

  activeButtons[panel]?.classList.add("active");
}

$("dashboardBtn")?.addEventListener("click", showDashboard);

$("dashboardHomeBtn")?.addEventListener("click", async () => {
  showDashboardPanel("overview");
  await loadDashboardData();
});

$("openChatBtn")?.addEventListener("click", () => {
  showDashboardPanel("chat");
});

$("profileBtn")?.addEventListener("click", () => {
  showDashboardPanel("profile");
});

$("settingsBtn")?.addEventListener("click", () => {
  showDashboardPanel("settings");
});

$("viewAllChatsBtn")?.addEventListener("click", () => {
  showDashboardPanel("chat");
  renderChatHistory();
});

$("startChatBtn")?.addEventListener("click", startNewChat);
$("newChatBtn")?.addEventListener("click", startNewChat);
$("chatNewBtn")?.addEventListener("click", startNewChat);

// 9. USER PROFILE DISPLAY

function updateUserDetails() {
  if (!currentUser) return;

  const name =
    currentUser.user_metadata?.full_name ||
    currentUser.user_metadata?.name ||
    currentUser.email?.split("@")[0] ||
    "User";

  const email = currentUser.email || "";
  const initial = name.charAt(0).toUpperCase();

  if ($("userInfo")) $("userInfo").textContent = name;

  if ($("dashboardWelcome")) {
    $("dashboardWelcome").textContent = "Welcome, " + name + "!";
  }

  if ($("dashboardAvatar")) $("dashboardAvatar").textContent = initial;
  if ($("profileAvatar")) $("profileAvatar").textContent = initial;
  if ($("profileName")) $("profileName").textContent = name;
  if ($("profileEmail")) $("profileEmail").textContent = email;

  setVisible($("loginBtn"), false);
  setVisible($("dashboardBtn"), true);
  setVisible($("logoutBtn"), true);
}

// 10. LOGOUT

async function logout() {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert(error.message);
    return;
  }

  currentUser = null;
  currentConversationId = null;
  conversations = [];

  showHome();
}

$("logoutBtn")?.addEventListener("click", logout);
$("dashboardLogoutBtn")?.addEventListener("click", logout);
$("profileLogoutBtn")?.addEventListener("click", logout);

// 11. LOAD DASHBOARD DATA

async function loadDashboardData() {
  if (!currentUser) return;

  const { data, error } = await supabaseClient
    .from("conversations")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Conversation error:", error.message);
    return;
  }

  conversations = data || [];

  if ($("totalChats")) {
    $("totalChats").textContent = conversations.length;
  }

  renderChatHistory();
  renderRecentChats();

  const { count, error: countError } = await supabaseClient
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", currentUser.id);

  if (countError) {
    console.error("Message count error:", countError.message);
  } else if ($("totalMessages")) {
    $("totalMessages").textContent = count ?? 0;
  }
}

// 12. CHAT HISTORY

function renderChatHistory() {
  const list = $("chatHistoryList");
  if (!list) return;

  list.replaceChildren();

  if (conversations.length === 0) {
    const empty = document.createElement("p");
    empty.className = "history-empty";
    empty.textContent = "No chats yet";
    list.appendChild(empty);
    return;
  }

  conversations.forEach((chat) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "history-item";
    button.textContent = chat.title || "New Chat";

    if (chat.id === currentConversationId) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => openConversation(chat.id));
    list.appendChild(button);
  });
}

function renderRecentChats() {
  const list = $("recentChats");
  if (!list) return;

  list.replaceChildren();

  conversations.slice(0, 5).forEach((chat) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "recent-chat-item";
    button.textContent = chat.title || "New Chat";

    button.addEventListener("click", () => openConversation(chat.id));
    list.appendChild(button);
  });
}

// 13. NEW CHAT

function startNewChat() {
  if (!currentUser) {
    openAuthModal("login");
    return;
  }

  currentConversationId = null;

  if ($("currentChatTitle")) {
    $("currentChatTitle").textContent = "New Chat";
  }

  const container = $("chatMessages");

  if (container) {
    container.replaceChildren();

    const empty = document.createElement("div");
    empty.id = "chatEmptyState";
    empty.className = "chat-empty-state";

    const heading = document.createElement("h2");
    heading.textContent = "Start a new chat";

    const paragraph = document.createElement("p");
    paragraph.textContent =
      "Send a message. Your conversation will be saved.";

    empty.append(heading, paragraph);
    container.appendChild(empty);
  }

  if ($("chatInput")) $("chatInput").value = "";

  renderChatHistory();
  showDashboardPanel("chat");
}

// 14. OPEN OLD CONVERSATION

async function openConversation(id) {
  if (!currentUser) return;

  currentConversationId = id;

  const conversation = conversations.find((item) => item.id === id);

  if ($("currentChatTitle")) {
    $("currentChatTitle").textContent =
      conversation?.title || "Chat";
  }

  showDashboardPanel("chat");
  renderChatHistory();

  const container = $("chatMessages");
  if (!container) return;

  container.replaceChildren();

  const { data, error } = await supabaseClient
    .from("messages")
    .select("*")
    .eq("conversation_id", id)
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: true });

  if (error) {
    alert("Could not load chat: " + error.message);
    return;
  }

  if (!data || data.length === 0) {
    showEmptyChatMessage();
    return;
  }

  data.forEach((message) => {
    renderMessage(message.content, message.role);
  });
}

function showEmptyChatMessage() {
  const container = $("chatMessages");
  if (!container) return;

  const empty = document.createElement("div");
  empty.className = "chat-empty-state";
  empty.textContent = "This chat is empty. Send a message to begin.";

  container.appendChild(empty);
}

// 15. DISPLAY MESSAGE + PRIVATE IMAGE HISTORY

function renderMessage(content, role) {
  const container = $("chatMessages");
  if (!container) return;

  container.querySelector(".chat-empty-state")?.remove();

  const message = document.createElement("div");
  message.className = "chat-message " + role;

  const bubble = document.createElement("div");
  bubble.className = "chat-bubble";

  const imagePaths = [];

  const cleanContent = String(content || "").replace(
    /\[\[NEXA_IMAGE:([^\]]+)\]\]/g,
    (match, path) => {
      imagePaths.push(path);
      return "";
    }
  ).trim();

  if (cleanContent) {
    if (role === "assistant" && window.marked && window.DOMPurify) {
      const formatted = marked.parse(cleanContent, {
        gfm: true,
        breaks: true
      });

      bubble.innerHTML = DOMPurify.sanitize(formatted);
    } else {
      bubble.textContent = cleanContent;
    }
  }

  imagePaths.forEach((path) => {
    const image = document.createElement("img");
    image.alt = "NexaAI image";
    image.loading = "lazy";

    image.style.cssText =
      "display:block;max-width:100%;width:auto;max-height:420px;object-fit:contain;border-radius:12px;margin-top:10px;";

    bubble.appendChild(image);

    supabaseClient.storage
      .from("chat-images")
      .createSignedUrl(path, 3600)
      .then(({ data, error }) => {
        if (error || !data?.signedUrl) {
          image.remove();
          return;
        }

        image.src = data.signedUrl;
      })
      .catch(() => image.remove());
  });

  message.appendChild(bubble);
  container.appendChild(message);
  container.scrollTop = container.scrollHeight;
}

/* =========================================
   16. NEXAAI CHAT + IMAGE GENERATION
   Gemini Chat + Cloudflare Workers AI
========================================= */

// Improved image prompt detection

function isImagePrompt(text) {
  const prompt = String(text || "").toLowerCase().trim();

  const englishPatterns = [
    /\b(generate|create|make|draw|design|paint|illustrate|produce)\b.{0,150}\b(image|picture|photo|logo|poster|illustration|artwork|wallpaper|thumbnail|portrait|banner|icon|graphic)\b/i,

    /\b(image|picture|photo|logo|poster|wallpaper|banner|artwork)\b.{0,100}\b(generate|create|make|draw|design|edit|modify|transform)\b/i,

    /\b(edit|modify|transform|convert)\b.{0,100}\b(image|picture|photo|artwork)\b/i,

    /\b(image|picture|photo|logo|poster|wallpaper|banner|artwork)\b/i.test
      ? /$^/
      : /\b(create|generate|make|draw|design)\b.{0,100}\b(of|for)\b.{0,100}\b(image|picture|photo|logo|poster|artwork)\b/i
  ];

  const hindiPatterns = [
    /\b(image|picture|photo|tasveer|chitra|logo|poster|wallpaper|banner)\b.{0,100}\b(banao|bana do|bana ke do|create karo|generate karo|edit karo|design karo)\b/i,

    /\b(banao|bana do|bana ke do|create karo|generate karo|design karo)\b.{0,100}\b(image|picture|photo|tasveer|logo|poster|wallpaper|banner)\b/i,

    /\b(photo|image|tasveer)\s*(edit|change|modify)\s*(karo|kar do)\b/i
  ];

  return [...englishPatterns, ...hindiPatterns].some((pattern) =>
    pattern.test(prompt)
  );
}

// Resize reference image for the image model

async function resizeImageForAI(file) {
  if (!window.createImageBitmap) {
    throw new Error(
      "Your browser cannot process this image. Please try a recent browser."
    );
  }

  const bitmap = await createImageBitmap(file);

  const maxDimension = 512;
  const scale = Math.min(
    1,
    maxDimension / Math.max(bitmap.width, bitmap.height)
  );

  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (!context) {
    bitmap.close?.();
    throw new Error("Could not process the selected image.");
  }

  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Image processing failed."));
        return;
      }

      resolve(blob);
    }, "image/jpeg", 0.86);
  });
}

// Convert Blob to Base64

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      resolve(String(reader.result).split(",")[1]);
    };

    reader.onerror = () => {
      reject(new Error("Could not read the selected image."));
    };

    reader.readAsDataURL(blob);
  });
}

// Convert Base64 response to image Blob

function base64ToImageBlob(base64, mimeType = "image/png") {
  const clean = String(base64).replace(
    /^data:image\/[^;]+;base64,/,
    ""
  );

  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return new Blob([bytes], { type: mimeType });
}

// Save image in private Supabase Storage

async function saveNexaImage(blob, conversationId, extension) {
  const path =
    `${currentUser.id}/${conversationId}/${crypto.randomUUID()}.${extension}`;

  const { data, error } = await supabaseClient.storage
    .from("chat-images")
    .upload(path, blob, {
      contentType: blob.type || "image/png",
      upsert: false
    });

  if (error) throw error;

  return data.path;
}

// Save chat message

async function saveNexaMessage(conversationId, role, content) {
  const { data, error } = await supabaseClient
    .from("messages")
    .insert({
      conversation_id: conversationId,
      user_id: currentUser.id,
      role,
      content
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Main chat submit handler

$("chatForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) {
    openAuthModal("login");
    return;
  }

  if (isSending) return;

  const input = $("chatInput");
  const button = $("sendMessageBtn");

  const content = input?.value.trim() || "";
  const selectedImage = nexaSelectedImage;

  if (!content && !selectedImage) return;

  if (selectedImage && !content) {
    alert("Please describe how you want NexaAI to edit this image.");
    return;
  }

  const imageMode =
    Boolean(selectedImage) || isImagePrompt(content);

  // Debugging information
  console.log("NEXAAI IMAGE DEBUG:", {
    prompt: content,
    imageMode: imageMode,
    selectedImage: Boolean(selectedImage)
  });

  isSending = true;

  if (button) {
    button.disabled = true;
    button.textContent = imageMode ? "Creating..." : "Thinking...";
  }

  try {
    let conversationId = currentConversationId;

    // Create conversation if needed

    if (!conversationId) {
      const title =
        content.length > 40
          ? content.substring(0, 40) + "..."
          : (content || "New Chat");

      const { data, error } = await supabaseClient
        .from("conversations")
        .insert({
          user_id: currentUser.id,
          title
        })
        .select()
        .single();

      if (error) throw error;

      conversationId = data.id;
      currentConversationId = data.id;

      if ($("currentChatTitle")) {
        $("currentChatTitle").textContent = title;
      }
    }

    // Load previous conversation messages

    const {
      data: previousMessages,
      error: historyError
    } = await supabaseClient
      .from("messages")
      .select("role, content")
      .eq("conversation_id", conversationId)
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: true });

    if (historyError) throw historyError;

    const history = (previousMessages || [])
      .slice(-10)
      .map((msg) => {
        const cleanText = String(msg.content || "")
          .replace(/\[\[NEXA_IMAGE:[^\]]+\]\]/g, "")
          .trim();

        return {
          role: msg.role === "assistant" ? "model" : "user",
          parts: [{ text: cleanText }]
        };
      })
      .filter((msg) => msg.parts[0].text);

    let userImagePath = null;
    let imageBase64 = null;

    // Process selected image

    if (selectedImage) {
      const extension =
        selectedImage.type === "image/png"
          ? "png"
          : selectedImage.type === "image/webp"
            ? "webp"
            : selectedImage.type === "image/gif"
              ? "gif"
              : "jpg";

      userImagePath = await saveNexaImage(
        selectedImage,
        conversationId,
        extension
      );

      const resizedBlob = await resizeImageForAI(selectedImage);
      imageBase64 = await blobToBase64(resizedBlob);
    }

    // Save user message

    let userContent = content;

    if (userImagePath) {
      userContent += `\n[[NEXA_IMAGE:${userImagePath}]]`;
    }

    const savedMessage = await saveNexaMessage(
      conversationId,
      "user",
      userContent
    );

    renderMessage(savedMessage.content, "user");

    if (input) input.value = "";

    if (typeof window.clearNexaAttachment === "function") {
      window.clearNexaAttachment();
    }

    // Call Supabase Edge Function

    console.log(
      "NexaAI request mode:",
      imageMode ? "IMAGE" : "CHAT"
    );

    const { data: aiData, error: aiError } =
      await supabaseClient.functions.invoke(
        "clever-function",
        {
          body: imageMode
            ? {
                mode: "image",
                message: content,
                imageBase64,
                mimeType: "image/jpeg"
              }
            : {
                mode: "chat",
                message: content,
                history
              }
        }
      );

    if (aiError) {
      throw new Error(
        aiError.message || "AI connection failed."
      );
    }

    if (!aiData || aiData.error) {
      throw new Error(
        aiData?.error || "NexaAI could not respond."
      );
    }

    let assistantContent;

    // IMAGE GENERATION RESPONSE

    if (imageMode) {
      if (!aiData.image) {
        throw new Error(
          aiData.reply
            ? "Image request reached the server, but the server returned a chat response. Please redeploy the updated clever-function Edge Function."
            : "Image generation failed. Please check the clever-function logs."
        );
      }

      const generatedBlob = base64ToImageBlob(
        aiData.image,
        aiData.mimeType || "image/png"
      );

      const generatedPath = await saveNexaImage(
        generatedBlob,
        conversationId,
        "png"
      );

      assistantContent =
        `Here's your image! 🎨\n[[NEXA_IMAGE:${generatedPath}]]`;

    } else {

      // NORMAL GEMINI CHAT RESPONSE

      if (!aiData.reply) {
        throw new Error("NexaAI returned an empty response.");
      }

      assistantContent = aiData.reply;
    }

    // Save assistant reply

    const savedReply = await saveNexaMessage(
      conversationId,
      "assistant",
      assistantContent
    );

    renderMessage(savedReply.content, "assistant");

    // Update conversation timestamp

    const { error: updateError } = await supabaseClient
      .from("conversations")
      .update({
        updated_at: new Date().toISOString()
      })
      .eq("id", conversationId)
      .eq("user_id", currentUser.id);

    if (updateError) {
      console.error(
        "Conversation update:",
        updateError.message
      );
    }

    await loadDashboardData();

    console.log(
      imageMode
        ? "NexaAI image created and saved!"
        : "NexaAI chat response saved!"
    );

  } catch (error) {
    console.error("NexaAI Error:", error);

    renderMessage(
      "Sorry! " + (error.message || "Something went wrong."),
      "assistant"
    );

  } finally {
    isSending = false;

    if (button) {
      button.disabled = false;
      button.textContent = "Send";
    }

    input?.focus();
  }
});

// 17. CHAT SUGGESTIONS

document.querySelectorAll(".suggestion, .suggestion-btn")
  .forEach((button) => {
    button.addEventListener("click", () => {
      const input = $("chatInput");
      if (!input) return;

      input.value =
        button.dataset.prompt || button.textContent.trim();

      input.focus();
    });
  });

// 18. SEARCH AND FILTERS

const searchInput = $("searchInput");
const searchBtn = $("searchBtn");

const toolCards = document.querySelectorAll(".tool-card");
const filterButtons = document.querySelectorAll(".filter-btn");

let activeCategory = "all";

function filterTools() {
  const query =
    searchInput?.value.toLowerCase().trim() || "";

  let visibleCount = 0;

  toolCards.forEach((card) => {
    const text = card.textContent.toLowerCase();
    const category = card.dataset.category || "all";

    const matchesText = text.includes(query);

    const matchesCategory =
      activeCategory === "all" ||
      category === activeCategory;

    const visible = matchesText && matchesCategory;

    card.style.display = visible ? "" : "none";

    if (visible) visibleCount++;
  });

  if ($("noResults")) {
    $("noResults").style.display =
      visibleCount ? "none" : "block";
  }
}

searchBtn?.addEventListener("click", filterTools);
searchInput?.addEventListener("input", filterTools);

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((item) => {
      item.classList.remove("active");
    });

    button.classList.add("active");
    activeCategory = button.dataset.category || "all";

    filterTools();
  });
});

// 19. MOBILE MENU

$("menuToggle")?.addEventListener("click", () => {
  $("navLinks")?.classList.toggle("active");
});

// 20. SESSION INITIALIZATION

async function initializeApp() {
  try {
    const { data, error } =
      await supabaseClient.auth.getSession();

    if (error) throw error;

    currentUser = data.session?.user || null;

    if (currentUser) {
      await enterDashboard();
    } else {
      showHome();
    }

  } catch (error) {
    console.error("Initialization error:", error);
    showHome();
  }
}

// Auth changes

supabaseClient.auth.onAuthStateChange((event, session) => {
  currentUser = session?.user || null;

  if (event === "SIGNED_IN" && currentUser) {
    closeAuthModal();
    enterDashboard();
  }

  if (event === "SIGNED_OUT") {
    currentUser = null;
    currentConversationId = null;
    conversations = [];
    showHome();
  }
});

// 21. START

initializeApp();

console.log("NexaAI complete script loaded!");

/* =================================
   NEXAAI THREE DOT MENU
================================= */

(function () {
  if (document.getElementById("nexaMenuButton")) return;

  const style = document.createElement("style");

  style.textContent = `
    #nexaMenuButton {
      border: 1px solid #e9e4fa;
      background: white;
      color: #25213b;
      border-radius: 12px;
      width: 42px;
      height: 42px;
      font-size: 25px;
      cursor: pointer;
    }

    #nexaDropdown {
      display: none;
      position: absolute;
      top: 52px;
      right: 0;
      width: 255px;
      max-height: 75vh;
      overflow-y: auto;
      padding: 10px;
      background: rgba(255,255,255,.97);
      backdrop-filter: blur(18px);
      border: 1px solid #eee8ff;
      border-radius: 18px;
      box-shadow: 0 15px 45px rgba(65,40,120,.16);
      z-index: 99999;
    }

    #nexaDropdown.open {
      display: block;
    }

    #nexaDropdown .menu-heading {
      padding: 10px;
      color: #8b7cae;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 1px;
    }

    #nexaDropdown a,
    #nexaDropdown button {
      display: flex;
      width: 100%;
      align-items: center;
      gap: 12px;
      padding: 11px 12px;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: #28243b;
      text-decoration: none;
      font-size: 14px;
      font-weight: 600;
      text-align: left;
      cursor: pointer;
    }

    #nexaDropdown a:hover,
    #nexaDropdown button:hover {
      background: #f3efff;
      color: #7655ee;
    }

    #nexaDropdown .menu-divider {
      height: 1px;
      background: #eeeaf6;
      margin: 7px 4px;
    }
  `;

  document.head.appendChild(style);

  const wrapper = document.createElement("div");

  wrapper.style.cssText =
    "position:relative;display:inline-block;z-index:99999;";

  const trigger = document.createElement("button");

  trigger.id = "nexaMenuButton";
  trigger.type = "button";
  trigger.textContent = "⋮";
  trigger.setAttribute("aria-label", "Open menu");

  const menu = document.createElement("div");
  menu.id = "nexaDropdown";

  menu.innerHTML = `
    <div class="menu-heading">QUICK MENU</div>
    <button data-action="dashboard">▦ Dashboard</button>
    <button data-action="chat">▤ AI Chat</button>
    <button data-action="history">◷ Chat History</button>

    <div class="menu-divider"></div>
    <div class="menu-heading">AI TOOLS</div>

    <a href="tools/writer.html">✍️ AI Writer</a>
    <a href="tools/study.html">📚 Study Assistant</a>
    <a href="tools/summarizer.html">📝 Summarizer</a>
    <a href="tools/coding.html">💻 Coding Assistant</a>
    <a href="tools/planner.html">📅 AI Planner</a>
    <a href="tools/prompt.html">✨ Prompt Generator</a>

    <div class="menu-divider"></div>
    <div class="menu-heading">ACCOUNT</div>
    <button data-action="profile">👤 My Profile</button>
    <button data-action="logout">↪ Logout</button>
  `;

  wrapper.append(trigger, menu);

  const target =
    document.querySelector(".nav-actions") ||
    document.querySelector(".navbar .container") ||
    document.querySelector("nav");

  if (target) {
    target.appendChild(wrapper);
  } else {
    wrapper.style.position = "fixed";
    wrapper.style.top = "15px";
    wrapper.style.right = "15px";
    document.body.appendChild(wrapper);
  }

  trigger.addEventListener("click", (event) => {
    event.stopPropagation();
    menu.classList.toggle("open");
  });

  document.addEventListener("click", (event) => {
    if (!wrapper.contains(event.target)) {
      menu.classList.remove("open");
    }
  });

  menu.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    menu.classList.remove("open");

    if (action === "dashboard") showDashboard();

    if (action === "chat") {
      showDashboard();
      showDashboardPanel("chat");
    }

    if (action === "history") {
      showDashboard();
      showDashboardPanel("chat");
      renderChatHistory();
    }

    if (action === "profile") {
      showDashboard();
      showDashboardPanel("profile");
    }

    if (action === "logout") logout();
  });
})();

/* =========================================
   NEXAAI - CAMERA + IMAGE ATTACHMENTS
========================================= */

(function () {
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");

  if (!form || !input) return;

  const controls = document.createElement("div");
  controls.id = "nexaAttachmentControls";

  controls.innerHTML = `
    <div class="nexa-attachment-actions">
      <button type="button" id="nexaCameraBtn" title="Take a photo">📷 Camera</button>
      <button type="button" id="nexaFileBtn" title="Choose an image">📎 Choose Image</button>
    </div>

    <input type="file" id="nexaCameraInput" accept="image/*" capture="environment" hidden>
    <input type="file" id="nexaFileInput" accept="image/*" hidden>
    <div id="nexaAttachmentPreview" hidden></div>
  `;

  form.parentNode.insertBefore(controls, form);

  const style = document.createElement("style");

  style.textContent = `
    #nexaAttachmentControls {
      width: 100%;
      margin-bottom: 10px;
    }

    .nexa-attachment-actions {
      display: flex;
      gap: 9px;
      flex-wrap: wrap;
    }

    .nexa-attachment-actions button {
      border: 1px solid #e8e2fa;
      background: #fff;
      color: #6040d6;
      border-radius: 10px;
      padding: 9px 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: .2s;
    }

    .nexa-attachment-actions button:hover {
      background: #f3efff;
      border-color: #7655ee;
    }

    #nexaAttachmentPreview {
      margin-top: 12px;
      padding: 12px;
      background: #f8f6ff;
      border: 1px solid #e8e2fa;
      border-radius: 13px;
      max-width: 320px;
    }

    .nexa-preview-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .nexa-preview-name {
      font-size: 13px;
      color: #28243b;
      overflow-wrap: anywhere;
    }

    #nexaRemoveAttachment {
      border: 0;
      background: #eee8ff;
      color: #6040d6;
      border-radius: 8px;
      padding: 5px 9px;
      cursor: pointer;
    }

    .nexa-preview-image {
      display: block;
      max-width: 100%;
      max-height: 180px;
      object-fit: contain;
      margin-top: 10px;
      border-radius: 9px;
    }

    @media(max-width:600px) {
      .nexa-attachment-actions button {
        padding: 9px 12px;
      }
    }
  `;

  document.head.appendChild(style);

  const cameraInput = document.getElementById("nexaCameraInput");
  const fileInput = document.getElementById("nexaFileInput");
  const preview = document.getElementById("nexaAttachmentPreview");

  let previewURL = null;

  document.getElementById("nexaCameraBtn")
    .addEventListener("click", () => cameraInput.click());

  document.getElementById("nexaFileBtn")
    .addEventListener("click", () => fileInput.click());

  window.clearNexaAttachment = function () {
    nexaSelectedImage = null;

    if (previewURL) {
      URL.revokeObjectURL(previewURL);
      previewURL = null;
    }

    cameraInput.value = "";
    fileInput.value = "";

    preview.replaceChildren();
    preview.hidden = true;
  };

  function selectImage(file) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("Image must be smaller than 10 MB.");
      return;
    }

    window.clearNexaAttachment();

    nexaSelectedImage = file;
    preview.hidden = false;

    const top = document.createElement("div");
    top.className = "nexa-preview-top";

    const name = document.createElement("span");
    name.className = "nexa-preview-name";
    name.textContent = "📎 " + file.name;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.id = "nexaRemoveAttachment";
    remove.textContent = "Remove";

    remove.addEventListener(
      "click",
      window.clearNexaAttachment
    );

    top.append(name, remove);
    preview.appendChild(top);

    previewURL = URL.createObjectURL(file);

    const image = document.createElement("img");
    image.className = "nexa-preview-image";
    image.src = previewURL;
    image.alt = "Selected image preview";

    preview.appendChild(image);
  }

  cameraInput.addEventListener("change", () => {
    selectImage(cameraInput.files[0]);
  });

  fileInput.addEventListener("change", () => {
    selectImage(fileInput.files[0]);
  });

  input.required = false;

  console.log(
    "NexaAI integrated image attachment controls loaded!"
  );
})();

/* =================================
   NEXAAI SETTINGS - THEME SYSTEM
================================= */

(() => {
  const themeButtons = document.querySelectorAll(".theme-option");
  const themeStatus = document.getElementById("themeStatus");
  const themeMedia = window.matchMedia("(prefers-color-scheme: dark)");

  function applyTheme(theme) {
    const actualTheme =
      theme === "system"
        ? (themeMedia.matches ? "dark" : "light")
        : theme;

    document.documentElement.dataset.theme = actualTheme;

    themeButtons.forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.theme === theme
      );
    });

    if (themeStatus) {
      themeStatus.textContent =
        theme === "system"
          ? "System appearance selected."
          : `${theme === "dark" ? "Dark" : "Light"} mode selected.`;
    }
  }

  themeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const theme = button.dataset.theme;

      if (!["light", "dark", "system"].includes(theme)) return;

      localStorage.setItem("nexai-theme", theme);
      applyTheme(theme);
    });
  });

  const savedTheme =
    localStorage.getItem("nexai-theme") || "light";

  applyTheme(savedTheme);

  themeMedia.addEventListener("change", () => {
    if (localStorage.getItem("nexai-theme") === "system") {
      applyTheme("system");
    }
  });
})();
