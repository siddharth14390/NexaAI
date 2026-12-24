
/* =========================================
   NEXAAI - COMPLETE APP SCRIPT
   Auth + Dashboard + Profile + Chat History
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

$("loginBtn")?.addEventListener("click", () => {
  openAuthModal("login");
});

$("closeModal")?.addEventListener("click", closeAuthModal);

$("loginTab")?.addEventListener("click", () => {
  openAuthModal("login");
});

$("signupTab")?.addEventListener("click", () => {
  openAuthModal("signup");
});

$("heroLoginBtn")?.addEventListener("click", () => {
  openAuthModal("login");
});

$("workspaceLoginBtn")?.addEventListener("click", () => {
  openAuthModal("login");
});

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
  }

  if (panel === "chat") {
    $("chatInput")?.focus();
  }

  const activeButtons = {
    overview: $("dashboardHomeBtn"),
    chat: $("openChatBtn"),
    profile: $("profileBtn")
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

  if ($("dashboardAvatar")) {
    $("dashboardAvatar").textContent = initial;
  }

  if ($("profileAvatar")) {
    $("profileAvatar").textContent = initial;
  }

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

    button.addEventListener("click", () => {
      openConversation(chat.id);
    });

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

    button.addEventListener("click", () => {
      openConversation(chat.id);
    });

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

// 15. DISPLAY MESSAGE

function renderMessage(content, role) {
  const container = $("chatMessages");
  if (!container) return;

  container.querySelector(".chat-empty-state")?.remove();

  const message = document.createElement("div");
  message.className = "chat-message " + role;

  const bubble = document.createElement("div");
  bubble.className = "chat-bubble";
  if (role === "assistant" && window.marked && window.DOMPurify) {
  const formatted = marked.parse(content, {
    gfm: true,
    breaks: true
  });

  bubble.innerHTML = DOMPurify.sanitize(formatted);
} else {
  bubble.textContent = content;
}

  message.appendChild(bubble);
  container.appendChild(message);

  container.scrollTop = container.scrollHeight;
}



/* =========================================
   NEXAAI CHAT THINKING INDICATOR
========================================= */

(function addThinkingStyles() {
  if (document.getElementById("nexa-thinking-style")) return;

  const style = document.createElement("style");
  style.id = "nexa-thinking-style";

  style.textContent = `
    .nexa-thinking {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 14px 0;
      animation: nexaFadeIn .25s ease;
    }

    .nexa-thinking-icon {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #7655ee;
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .nexa-thinking-dots {
      display: flex;
      gap: 5px;
      padding: 13px 16px;
      background: #f3f0ff;
      border-radius: 14px;
    }

    .nexa-thinking-dots span {
      width: 7px;
      height: 7px;
      background: #7655ee;
      border-radius: 50%;
      animation: nexaDot 1.2s infinite ease-in-out;
    }

    .nexa-thinking-dots span:nth-child(2) {
      animation-delay: .2s;
    }

    .nexa-thinking-dots span:nth-child(3) {
      animation-delay: .4s;
    }

    @keyframes nexaDot {
      0%, 60%, 100% {
        transform: translateY(0);
        opacity: .4;
      }
      30% {
        transform: translateY(-5px);
        opacity: 1;
      }
    }

    @keyframes nexaFadeIn {
      from { opacity: 0; transform: translateY(5px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `;

  document.head.appendChild(style);
})();

function showNexaThinking() {
  const container = $("chatMessages");
  if (!container) return;

  removeNexaThinking();

  const thinking = document.createElement("div");
  thinking.id = "nexaThinking";
  thinking.className = "nexa-thinking";

  thinking.innerHTML = `
    <div class="nexa-thinking-icon">✦</div>
    <div class="nexa-thinking-dots">
      <span></span>
      <span></span>
      <span></span>
    </div>
  `;

  container.appendChild(thinking);
  container.scrollTop = container.scrollHeight;
}

function removeNexaThinking() {
  $("nexaThinking")?.remove();
}

/* =========================================
   16. GEMINI AI CHAT + SAVE HISTORY
========================================= */

