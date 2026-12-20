
/* =========================================
   NEXAAI - AUTH + DASHBOARD + CHAT SYSTEM
========================================= */

// SUPABASE CONFIG
const SUPABASE_URL = "https://ztbwfwxkcycmbvnemlgn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8zPGRSe1EWi0gr2dJB2Fcw_6J530jFJ";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// AUTH STATE
let authMode = "login";
let currentUser = null;
let currentConversationId = null;
let conversations = [];

// ELEMENTS
const $ = (id) => document.getElementById(id);

const authModal = $("authModal");
const authForm = $("authForm");
const authMessage = $("authMessage");

const homePage = $("homePage");
const dashboardPage = $("dashboardPage");
const mainFooter = $("mainFooter");

// =========================================
// AUTH MODAL
// =========================================

function openAuthModal(mode = "login") {
  authMode = mode;

  if (authModal) authModal.classList.add("active");

  $("authMessage").textContent = "";
  $("authSubmit").textContent =
    mode === "login" ? "Login" : "Create Account";

  $("authName").style.display =
    mode === "signup" ? "block" : "none";

  $("loginTab")?.classList.toggle("active", mode === "login");
  $("signupTab")?.classList.toggle("active", mode === "signup");
}

function closeAuthModal() {
  authModal?.classList.remove("active");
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

authModal?.addEventListener("click", (event) => {
  if (event.target === authModal) closeAuthModal();
});

// =========================================
// EMAIL LOGIN / SIGNUP
// =========================================

authForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = $("authName").value.trim();
  const email = $("authEmail").value.trim();
  const password = $("authPassword").value;

  const submitButton = $("authSubmit");

  submitButton.disabled = true;
  submitButton.textContent = "Please wait...";

  authMessage.textContent = "";

  try {
    let result;

    if (authMode === "signup") {
      result = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name
          },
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
      authMessage.textContent =
        "Account created! Please verify your email first.";
    } else {
      authMessage.textContent = "Login successful!";
      closeAuthModal();
    }

  } catch (error) {
    authMessage.textContent = error.message;
  } finally {
    submitButton.disabled = false;
    submitButton.textContent =
      authMode === "login" ? "Login" : "Create Account";
  }
});

// =========================================
// GOOGLE LOGIN
// =========================================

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
    authMessage.textContent = error.message;
  }
});

// =========================================
// DASHBOARD NAVIGATION
// =========================================

function showHome() {
  if (homePage) homePage.style.display = "block";
  if (dashboardPage) dashboardPage.style.display = "none";
  if (mainFooter) mainFooter.style.display = "block";
}

function showDashboard() {
  if (!currentUser) {
    openAuthModal("login");
    return;
  }

  if (homePage) homePage.style.display = "none";
  if (dashboardPage) dashboardPage.style.display = "block";
  if (mainFooter) mainFooter.style.display = "none";

  showDashboardPanel("overview");
  updateUserDetails();
  loadDashboardData();
}

function showDashboardPanel(panel) {
  document.querySelectorAll(".dashboard-panel").forEach((item) => {
    item.style.display = "none";
  });

  const selectedPanel = $(panel + "Panel");
  if (selectedPanel) selectedPanel.style.display = "block";

  if (panel === "chat") {
    $("chatInput")?.focus();
  }
}

$("dashboardBtn")?.addEventListener("click", showDashboard);

$("startChatBtn")?.addEventListener("click", () => {
  startNewChat();
});

$("newChatBtn")?.addEventListener("click", () => {
  startNewChat();
});

$("chatNewBtn")?.addEventListener("click", () => {
  startNewChat();
});

$("openChatBtn")?.addEventListener("click", () => {
  showDashboardPanel("chat");
});

$("dashboardHomeBtn")?.addEventListener("click", () => {
  showDashboardPanel("overview");
  loadDashboardData();
});

$("profileBtn")?.addEventListener("click", () => {
  showDashboardPanel("profile");
});

$("viewAllChatsBtn")?.addEventListener("click", () => {
  showDashboardPanel("chat");
  loadChatHistory();
});

// =========================================
// USER DETAILS
// =========================================

