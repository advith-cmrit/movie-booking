// ---------- small helpers ----------
const $ = id => document.getElementById(id);
const rupees = n => "₹" + Number(n).toLocaleString("en-IN");
const when = t => new Date(t).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

let token = sessionStorage.getItem("token"); // forgotten when the tab is closed
let movie = null;        // movie the user opened
let show = null;         // show the user opened
let picked = [];         // seats the user selected
let registering = false; // is the login form in register mode?
let afterLogin = "moviesPage";

function openPage(id) {
  document.querySelectorAll("main > section").forEach(s => s.hidden = s.id !== id);
  window.scrollTo(0, 0);
}

function say(text, isError = false) {
  $("message").textContent = text;
  $("message").className = isError ? "error" : "";
  $("message").hidden = !text;
}

// ---------- talking to the Spring Boot API ----------
async function api(path, body) {
  const options = { headers: {} };
  if (body) {
    options.method = "POST";
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  if (token && !path.startsWith("/auth")) options.headers.Authorization = "Bearer " + token;

  let response;
  try {
    response = await fetch("/api" + path, options);
  } catch {
    throw new Error("Can't reach the server. Is the app running?");
  }
  if (!response.ok) {
    const error = new Error("Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  const text = await response.text();
  return response.headers.get("Content-Type")?.includes("json") ? JSON.parse(text) : text;
}

// runs an action and shows a clear message if it fails
async function run(action, messages = {}) {
  say("");
  try {
    await action();
  } catch (e) {
    if (e.status === 401 && !messages[401]) {
      logout();
      openLogin();
      say("Please log in to continue.", true);
    } else {
      say(messages[e.status] || e.message, true);
    }
  }
}

// ---------- who is logged in ----------
function readToken() {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const data = JSON.parse(atob(part));
    return data.exp * 1000 > Date.now() ? data : null;
  } catch {
    return null;
  }
}

function updateHeader() {
  const user = token && readToken();
  if (!user) { token = null; sessionStorage.removeItem("token"); }
  $("who").textContent = user ? user.sub : "";
  $("loginBtn").hidden = !!user;
  $("logoutBtn").hidden = !user;
  $("ticketsBtn").hidden = !user;
  $("adminBtn").hidden = user?.role !== "ADMIN"; // the server checks the role again
}

function logout() {
  token = null;
  sessionStorage.removeItem("token");
  updateHeader();
}

function openLogin(goTo = "moviesPage") {
  afterLogin = goTo;
  setMode(false);
  openPage("loginPage");
}

function setMode(isRegister) {
  registering = isRegister;
  const form = $("loginForm");
  $("nameRow").hidden = !isRegister;
  form.name.required = isRegister;
  form.password.minLength = isRegister ? 8 : 0;
  form.password.autocomplete = isRegister ? "new-password" : "current-password";
  $("loginTitle").textContent = $("loginSubmit").textContent = isRegister ? "Create account" : "Log in";
  $("switchMode").textContent = isRegister ? "Already have an account? Log in" : "New here? Create an account";
}

$("loginForm").addEventListener("submit", event => {
  event.preventDefault(); // don't reload the page
  const data = Object.fromEntries(new FormData(event.target));
  run(async () => {
    if (registering) await api("/auth/register", data);
    token = await api("/auth/login", { email: data.email, password: data.password });
    sessionStorage.setItem("token", token);
    event.target.reset();
    updateHeader();
    if (afterLogin === "seatsPage") openPage("seatsPage"); else await loadMovies();
    say("You are logged in.");
  }, {
    400: "Check your details. The password needs 8 to 72 characters.",
    401: "Wrong email or password.",
    409: "This email is already registered. Log in instead."
  });
});

// ---------- movies and shows ----------
const el = (tag, className = "", text = "") => {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text; // textContent keeps user input safe from HTML injection
  return node;
};

// a poster drawn with CSS: the movie id decides its colour and pattern
function poster(m) {
  const box = el("span", `poster look${m.id % 5}`);
  box.append(el("span", "posterLang", m.language), el("span", "posterTitle", m.title));
  return box;
}

let allMovies = [];

function drawMovies() {
  const word = $("search").value.trim().toLowerCase();
  const found = allMovies.filter(m => `${m.title} ${m.language}`.toLowerCase().includes(word));
  $("movies").replaceChildren(...found.map(m => {
    const card = el("button", "item");
    const info = el("span", "info");
    info.append(el("strong", "", m.title), el("span", "soft", `${m.language}, ${m.durationMinutes} min`));
    card.append(poster(m), info);
    card.addEventListener("click", () => run(() => openMovie(m)));
    return card;
  }));
  if (!found.length) $("movies").textContent = word ? "No movie matches your search." : "No movies yet. An admin can add one.";
}

async function loadMovies() {
  allMovies = await api("/movies");
  $("movieCount").textContent = allMovies.length === 1 ? "1 movie" : `${allMovies.length} movies`;
  $("search").value = "";
  drawMovies();
  openPage("moviesPage");
}

$("search").addEventListener("input", drawMovies);

async function openMovie(m) {
  movie = m;
  const shows = (await api("/shows?movieId=" + m.id))
    .filter(s => new Date(s.showTime) > new Date())
    .sort((a, b) => a.showTime.localeCompare(b.showTime));
  $("showsPoster").replaceChildren(poster(m));
  $("showsTitle").textContent = m.title;
  $("showsInfo").textContent = `${m.language}, ${m.durationMinutes} min`;

  // group the shows by day
  const days = {};
  for (const s of shows) (days[s.showTime.slice(0, 10)] ??= []).push(s);
  $("shows").replaceChildren(...Object.values(days).map(list => {
    const day = el("div", "day");
    const times = el("div", "times");
    for (const s of list) {
      const time = new Date(s.showTime).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
      const button = el("button", "item time");
      button.append(el("strong", "", time), el("span", "", rupees(s.price)));
      button.addEventListener("click", () => run(() => openShow(s)));
      times.append(button);
    }
    day.append(el("h2", "", new Date(list[0].showTime).toLocaleDateString("en-IN",
      { weekday: "long", day: "numeric", month: "long" })), times);
    return day;
  }));
  if (!shows.length) $("shows").textContent = "No upcoming shows for this movie.";
  openPage("showsPage");
}

// ---------- seats and booking ----------
async function openShow(s) {
  show = s;
  $("seatsTitle").textContent = movie.title;
  $("seatsInfo").textContent = `${when(s.showTime)}, ${rupees(s.price)} per seat`;
  await loadSeats();
  openPage("seatsPage");
}

async function loadSeats() {
  const seats = await api(`/shows/${show.id}/seats`);
  picked = [];
  const rows = {};
  for (const seat of seats) {
    const button = document.createElement("button");
    button.className = "seat";
    button.textContent = seat.seatNumber;
    button.disabled = seat.booked;
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", `Seat ${seat.seatNumber}${seat.booked ? ", booked" : ""}`);
    button.addEventListener("click", () => toggleSeat(button, seat.seatNumber));
    (rows[seat.seatNumber[0]] ??= []).push(button);
  }
  $("seats").replaceChildren(...Object.values(rows).map(buttons => {
    const row = document.createElement("div");
    row.className = "row";
    row.append(...buttons);
    return row;
  }));
  updateSummary();
}

function toggleSeat(button, number) {
  const isPicked = picked.includes(number);
  picked = isPicked ? picked.filter(n => n !== number) : [...picked, number];
  button.setAttribute("aria-pressed", String(!isPicked));
  updateSummary();
}

function updateSummary() {
  $("bookBtn").disabled = picked.length === 0;
  $("summary").textContent = picked.length
    ? `${picked.join(", ")}: ${rupees(show.price * picked.length)}`
    : "Choose one or more seats.";
}

$("bookBtn").addEventListener("click", () => {
  if (!token || !readToken()) {
    openLogin("seatsPage"); // come back to the same seats after login
    say("Log in to book your seats. Your choice is saved.");
    return;
  }
  openPayment();
});

// ---------- demo payment ----------
function fillDetails(list, details) {
  list.replaceChildren(...Object.entries(details).flatMap(([name, value]) =>
    [el("dt", "", name), el("dd", "", value)]));
  return list;
}

function openPayment() {
  say("");
  const total = rupees(show.price * picked.length);
  fillDetails($("payDetails"), {
    "Movie": movie.title,
    "Show": when(show.showTime),
    "Seats": picked.join(", "),
    "Total": total
  });
  $("payBtn").textContent = "Pay " + total;
  openPage("payPage");
}

$("payForm").addEventListener("submit", event => {
  event.preventDefault();
  const method = event.target.method.value;
  const label = $("payBtn").textContent;
  $("payBtn").disabled = $("cancelPay").disabled = true; // stops double clicks
  $("payBtn").textContent = "Processing payment";
  run(async () => {
    await new Promise(done => setTimeout(done, 1500)); // pretend to wait for the bank
    try {
      const booking = await api("/bookings", { showId: show.id, seatNumbers: picked });
      showTicket(booking, `Booking confirmed. Demo payment by ${method}`);
    } catch (e) {
      if (e.status === 409) { // show the latest seats
        await loadSeats();
        openPage("seatsPage");
      }
      throw e;
    }
  }, { 409: "Someone just booked one of those seats, so you were not charged. Please choose again." })
    .finally(() => {
      $("payBtn").disabled = $("cancelPay").disabled = false;
      $("payBtn").textContent = label;
    });
});

$("cancelPay").addEventListener("click", () => {
  openPage("seatsPage"); // the chosen seats are still selected
  say("Payment cancelled. Your seats are not booked yet.");
});

function ticket(booking, note) {
  const details = fillDetails(el("dl"), {
    "Show": when(booking.show.showTime),
    "Seats": booking.seats.map(s => s.seatNumber).join(", "),
    "Total": rupees(booking.totalAmount),
    "Booked by": booking.userEmail
  });

  const main = el("div", "ticketMain");
  main.append(el("p", "muted", note), el("h1", "", booking.show.movie.title), details);
  const stub = el("div", "stub");
  stub.append(el("span", "", "Admit"), el("strong", "", booking.seats.length),
    el("span", "", "No. " + String(booking.id).padStart(5, "0")));
  const box = el("div", "ticket");
  box.append(main, stub);
  return box;
}

function showTicket(booking, note) {
  picked = [];
  $("newTicket").replaceChildren(ticket(booking, note));
  openPage("ticketPage");
}

async function openTickets() {
  const bookings = await api("/bookings");
  $("tickets").replaceChildren(...bookings.map(b =>
    ticket(b, new Date(b.show.showTime) > new Date() ? "Upcoming show" : "Past show")));
  if (!bookings.length) $("tickets").textContent = "You have no tickets yet. Book a movie and it will appear here.";
  openPage("ticketsPage");
}

// ---------- admin ----------
async function openAdmin() {
  const movies = await api("/movies");
  $("showForm").movieId.replaceChildren(...movies.map(m => new Option(m.title, m.id)));
  openPage("adminPage");
}

const adminErrors = { 400: "Check the details. The show time must be in the future.", 403: "Only an admin can do this." };

$("movieForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target));
  run(async () => {
    const saved = await api("/movies", { ...data, durationMinutes: Number(data.durationMinutes) });
    event.target.reset();
    await openAdmin();
    $("showForm").movieId.value = saved.id;
    say(`${saved.title} was added. Now add a show for it.`);
  }, adminErrors);
});

$("showForm").addEventListener("submit", event => {
  event.preventDefault();
  const d = Object.fromEntries(new FormData(event.target));
  run(async () => {
    await api("/shows", {
      movieId: Number(d.movieId), showTime: d.showTime, price: Number(d.price),
      rows: Number(d.rows), seatsPerRow: Number(d.seatsPerRow)
    });
    event.target.reset();
    say("The show was added, with all its seats.");
  }, adminErrors);
});

// ---------- buttons ----------
$("home").addEventListener("click", () => run(loadMovies));
$("loginBtn").addEventListener("click", () => { say(""); openLogin(); });
$("logoutBtn").addEventListener("click", () => run(async () => { logout(); await loadMovies(); }));
$("ticketsBtn").addEventListener("click", () => run(openTickets));
$("adminBtn").addEventListener("click", () => run(openAdmin));
$("switchMode").addEventListener("click", () => { say(""); setMode(!registering); });
document.querySelectorAll("[data-go]").forEach(button =>
  button.addEventListener("click", () => run(async () => {
    if (button.dataset.go === "showsPage") await openMovie(movie); else await loadMovies();
  })));

$("printBtn").addEventListener("click", () => window.print());

updateHeader();
run(loadMovies);