$("chatForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) {
    openAuthModal("login");
    return;
  }

  if (isSending) return;

  const input = $("chatInput");
  const button = $("sendMessageBtn");
  const content = input?.value.trim();

  if (!content) return;

  isSending = true;

  if (button) button.disabled = true;

  try {
    let conversationId = currentConversationId;

    if (!conversationId) {
      const title = content.length > 40
        ? content.substring(0, 40) + "..."
        : content;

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

    const { data: previousMessages, error: historyError } =
      await supabaseClient
        .from("messages")
        .select("role, content")
        .eq("conversation_id", conversationId)
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: true });

    if (historyError) throw historyError;

    const history = (previousMessages || [])
      .slice(-10)
      .map((msg) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }]
      }));

    const { data: savedMessage, error: messageError } =
      await supabaseClient
        .from("messages")
        .insert({
          conversation_id: conversationId,
          user_id: currentUser.id,
          role: "user",
          content
        })
        .select()
        .single();

    if (messageError) throw messageError;

    renderMessage(savedMessage.content, "user");
    input.value = "";

    // Show thinking inside chat
    showNexaThinking();

    const { data: aiData, error: aiError } =
      await supabaseClient.functions.invoke(
        "clever-function",
        {
          body: {
            message: content,
            history
          }
        }
      );

    if (aiError) {
      throw new Error(aiError.message || "AI connection failed");
    }

    if (!aiData || aiData.error || !aiData.reply) {
      throw new Error(aiData?.error || "AI did not return a reply");
    }

    const { data: savedReply, error: replyError } =
      await supabaseClient
        .from("messages")
        .insert({
          conversation_id: conversationId,
          user_id: currentUser.id,
          role: "assistant",
          content: aiData.reply
        })
        .select()
        .single();

    if (replyError) throw replyError;

    removeNexaThinking();
    renderMessage(savedReply.content, "assistant");

    const { error: updateError } = await supabaseClient
      .from("conversations")
      .update({
        updated_at: new Date().toISOString()
      })
      .eq("id", conversationId)
      .eq("user_id", currentUser.id);

    if (updateError) {
      console.error("Update error:", updateError.message);
    }

    await loadDashboardData();

    console.log("NexaAI response received and saved!");

  } catch (error) {
    console.error("NexaAI Error:", error);

    removeNexaThinking();

    renderMessage(
      "Sorry! " + error.message,
      "assistant"
    );

  } finally {
    isSending = false;
    removeNexaThinking();

    if (button) {
      button.disabled = false;
      button.textContent = "Send";
    }

    input?.focus();
  }
});

  



// 17. CHAT SUGGESTIONS