function updateUserDetails() {
  if (!currentUser) return;

  const name =
    currentUser.user_metadata?.full_name ||
    currentUser.user_metadata?.name ||
    currentUser.email.split("@")[0];

  const email = currentUser.email;
  const initial = name.charAt(0).toUpperCase();

  if ($("userInfo")) {
    $("userInfo").textContent = name;
  }

  if ($("dashboardWelcome")) {
    $("dashboardWelcome").textContent = "Welcome, " + name + "!";
  }

  if ($("dashboardAvatar")) {
    $("dashboardAvatar").textContent = initial;
  }

  if ($("profileName")) {
    $("profileName").textContent = name;
  }

  if ($("profileEmail")) {
    $("profileEmail").textContent = email;
  }

  if ($("profileAvatar")) {
    $("profileAvatar").textContent = initial;
  }

  if ($("loginBtn")) $("loginBtn").style.display = "none";
  if ($("dashboardBtn")) $("dashboardBtn").style.display = "inline-block";
  if ($("logoutBtn")) $("logoutBtn").style.display = "inline-block";
}

// =========================================
// LOGOUT
// =========================================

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

  if ($("loginBtn")) $("loginBtn").style.display = "inline-block";
  if ($("dashboardBtn")) $("dashboardBtn").style.display = "none";
  if ($("logoutBtn")) $("logoutBtn").style.display = "none";
}

$("logoutBtn")?.addEventListener("click", logout);
$("dashboardLogoutBtn")?.addEventListener("click", logout);
$("profileLogoutBtn")?.addEventListener("click", logout);

// =========================================
// DASHBOARD DATA
// =========================================

async function loadDashboardData() {
  if (!currentUser) return;

  const { data, error } = await supabaseClient
    .from("conversations")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error(error);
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

  if (!countError && $("totalMessages")) {
    $("totalMessages").textContent = count ?? 0;
  }
}

// =========================================
// CHAT HISTORY
// =========================================

function renderChatHistory() {
  const list = $("chatHistoryList");
  if (!list) return;

  list.replaceChildren();

  if (conversations.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No chats yet";
    empty.className = "history-empty";
    list.appendChild(empty);
    return;
  }

  conversations.forEach((chat) => {
    const button = document.createElement("button");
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
    button.className = "recent-chat-item";
    button.textContent = chat.title || "New Chat";

    button.addEventListener("click", () => {
      openConversation(chat.id);
    });

    list.appendChild(button);
  });
}

// =========================================
// NEW CHAT
// =========================================

function startNewChat() {
  if (!currentUser) {
    openAuthModal("login");
    return;
  }

  currentConversationId = null;

  if ($("currentChatTitle")) {
    $("currentChatTitle").textContent = "New Chat";
  }

  const messages = $("chatMessages");

  if (messages) {
    messages.replaceChildren();

    const emptyState = document.createElement("div");
    emptyState.id = "chatEmptyState";
    emptyState.className = "chat-empty-state";

    const heading = document.createElement("h2");
    heading.textContent = "Start a new chat";

    const paragraph = document.createElement("p");
    paragraph.textContent =
      "Your messages will be saved. AI replies will be enabled later.";

    emptyState.append(heading, paragraph);
    messages.appendChild(emptyState);
  }

  if ($("chatInput")) $("chatInput").value = "";

  renderChatHistory();
  showDashboardPanel("chat");
}

// =========================================
// OPEN EXISTING CONVERSATION
// =========================================

async function openConversation(conversationId) {
  currentConversationId = conversationId;

  const conversation = conversations.find(
    (item) => item.id === conversationId
  );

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
    .eq("conversation_id", conversationId)
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: true });

  if (error) {
    alert("Could not load messages: " + error.message);
    return;
  }

  if (!data || data.length === 0) {
    showEmptyChatMessage();
    return;
  }

  data.forEach((message) => {
    renderMessage(message.content, message.role);
  });

  container.scrollTop = container.scrollHeight;
}

// =========================================
// EMPTY CHAT MESSAGE
// =========================================

function showEmptyChatMessage() {
  const container = $("chatMessages");
  if (!container) return;

  const empty = document.createElement("div");
  empty.className = "chat-empty-state";

  const heading = document.createElement("h2");
  heading.textContent = "Your chat is empty";

  const paragraph = document.createElement("p");
  paragraph.textContent = "Send a message to get started.";

  empty.append(heading, paragraph);
  container.appendChild(empty);
}

