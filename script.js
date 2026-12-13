const BOOKS_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQRRG0jlujWggsYKy-sdmvIUBvITExxAACjY7KHJo7FHCCSjKXbA2skhQOoq6dQK-GETtLXvV15xIKP/pub?gid=0&single=true&output=csv";

const EVENTS_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQRRG0jlujWggsYKy-sdmvIUBvITExxAACjY7KHJo7FHCCSjKXbA2skhQOoq6dQK-GETtLXvV15xIKP/pub?gid=6119733&single=true&output=csv";

const READERS_FORM = "https://docs.google.com/forms/d/e/1FAIpQLSfyZJ4Mo436HuOJ_UP4l3Dv6zuhzUdaxpkkwv5MuhczHpzNJQ/viewform?usp=dialog";

const BOOKINGS_FORM = "https://docs.google.com/forms/d/e/1FAIpQLSdMoaGyncdL3BLWHJzc7W2dMvEvAOIPkUv8vGI47DSPropL6g/viewform?usp=publish-editor";

let books = [];
let ticketNumber = "";

function parseCSV(text) {
text = text.replace(/^\uFEFF/, "");

const rows = [];
let row = [];
let value = "";
let quotes = false;

for (let i = 0; i < text.length; i++) {
const char = text[i];

if (char === '"' && quotes && text[i + 1] === '"') {
value += '"';
i++;
} else if (char === '"') {
quotes = !quotes;
} else if (char === "," && !quotes) {
row.push(value.trim());
value = "";
} else if ((char === "\n" || char === "\r") && !quotes) {
row.push(value.trim());
if (row.some(cell => cell !== "")) {
rows.push(row);
}
row = [];
value = "";
if (char === "\r" && text[i + 1] === "\n") {
i++;
}
} else {
value += char;
}
}

if (value !== "" || row.length > 0) {
row.push(value.trim());
rows.push(row);
}

if (rows.length < 2) {
return [];
}

const headers = rows.shift().map(header => header.trim());

return rows.map(row => {
const item = {};
headers.forEach((header, index) => {
item[header] = (row[index] || "").trim();
});
return item;
});
}

async function loadCSV(url) {
let response;

try {
response = await fetch(url, {cache: "no-store"});
if (!response.ok) {
throw new Error("Помилка завантаження");
}
return parseCSV(await response.text());
} catch (error) {
const proxyUrl = "https://api.allorigins.win/raw?url=" + encodeURIComponent(url);
response = await fetch(proxyUrl);

if (!response.ok) {
throw new Error("Не вдалося отримати дані Google Таблиці");
}

const text = await response.text();

if (text.includes("<!DOCTYPE html>") || text.includes("<html")) {
throw new Error("Google повернув сторінку замість CSV");
}

return parseCSV(text);
}
}

async function loadBooks() {
const message = document.getElementById("booksMessage");

try {
books = await loadCSV(BOOKS_URL);

if (books.length === 0 || !books[0]["Назва"]) {
throw new Error("Перевір назви стовпців у таблиці Books");
}

showBooks(books);
showNewBooks();
fillGenres();

message.textContent = "Книги успішно завантажено.";
} catch (error) {
message.textContent = "Не вдалося завантажити книги. " + error.message;
}
}

function showBooks(list) {
const container = document.getElementById("booksList");
container.innerHTML = "";

if (list.length === 0) {
container.textContent = "Книг не знайдено.";
return;
}

list.forEach(book => {
const card = document.createElement("div");
card.className = "book-card";

const image = document.createElement("img");
image.src = book["URL_обкладинки"] || "";
image.alt = "Обкладинка книги";
image.onerror = function() {
this.style.display = "none";
};

const title = document.createElement("h3");
title.className = "text-xl font-bold mb-2";
title.textContent = book["Назва"] || "";

const author = document.createElement("p");
author.textContent = "Автор: " + (book["Автор"] || "");

const genre = document.createElement("p");
genre.textContent = "Жанр: " + (book["Жанр"] || "");

const year = document.createElement("p");
year.textContent = "Рік: " + (book["Рік"] || "");

const status = document.createElement("p");
status.className = "my-2 font-semibold";
status.textContent = "Статус: " + (book["Статус"] || "Вільна");

const description = document.createElement("p");
description.className = "text-sm text-slate-600 my-3";
description.textContent = book["Опис"] || "";

card.append(image, title, author, genre, year, status, description);

if ((book["Статус"] || "Вільна").trim().toLowerCase() === "вільна") {
const button = document.createElement("button");
button.className = "main-button w-full";
button.textContent = "Забронювати";

button.onclick = function() {
document.getElementById("bookingBook").value = book["Назва"] || "";
document.getElementById("bookingId").value = book["ID"] || "";
document.getElementById("booking").scrollIntoView({
behavior: "smooth"
});
};

card.append(button);
}

container.append(card);
});
}

function fillGenres() {
const select = document.getElementById("genreFilter");
select.innerHTML = '<option value="">Усі жанри</option>';

const genres = [...new Set(
books.map(book => book["Жанр"]).filter(Boolean)
)];

genres.forEach(genre => {
const option = document.createElement("option");
option.value = genre;
option.textContent = genre;
select.append(option);
});
}

function filterBooks() {
const search = document.getElementById("search").value.toLowerCase();
const genre = document.getElementById("genreFilter").value;
const status = document.getElementById("statusFilter").value;

const filtered = books.filter(book => {
const title = (book["Назва"] || "").toLowerCase();
const author = (book["Автор"] || "").toLowerCase();
const bookStatus = book["Статус"] || "Вільна";

return (title.includes(search) || author.includes(search)) &&
(!genre || book["Жанр"] === genre) &&
(!status || bookStatus === status);
});

showBooks(filtered);
}