document.querySelectorAll(".suggestion, .suggestion-btn").forEach((button) => {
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
  const query = searchInput?.value.toLowerCase().trim() || "";
  let visibleCount = 0;

  toolCards.forEach((card) => {
    const text = card.textContent.toLowerCase();
    const category = card.dataset.category || "all";

    const matchesText = text.includes(query);
    const matchesCategory =
      activeCategory === "all" || category === activeCategory;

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
    filterButtons.forEach((item) => item.classList.remove("active"));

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

    // Avoid duplicate dashboard load during initial page load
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

/* ===== NEXAAI THREE DOT MENU ===== */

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

    #nexaDropdown.open { display: block; }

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
   NEXAAI - CAMERA + FILE ATTACHMENTS
   Original design preserved
========================================= */

(function () {
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  const sendButton = document.getElementById("sendMessageBtn");

  if (!form || !input || !sendButton) return;

  let selectedFile = null;
  let previewURL = null;
  let attachmentBusy = false;

  // Add attachment controls
  const controls = document.createElement("div");
  controls.id = "nexaAttachmentControls";

  controls.innerHTML = `
    <div class="nexa-attachment-actions">
      <button type="button" id="nexaCameraBtn" title="Take a photo">
        📷 Camera
      </button>

      <button type="button" id="nexaFileBtn" title="Choose a file">
        📎 Files
      </button>
    </div>

    <input
      type="file"
      id="nexaCameraInput"
      accept="image/*"
      capture="environment"
      hidden
    >

    <input
      type="file"
      id="nexaFileInput"
      accept="image/*,.pdf,.doc,.docx,.txt,.csv"
      hidden
    >

    <div id="nexaAttachmentPreview" hidden></div>
  `;

  form.parentNode.insertBefore(controls, form);

  // Attachment styling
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

    .nexa-chat-attachment {
      margin-top: 8px;
      padding: 10px;
      background: #f5f1ff;
      border: 1px solid #e7defc;
      border-radius: 10px;
      font-size: 13px;
      overflow-wrap: anywhere;
    }

    .nexa-chat-attachment img {
      display: block;
      max-width: 220px;
      max-height: 180px;
      margin-top: 8px;
      border-radius: 9px;
    }

    .nexa-chat-attachment a {
      color: #6040d6;
      font-weight: 600;
    }

    @media(max-width: 600px) {
      .nexa-attachment-actions button {
        padding: 9px 12px;
      }
    }
  `;

  document.head.appendChild(style);

  const cameraInput = document.getElementById("nexaCameraInput");
  const fileInput = document.getElementById("nexaFileInput");
  const preview = document.getElementById("nexaAttachmentPreview");

  document.getElementById("nexaCameraBtn")
    .addEventListener("click", () => cameraInput.click());

  document.getElementById("nexaFileBtn")
    .addEventListener("click", () => fileInput.click());

  function clearAttachment() {
    selectedFile = null;

    if (previewURL) {
      URL.revokeObjectURL(previewURL);
      previewURL = null;
    }

    cameraInput.value = "";
    fileInput.value = "";
    preview.replaceChildren();
    preview.hidden = true;
  }

  function selectAttachment(file) {
    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
      "text/csv"
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Ye file type supported nahi hai.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("File 10 MB se chhoti honi chahiye.");
      return;
    }

    clearAttachment();
    selectedFile = file;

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

    remove.addEventListener("click", clearAttachment);

    top.append(name, remove);
    preview.appendChild(top);

    if (file.type.startsWith("image/")) {
      previewURL = URL.createObjectURL(file);

      const image = document.createElement("img");
      image.className = "nexa-preview-image";
      image.src = previewURL;
      image.alt = "Selected image preview";

      preview.appendChild(image);
    }
  }

  cameraInput.addEventListener("change", () => {
    selectAttachment(cameraInput.files[0]);
  });

  fileInput.addEventListener("change", () => {
    selectAttachment(fileInput.files[0]);
  });

  // Allow sending an attachment without text
  input.required = false;

  function renderAttachmentInChat(file, url) {
    const container = document.getElementById("chatMessages");
    if (!container) return;

    const message = document.createElement("div");
    message.className = "chat-message user";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    const attachment = document.createElement("div");
    attachment.className = "nexa-chat-attachment";

    const label = document.createElement("div");
    label.textContent = "📎 " + file.name;

    attachment.appendChild(label);

    if (file.type.startsWith("image/")) {
      const image = document.createElement("img");
      image.src = url;
      image.alt = file.name;
      attachment.appendChild(image);
    }

    bubble.appendChild(attachment);
    message.appendChild(bubble);
    container.appendChild(message);

    container.scrollTop = container.scrollHeight;
  }

  // Capture submit before the original text-only handler
  form.addEventListener("submit", async (event) => {
    if (!selectedFile) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    if (!currentUser) {
      openAuthModal("login");
      return;
    }

    if (attachmentBusy || isSending) return;

    const file = selectedFile;
    const messageText = input.value.trim();

    attachmentBusy = true;
    isSending = true;
    sendButton.disabled = true;

    let savedURL = null;

    try {
      let conversationId = currentConversationId;

      // Create conversation if needed
      if (!conversationId) {
        const title = messageText
          ? messageText.substring(0, 40)
          : file.name.substring(0, 40);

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

        if (document.getElementById("currentChatTitle")) {
          document.getElementById("currentChatTitle").textContent = title;
        }
      }

      // Save message text and attachment filename
      const savedContent =
        (messageText ? messageText + "\n" : "") +
        "[Attachment: " + file.name + "]";

      const { error: messageError } = await supabaseClient
        .from("messages")
        .insert({
          conversation_id: conversationId,
          user_id: currentUser.id,
          role: "user",
          content: savedContent
        });

      if (messageError) throw messageError;

      const { error: updateError } = await supabaseClient
        .from("conversations")
        .update({
          updated_at: new Date().toISOString()
        })
        .eq("id", conversationId)
        .eq("user_id", currentUser.id);

      if (updateError) throw updateError;

      // Show text
      if (messageText) {
        renderMessage(messageText, "user");
      }

      // Show attachment in current session
      if (file.type.startsWith("image/")) {
        savedURL = URL.createObjectURL(file);
      }

      renderAttachmentInChat(file, savedURL);

      input.value = "";
      clearAttachment();

      await loadDashboardData();

      console.log("Attachment message saved.");

    } catch (error) {
      console.error("Attachment error:", error);
      alert("Message save nahi hua: " + error.message);

    } finally {
      attachmentBusy = false;
      isSending = false;
      sendButton.disabled = false;
      input.focus();
    }
  }, true);

  console.log("NexaAI camera and file attachment controls loaded!");
})();

/* =================================
   NEXAAI SETTINGS - THEME SYSTEM
================================= */

(() => {
  const settingsBtn = document.getElementById("settingsBtn");
  const settingsPanel = document.getElementById("settingsPanel");

  if (!settingsBtn || !settingsPanel) return;

  const themeButtons = document.querySelectorAll(".theme-option");
  const themeStatus = document.getElementById("themeStatus");

  function applyTheme(theme) {
    const actualTheme =
      theme === "system"
        ? (window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light")
        : theme;

    document.documentElement.dataset.theme = actualTheme;

    themeButtons.forEach(button => {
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

  function saveTheme(theme) {
    localStorage.setItem("nexai-theme", theme);
    applyTheme(theme);
  }

  settingsBtn.addEventListener("click", () => {
    document.querySelectorAll(".dashboard-panel").forEach(panel => {
      panel.classList.add("hidden");
    });

    settingsPanel.classList.remove("hidden");

    document.querySelectorAll(".sidebar-link").forEach(button => {
      button.classList.remove("active");
    });

    settingsBtn.classList.add("active");
  });

  themeButtons.forEach(button => {
    button.addEventListener("click", () => {
      saveTheme(button.dataset.theme);
    });
  });

  const savedTheme = localStorage.getItem("nexai-theme") || "light";
  applyTheme(savedTheme);

  window.matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", () => {
      if (localStorage.getItem("nexai-theme") === "system") {
        applyTheme("system");
      }
    });
})();

// NEXAAI PWA SERVICE WORKER
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then(() => console.log("NexaAI App Ready!"))
      .catch((error) =>
        console.error("Service Worker Error:", error)
      );
  });
}
