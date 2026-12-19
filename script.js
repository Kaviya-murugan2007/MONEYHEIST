
let transactions = JSON.parse(localStorage.getItem("transactions")) || [];

const form = document.getElementById("transaction-form");
const description = document.getElementById("description");
const amount = document.getElementById("amount");
const type = document.getElementById("type");
const category = document.getElementById("category");
const date = document.getElementById("date");
const errorMessage = document.getElementById("error-message");

const filterType = document.getElementById("filter-type");
const searchInput = document.getElementById("search-input");
const themeToggle = document.getElementById("theme-toggle");
const exportBtn = document.getElementById("export-btn");

date.value = new Date().toISOString().split("T")[0];

function saveTransactions() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
}

form.addEventListener("submit", function(event) {
    event.preventDefault();

    const transaction = {
        id: Date.now(),
        description: description.value.trim(),
        amount: Number(amount.value),
        type: type.value,
        category: category.value,
        date: date.value
    };

    if (
        !transaction.description ||
        !Number.isFinite(transaction.amount) ||
        transaction.amount <= 0 ||
        !transaction.type ||
        !transaction.category ||
        !transaction.date
    ) {
        errorMessage.textContent = "Please enter all valid details!";
        return;
    }

    transactions.push(transaction);

    saveTransactions();

    form.reset();
    date.value = new Date().toISOString().split("T")[0];
    errorMessage.textContent = "";

    displayTransactions();
});

function updateSummary() {
    const totalIncome = transactions
        .filter(t => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = transactions
        .filter(t => t.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0);

    const balance = totalIncome - totalExpense;

    document.getElementById("total-income").textContent =
        `₹${totalIncome.toFixed(2)}`;

    document.getElementById("total-expense").textContent =
        `₹${totalExpense.toFixed(2)}`;

    document.getElementById("balance").textContent =
        `₹${balance.toFixed(2)}`;
}

function displayTransactions() {
    const list = document.getElementById("transaction-list");
    list.innerHTML = "";

    const selectedFilter = filterType.value;
    const searchText = searchInput.value.toLowerCase().trim();

    const filtered = transactions.filter(t => {
        const matchesType =
            selectedFilter === "all" || t.type === selectedFilter;

        const matchesSearch =
            t.description.toLowerCase().includes(searchText) ||
            t.category.toLowerCase().includes(searchText);

        return matchesType && matchesSearch;
    });

    if (filtered.length === 0) {
        list.innerHTML = `
            <p class="empty-message">No transactions found!</p>
        `;
    }

    [...filtered].reverse().forEach(t => {
        const item = document.createElement("div");
        item.className = `transaction-item ${t.type}`;

        const details = document.createElement("div");
        details.className = "transaction-details";

        const title = document.createElement("h4");
        title.textContent = t.description;

        const info = document.createElement("p");
        info.textContent = `${t.category} | ${t.date}`;

        details.append(title, info);

        const money = document.createElement("span");
        money.className = `transaction-amount ${t.type}-text`;
        money.textContent =
            `${t.type === "income" ? "+" : "-"} ₹${t.amount.toFixed(2)}`;

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.type = "button";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(t.id);
        });

        item.append(details, money, deleteButton);
        list.appendChild(item);
    });

    updateSummary();
    updateChart();
}

function deleteTransaction(id) {
    transactions = transactions.filter(t => t.id !== id);
    saveTransactions();
    displayTransactions();
}

function updateChart() {
    const chart = document.getElementById("category-chart");
    chart.innerHTML = "";

    const expenses = transactions.filter(t => t.type === "expense");

    if (expenses.length === 0) {
        chart.innerHTML = `
            <p class="empty-message">
                Add expenses to see your analytics.
            </p>
        `;
        return;
    }

    const categoryTotals = {};

    expenses.forEach(t => {
        categoryTotals[t.category] =
            (categoryTotals[t.category] || 0) + t.amount;
    });

    const maxAmount = Math.max(...Object.values(categoryTotals));

    Object.entries(categoryTotals).forEach(([name, value]) => {
        const row = document.createElement("div");
        row.className = "chart-row";

        const label = document.createElement("div");
        label.className = "chart-label";

        const categoryName = document.createElement("span");
        categoryName.textContent = name;

        const categoryAmount = document.createElement("span");
        categoryAmount.textContent = `₹${value.toFixed(2)}`;

        label.append(categoryName, categoryAmount);

        const track = document.createElement("div");
        track.className = "chart-track";

        const fill = document.createElement("div");
        fill.className = "chart-fill";
        fill.style.width = `${(value / maxAmount) * 100}%`;

        track.appendChild(fill);
        row.append(label, track);
        chart.appendChild(row);
    });
}

filterType.addEventListener("change", displayTransactions);
searchInput.addEventListener("input", displayTransactions);

// DARK AND LIGHT MODE

function applyTheme(isLight) {
    document.body.classList.toggle("light-mode", isLight);
    themeToggle.textContent = isLight ? "☾ Dark" : "☀ Light";
    localStorage.setItem("lightMode", isLight);
}

themeToggle.addEventListener("click", function() {
    const isLight = document.body.classList.contains("light-mode");
    applyTheme(!isLight);
});

if (localStorage.getItem("lightMode") === "true") {
    applyTheme(true);
}

// EXPORT CSV

exportBtn.addEventListener("click", function() {
    if (transactions.length === 0) {
        alert("No transactions available to export!");
        return;
    }

    const headers = ["Description", "Amount", "Type", "Category", "Date"];

    const rows = transactions.map(t => [
        t.description,
        t.amount,
        t.type,
        t.category,
        t.date
    ]);

    const csvContent = [headers, ...rows]
        .map(row => row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(","))
        .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "MONEYHEIST-Transactions.csv";

    link.click();

    URL.revokeObjectURL(url);
});

// INITIAL DISPLAY

displayTransactions();