function showNewBooks() {
const container = document.getElementById("newBooks");
container.innerHTML = "";

const newBooks = books.filter(book =>
(book["Новинка"] || "").trim().toLowerCase() === "так"
);

if (newBooks.length === 0) {
container.textContent = "Новинок поки немає.";
return;
}

newBooks.forEach(book => {
const card = document.createElement("div");
card.className = "book-card";

const image = document.createElement("img");
image.src = book["URL_обкладинки"] || "";
image.alt = "Обкладинка книги";
image.onerror = function() {
this.style.display = "none";
};

const title = document.createElement("h3");
title.className = "text-xl font-bold";
title.textContent = book["Назва"] || "";

const author = document.createElement("p");
author.textContent = "Автор: " + (book["Автор"] || "");

card.append(image, title, author);
container.append(card);
});
}

async function loadEvents() {
const container = document.getElementById("eventsList");
const message = document.getElementById("eventsMessage");

try {
const events = await loadCSV(EVENTS_URL);
container.innerHTML = "";

if (events.length === 0) {
throw new Error("Таблиця подій порожня");
}

events.forEach(event => {
const card = document.createElement("div");
card.className = "event-card";

const image = document.createElement("img");
image.src = event["URL_банера"] || "";
image.alt = "Банер події";
image.onerror = function() {
this.style.display = "none";
};

const title = document.createElement("h3");
title.className = "text-xl font-bold mb-2";
title.textContent = event["Назва_події"] || "";

const date = document.createElement("p");
date.textContent = "Дата: " + (event["Дата"] || "");

const time = document.createElement("p");
time.textContent = "Час: " + (event["Час"] || "");

const place = document.createElement("p");
place.textContent = "Місце: " + (event["Місце"] || "");

const description = document.createElement("p");
description.className = "mt-3 text-slate-600";
description.textContent = event["Опис"] || "";

card.append(image, title, date, time, place, description);
container.append(card);
});

message.textContent = "Події успішно завантажено.";
} catch (error) {
message.textContent = "Не вдалося завантажити події. " + error.message;
}
}

function createTicketNumber() {
return "LIB-2026-" + Math.floor(100 + Math.random() * 900);
}

document.getElementById("registrationForm").addEventListener("submit", function(event) {
event.preventDefault();

const name = document.getElementById("readerName").value.trim();
const readerClass = document.getElementById("readerClass").value.trim();
const email = document.getElementById("readerEmail").value.trim();

ticketNumber = createTicketNumber();

document.getElementById("ticketNumber").textContent = ticketNumber;
document.getElementById("ticketName").textContent = name;
document.getElementById("ticketClass").textContent = readerClass;

const qr = document.getElementById("qrcode");
qr.innerHTML = "";

new QRCode(qr, {
text: ticketNumber + " | " + name + " | " + readerClass + " | " + email,
width: 130,
height: 130
});

document.getElementById("ticket").classList.remove("hidden");

this.reset();
});

document.getElementById("openReadersForm").addEventListener("click", function() {
window.open(READERS_FORM, "_blank");
});

document.getElementById("printTicket").addEventListener("click", function() {
const qrCanvas = document.querySelector("#qrcode canvas");

if (!qrCanvas) {
alert("QR-код ще не створено.");
return;
}

const canvas = document.createElement("canvas");
canvas.width = 600;
canvas.height = 420;

const context = canvas.getContext("2d");

context.fillStyle = "#ffffff";
context.fillRect(0, 0, canvas.width, canvas.height);

context.fillStyle = "#312e81";
context.font = "bold 34px Arial";
context.textAlign = "center";
context.fillText("BOOKSPACE", 300, 60);

context.fillStyle = "#333333";
context.font = "24px Arial";
context.fillText("Електронний читацький квиток", 300, 110);

context.font = "22px Arial";
context.fillText("Номер: " + document.getElementById("ticketNumber").textContent, 300, 165);
context.fillText("Читач: " + document.getElementById("ticketName").textContent, 300, 205);
context.fillText("Клас: " + document.getElementById("ticketClass").textContent, 300, 245);

const qrImage = new Image();

qrImage.onload = function() {
context.drawImage(qrImage, 225, 270, 150, 150);

const link = document.createElement("a");
link.download = "BOOKSPACE_ticket.png";
link.href = canvas.toDataURL("image/png");
link.click();
};

qrImage.src = qrCanvas.toDataURL("image/png");
});

document.getElementById("bookingForm").addEventListener("submit", function(event) {
event.preventDefault();

const bookName = document.getElementById("bookingBook").value;
const bookId = document.getElementById("bookingId").value;
const reader = document.getElementById("bookingReader").value.trim();
const ticket = document.getElementById("bookingTicket").value.trim();

const message = document.getElementById("bookingMessage");

if (!bookName || !bookId) {
message.textContent = "Спочатку обери книгу в каталозі.";
return;
}

const url = new URL(BOOKINGS_FORM);
url.searchParams.set("usp", "pp_url");

window.open(url.toString(), "_blank");

message.textContent = "Заповни відкриту Google Форму. Внеси такі дані: ID книги — " + bookId + "; Назва — " + bookName + "; ПІБ — " + reader + "; Номер квитка — " + ticket + ".";
});

document.getElementById("search").addEventListener("input", filterBooks);
document.getElementById("genreFilter").addEventListener("change", filterBooks);
document.getElementById("statusFilter").addEventListener("change", filterBooks);

loadBooks();
loadEvents();