// =========================================
// RENDER MESSAGE
// =========================================

function renderMessage(content, role) {
  const container = $("chatMessages");
  if (!container) return;

  $("chatEmptyState")?.remove();
  container.querySelector(".chat-empty-state")?.remove();

  const message = document.createElement("div");
  message.className = "chat-message " + role;

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  bubble.textContent = content;

  message.appendChild(bubble);
  container.appendChild(message);

  container.scrollTop = container.scrollHeight;
}

// =========================================
// SEND AND SAVE MESSAGE
// =========================================

const chatForm = $("chatForm");

chatForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) {
    openAuthModal("login");
    return;
  }

  const input = $("chatInput");
  const content = input.value.trim();

  if (!content) return;

  const sendButton = $("sendMessageBtn");
  sendButton.disabled = true;

  try {
    let conversationId = currentConversationId;

    // Create conversation on first message
    if (!conversationId) {
      const title =
        content.length > 35
          ? content.substring(0, 35) + "..."
          : content;

      const { data, error } = await supabaseClient
        .from("conversations")
        .insert({
          user_id: currentUser.id,
          title: title
        })
        .select()
        .single();

      if (error) throw error;

      conversationId = data.id;
      currentConversationId = data.id;
    }

    // Save user message
    const { data: savedMessage, error: messageError } =
      await supabaseClient
        .from("messages")
        .insert({
          conversation_id: conversationId,
          user_id: currentUser.id,
          role: "user",
          content: content
        })
        .select()
        .single();

    if (messageError) throw messageError;

    // Update conversation time
    const { error: updateError } = await supabaseClient
      .from("conversations")
      .update({
        updated_at: new Date().toISOString()
      })
      .eq("id", conversationId)
      .eq("user_id", currentUser.id);

    if (updateError) throw updateError;

    renderMessage(savedMessage.content, "user");

    if ($("currentChatTitle")) {
      const conversation = conversations.find(
        (item) => item.id === conversationId
      );

      $("currentChatTitle").textContent =
        conversation?.title || content.substring(0, 35);
    }

    input.value = "";

    await loadDashboardData();

    // No fake AI response: OpenAI will be connected later.
    console.info("Message saved successfully.");

  } catch (error) {
    alert("Message save nahi hua: " + error.message);
  } finally {
    sendButton.disabled = false;
    input.focus();
  }
});

// =========================================
// CHAT SUGGESTIONS
// =========================================

document.querySelectorAll(".suggestion").forEach((button) => {
  button.addEventListener("click", () => {
    if ($("chatInput")) {
      $("chatInput").value = button.textContent.trim();
      $("chatInput").focus();
    }
  });
});

// =========================================
// SEARCH + CATEGORY FILTERS
// =========================================

const searchInput = $("searchInput");
const searchBtn = $("searchBtn");
const toolCards = document.querySelectorAll(".tool-card");
const filterButtons = document.querySelectorAll(".filter-btn");

let activeCategory = "all";

function filterTools() {
  const query = searchInput?.value.toLowerCase().trim() || "";

  toolCards.forEach((card) => {
    const title = card.textContent.toLowerCase();
    const category = card.dataset.category || "all";

    const matchesSearch = title.includes(query);
    const matchesCategory =
      activeCategory === "all" ||
      category === activeCategory;

    card.style.display =
      matchesSearch && matchesCategory ? "block" : "none";
  });

  const visibleCards = [...toolCards].some(
    (card) => card.style.display !== "none"
  );

  if ($("noResults")) {
    $("noResults").style.display =
      visibleCards ? "none" : "block";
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

// =========================================
// MOBILE MENU
// =========================================

$("menuToggle")?.addEventListener("click", () => {
  $("navLinks")?.classList.toggle("active");
});

// =========================================
// AUTH SESSION
// =========================================

async function initializeApp() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    console.error(error);
    return;
  }

  currentUser = data.session?.user || null;

  if (currentUser) {
    updateUserDetails();
    showDashboard();
  } else {
    showHome();

    if ($("loginBtn")) $("loginBtn").style.display = "inline-block";
    if ($("dashboardBtn")) $("dashboardBtn").style.display = "none";
    if ($("logoutBtn")) $("logoutBtn").style.display = "none";
  }
}

