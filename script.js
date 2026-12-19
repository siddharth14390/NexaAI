
/* ==========================================
   NEXAAI - SUPABASE AUTHENTICATION SYSTEM
========================================== */

// 1. SUPABASE CONFIGURATION

const SUPABASE_URL = "https://ztbwfwxkcycmbvnemlgn.supabase.co";

const SUPABASE_KEY = "sb_publishable_8zPGRSe1EWi0gr2dJB2Fcw_6J530jFJ";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);


// 2. HTML ELEMENTS

const loginBtn = document.getElementById("loginBtn");
const heroLoginBtn = document.getElementById("heroLoginBtn");
const workspaceLoginBtn = document.getElementById("workspaceLoginBtn");

const logoutBtn = document.getElementById("logoutBtn");
const userInfo = document.getElementById("userInfo");

const authModal = document.getElementById("authModal");
const closeModal = document.getElementById("closeModal");

const loginTab = document.getElementById("loginTab");
const signupTab = document.getElementById("signupTab");

const authForm = document.getElementById("authForm");
const authTitle = document.getElementById("authTitle");
const authSubtitle = document.getElementById("authSubtitle");
const authSubmit = document.getElementById("authSubmit");

const authName = document.getElementById("authName");
const nameLabel = document.getElementById("nameLabel");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");

const googleLoginBtn = document.getElementById("googleLoginBtn");
const authMessage = document.getElementById("authMessage");

const searchInput = document.getElementById("searchInput");
const categoryButtons = document.querySelectorAll(".category-btn");
const toolCards = document.querySelectorAll(".tool-card");

const menuToggle = document.getElementById("menuToggle");
const navMenu = document.getElementById("navMenu");


// 3. AUTH MODE

let authMode = "login";


// 4. OPEN AND CLOSE MODAL

function openAuthModal() {
  authModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  showLoginMode();
}

function closeAuthModal() {
  authModal.classList.add("hidden");
  document.body.style.overflow = "";
  authMessage.textContent = "";
}

loginBtn.addEventListener("click", openAuthModal);
heroLoginBtn.addEventListener("click", openAuthModal);
workspaceLoginBtn.addEventListener("click", openAuthModal);

closeModal.addEventListener("click", closeAuthModal);

authModal.addEventListener("click", (event) => {
  if (event.target === authModal) {
    closeAuthModal();
  }
});


// 5. LOGIN MODE

function showLoginMode() {
  authMode = "login";

  authTitle.textContent = "Welcome Back!";
  authSubtitle.textContent = "Login to continue to your workspace.";

  authSubmit.textContent = "Login";

  loginTab.classList.add("active");
  signupTab.classList.remove("active");

  authName.classList.add("hidden");
  nameLabel.classList.add("hidden");

  authName.required = false;
  authPassword.autocomplete = "current-password";

  authMessage.textContent = "";
}


// 6. SIGNUP MODE

function showSignupMode() {
  authMode = "signup";

  authTitle.textContent = "Create Your Account";
  authSubtitle.textContent = "Join NexaAI and explore your AI workspace.";

  authSubmit.textContent = "Create Account";

  signupTab.classList.add("active");
  loginTab.classList.remove("active");

  authName.classList.remove("hidden");
  nameLabel.classList.remove("hidden");

  authName.required = true;
  authPassword.autocomplete = "new-password";

  authMessage.textContent = "";
}

loginTab.addEventListener("click", showLoginMode);
signupTab.addEventListener("click", showSignupMode);


// 7. EMAIL LOGIN AND SIGNUP

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = authEmail.value.trim();
  const password = authPassword.value;
  const name = authName.value.trim();

  if (password.length < 8) {
    authMessage.textContent = "Password must be at least 8 characters.";
    return;
  }

  authSubmit.disabled = true;
  authSubmit.textContent = "Please wait...";
  authMessage.textContent = "";

  try {

    if (authMode === "signup") {

      if (!name) {
        throw new Error("Please enter your name.");
      }

      const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            full_name: name
          },
          emailRedirectTo: window.location.origin + "/NexaAI/"
        }
      });

      if (error) throw error;

      if (data.session) {
        authMessage.textContent = "Account created successfully!";
      } else {
        authMessage.textContent =
          "Account created! Please verify your email to continue.";
      }

    } else {

      const { error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
      });

      if (error) throw error;

      authMessage.textContent = "Login successful!";

    }

  } catch (error) {

    authMessage.textContent = error.message;

  } finally {

    authSubmit.disabled = false;
    authSubmit.textContent =
      authMode === "login" ? "Login" : "Create Account";

  }
});


// 8. GOOGLE LOGIN

googleLoginBtn.addEventListener("click", async () => {

  googleLoginBtn.disabled = true;
  googleLoginBtn.textContent = "Connecting to Google...";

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

    googleLoginBtn.disabled = false;
    googleLoginBtn.innerHTML = "<span>G</span> Continue with Google";

  }

});


// 9. UPDATE USER INTERFACE

function updateUserInterface(user) {

  if (user) {

    const name =
      user.user_metadata?.full_name ||
      user.email?.split("@")[0] ||
      "User";

    userInfo.textContent = "Hi, " + name;

    loginBtn.classList.add("hidden");
    logoutBtn.classList.remove("hidden");

  } else {

    userInfo.textContent = "";

    loginBtn.classList.remove("hidden");
    logoutBtn.classList.add("hidden");

  }

}


// 10. CHECK CURRENT SESSION

async function checkSession() {

  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    console.error("Session error:", error.message);
    return;
  }

  updateUserInterface(data.session?.user || null);

}

checkSession();


// 11. AUTH STATE LISTENER

supabaseClient.auth.onAuthStateChange((event, session) => {

  updateUserInterface(session?.user || null);

  if (event === "SIGNED_IN") {
    closeAuthModal();
  }

});


// 12. LOGOUT

logoutBtn.addEventListener("click", async () => {

  logoutBtn.disabled = true;
  logoutBtn.textContent = "Logging out...";

  try {

    const { error } = await supabaseClient.auth.signOut();

    if (error) throw error;

    updateUserInterface(null);

  } catch (error) {

    alert("Logout error: " + error.message);

  } finally {

    logoutBtn.disabled = false;
    logoutBtn.textContent = "Logout";

  }

});


// 13. SEARCH TOOLS

function filterTools() {

  const searchText = searchInput.value.toLowerCase();

  const activeCategory =
    document.querySelector(".category-btn.active").dataset.category;

  toolCards.forEach((card) => {

    const title = card.querySelector("h3").textContent.toLowerCase();
    const description = card.querySelector("p").textContent.toLowerCase();

    const matchesSearch =
      title.includes(searchText) ||
      description.includes(searchText);

    const matchesCategory =
      activeCategory === "all" ||
      card.dataset.category === activeCategory;

    card.style.display =
      matchesSearch && matchesCategory ? "block" : "none";

  });

}

searchInput.addEventListener("input", filterTools);

categoryButtons.forEach((button) => {

  button.addEventListener("click", () => {

    categoryButtons.forEach((btn) => btn.classList.remove("active"));

    button.classList.add("active");

    filterTools();

  });

});


// 14. MOBILE MENU

menuToggle.addEventListener("click", () => {
  navMenu.classList.toggle("show");
});

navMenu.querySelectorAll("a").forEach((link) => {

  link.addEventListener("click", () => {
    navMenu.classList.remove("show");
  });

});


// 15. KEYBOARD ESCAPE

document.addEventListener("keydown", (event) => {

  if (event.key === "Escape") {
    closeAuthModal();
  }

});

console.log("NexaAI authentication system initialized.");