supabaseClient.auth.onAuthStateChange((event, session) => {
  currentUser = session?.user || null;

  if (event === "SIGNED_IN" && currentUser) {
    closeAuthModal();
    updateUserDetails();
    showDashboard();
  }

  if (event === "SIGNED_OUT") {
    currentUser = null;
    showHome();
  }
});

// =========================================
// START APP
// =========================================

initializeApp();

console.log("NexaAI dashboard system loaded!");

/* ===== NEXAAI VISIBILITY HOTFIX ===== */

function showHome() {
  homePage?.classList.remove("hidden");
  dashboardPage?.classList.add("hidden");
  mainFooter?.classList.remove("hidden");
}

function showDashboard() {
  if (!currentUser) {
    openAuthModal("login");
    return;
  }

  homePage?.classList.add("hidden");
  dashboardPage?.classList.remove("hidden");
  mainFooter?.classList.add("hidden");

  showDashboardPanel("overview");
  updateUserDetails();
  loadDashboardData();
}

function showDashboardPanel(panel) {
  document.querySelectorAll(".dashboard-panel").forEach((item) => {
    item.classList.add("hidden");
  });

  const selected = $(panel + "Panel");

  if (selected) selected.classList.remove("hidden");

  document.querySelectorAll(".sidebar-link").forEach((item) => {
    item.classList.remove("active");
  });

  const activeButton = {
    overview: $("dashboardHomeBtn"),
    chat: $("openChatBtn"),
    profile: $("profileBtn")
  }[panel];

  activeButton?.classList.add("active");
}

function openAuthModal(mode = "login") {
  authMode = mode;
  authModal?.classList.remove("hidden");
  authModal?.classList.add("active");

  if (authMessage) authMessage.textContent = "";

  if ($("authSubmit")) {
    $("authSubmit").textContent =
      mode === "login" ? "Login" : "Create Account";
  }

  $("authName")?.classList.toggle("hidden", mode !== "signup");
  $("nameLabel")?.classList.toggle("hidden", mode !== "signup");

  $("loginTab")?.classList.toggle("active", mode === "login");
  $("signupTab")?.classList.toggle("active", mode === "signup");
}

function closeAuthModal() {
  authModal?.classList.remove("active");
  authModal?.classList.add("hidden");
}

function updateUserDetails() {
  if (!currentUser) return;

  const name =
    currentUser.user_metadata?.full_name ||
    currentUser.user_metadata?.name ||
    currentUser.email.split("@")[0];

  const email = currentUser.email;
  const initial = name.charAt(0).toUpperCase();

  if ($("userInfo")) $("userInfo").textContent = name;
  if ($("dashboardWelcome")) {
    $("dashboardWelcome").textContent = "Welcome, " + name + "!";
  }

  if ($("dashboardAvatar")) $("dashboardAvatar").textContent = initial;
  if ($("profileAvatar")) $("profileAvatar").textContent = initial;
  if ($("profileName")) $("profileName").textContent = name;
  if ($("profileEmail")) $("profileEmail").textContent = email;
  if ($("profileFullName")) $("profileFullName").textContent = name;
  if ($("profileEmailDetail")) {
    $("profileEmailDetail").textContent = email;
  }

  $("loginBtn")?.classList.add("hidden");
  $("dashboardBtn")?.classList.remove("hidden");
  $("logoutBtn")?.classList.remove("hidden");
}

function loadChatHistory() {
  renderChatHistory();
}

// Hero and workspace login buttons
$("heroLoginBtn")?.addEventListener("click", () => openAuthModal("login"));
$("workspaceLoginBtn")?.addEventListener("click", () => openAuthModal("login"));

// Correct suggestion selectors
document.querySelectorAll(".suggestion-btn").forEach((button) => {
  button.addEventListener("click", () => {
    const input = $("chatInput");
    if (!input) return;

    input.value = button.dataset.prompt || button.textContent.trim();
    input.focus();
  });
});

console.log("NexaAI visibility hotfix loaded!");

