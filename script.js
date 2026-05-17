$(document).ready(function() {
    console.log("Document ready - initializing app");
    
    // ========== GLOBAL VARIABLES ==========
    let expenses = [];
    let categories = ['Food', 'Transportation', 'Housing', 'Entertainment', 'Utilities', 'Healthcare', 'Shopping', 'Other'];
    let budget = 1000;
    let currency = '$';
    let documents = [];
    let currentPage = 1;
    const expensesPerPage = 10;
    
    // Chart instances
    let categoryChart, monthlyChart, dailyTrendChart, expenseTrendChart;
    
    // Initialize date
    const today = new Date().toISOString().split('T')[0];
    $('#expense-date').val(today);
    
    // ========== AUTHENTICATION ==========
    
    function checkAuth() {
        console.log("Checking authentication...");
        const user = localStorage.getItem('currentUser');
        
        if (user) {
            console.log("User found:", user);
            const userData = JSON.parse(user);
            const users = JSON.parse(localStorage.getItem('users')) || [];
            const validUser = users.find(u => u.email === userData.email);
            
            if (validUser) {
                console.log("Valid user - showing main app");
                $('#login-page').hide();
                $('#signup-page').hide();
                $('#main-app').removeClass('hidden');
                
                // Update user info
                $('#user-initials').text(userData.name.charAt(0).toUpperCase());
                $('#header-user-name').text(userData.name.split(' ')[0]);
                $('#header-user-email').text(userData.email);
                
                // Load user data
                loadUserData(userData.email);
                return true;
            } else {
                console.log("Invalid user - removing from storage");
                localStorage.removeItem('currentUser');
            }
        }
        
        console.log("No user - showing login page");
        $('#login-page').show();
        $('#signup-page').addClass('hidden');
        $('#main-app').addClass('hidden');
        return false;
    }
    
    // Initial check
    checkAuth();
    
    // Show signup page
    $('#show-signup').on('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        console.log("Signup link clicked - showing signup page");
        $('#login-page').hide();
        $('#signup-page').removeClass('hidden');
        $('#main-app').addClass('hidden');
    });
    
    // Show login page
    $('#show-login').on('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        console.log("Login link clicked - showing login page");
        $('#signup-page').addClass('hidden');
        $('#login-page').show();
        $('#main-app').addClass('hidden');
    });
    
    // Login form
    $('#login-form').on('submit', function(e) {
        e.preventDefault();
        console.log("Login form submitted");
        
        const email = $('#login-email').val().trim();
        const password = $('#login-password').val();
        
        if (!email || !password) {
            showAlert('Please enter email and password', 'danger');
            return;
        }
        
        const users = JSON.parse(localStorage.getItem('users')) || [];
        console.log("Users in database:", users);
        
        const user = users.find(u => u.email === email && u.password === password);
        
        if (user) {
            console.log("User found - logging in");
            localStorage.setItem('currentUser', JSON.stringify({
                id: user.id,
                name: user.name,
                email: user.email
            }));
            
            showAlert('Login successful!', 'success');
            checkAuth();
        } else {
            console.log("Invalid credentials");
            showAlert('Invalid email or password', 'danger');
        }
    });
    
    // Signup form
    $('#signup-form').on('submit', function(e) {
        e.preventDefault();
        console.log("Signup form submitted");
        
        const name = $('#signup-name').val().trim();
        const email = $('#signup-email').val().trim();
        const password = $('#signup-password').val();
        const confirmPass = $('#signup-confirm-password').val();
        
        // Validation
        if (!name || !email || !password || !confirmPass) {
            showAlert('Please fill all fields', 'danger');
            return;
        }
        
        if (password !== confirmPass) {
            showAlert('Passwords do not match', 'danger');
            return;
        }
        
        if (password.length < 6) {
            showAlert('Password must be at least 6 characters', 'danger');
            return;
        }
        
        const users = JSON.parse(localStorage.getItem('users')) || [];
        
        if (users.some(u => u.email === email)) {
            showAlert('Email already exists', 'danger');
            return;
        }
        
        // Create user
        const newUser = {
            id: Date.now(),
            name: name,
            email: email,
            password: password,
            createdAt: new Date().toISOString()
        };
        
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));
        
        // Initialize user data
        initializeUserData(email);
        
        showAlert('Account created! Please login.', 'success');
        
        // Switch to login
        $('#signup-form')[0].reset();
        $('#signup-page').addClass('hidden');
        $('#login-page').show();
    });
    
    // Logout
    $('#logout-btn').on('click', function() {
        console.log("Logout clicked");
        localStorage.removeItem('currentUser');
        expenses = [];
        documents = [];
        showAlert('Logged out successfully', 'success');
        checkAuth();
    });
    
    // ========== USER DATA MANAGEMENT ==========
    
    function initializeUserData(email) {
        console.log("Initializing user data for:", email);
        if (!localStorage.getItem(`expenses_${email}`)) {
            localStorage.setItem(`expenses_${email}`, JSON.stringify([]));
        }
        if (!localStorage.getItem(`settings_${email}`)) {
            localStorage.setItem(`settings_${email}`, JSON.stringify({
                budget: 1000,
                currency: '$',
                categories: ['Food', 'Transportation', 'Housing', 'Entertainment', 'Utilities', 'Healthcare', 'Shopping', 'Other']
            }));
        }
        if (!localStorage.getItem(`documents_${email}`)) {
            localStorage.setItem(`documents_${email}`, JSON.stringify([]));
        }
    }
    
    function loadUserData(email) {
        console.log("Loading user data for:", email);
        expenses = JSON.parse(localStorage.getItem(`expenses_${email}`)) || [];
        
        const settings = JSON.parse(localStorage.getItem(`settings_${email}`)) || {
            budget: 1000,
            currency: '$',
            categories: ['Food', 'Transportation', 'Housing', 'Entertainment', 'Utilities', 'Healthcare', 'Shopping', 'Other']
        };
        
        budget = settings.budget;
        currency = settings.currency;
        categories = settings.categories;
        documents = JSON.parse(localStorage.getItem(`documents_${email}`)) || [];
        
        console.log("Data loaded:", { expenses: expenses.length, categories, budget, documents: documents.length });
        
        // Initialize UI
        initCategories();
        updateDashboard();
        renderExpenses();
        renderDocuments();
        
        // Initialize charts after data is loaded
        setTimeout(() => {
            initCharts();
        }, 100);
        
        $('#monthly-budget').val(budget);
        $('#currency').val(currency);
    }
    
    function saveExpenses() {
        const user = JSON.parse(localStorage.getItem('currentUser'));
        if (user) {
            localStorage.setItem(`expenses_${user.email}`, JSON.stringify(expenses));
        }
    }
    
    function saveSettings() {
        const user = JSON.parse(localStorage.getItem('currentUser'));
        if (user) {
            localStorage.setItem(`settings_${user.email}`, JSON.stringify({
                budget: budget,
                currency: currency,
                categories: categories
            }));
        }
    }
    
    function saveDocuments() {
        const user = JSON.parse(localStorage.getItem('currentUser'));
        if (user) {
            localStorage.setItem(`documents_${user.email}`, JSON.stringify(documents));
        }
    }
    
    // ========== NAVIGATION ==========
    
    $('.sidebar-menu a').on('click', function(e) {
        e.preventDefault();
        console.log("Navigation clicked:", $(this).attr('id'));
        
        if (!localStorage.getItem('currentUser')) {
            showAlert('Please login first', 'warning');
            checkAuth();
            return;
        }
        
        $('.sidebar-menu a').removeClass('active');
        $(this).addClass('active');
        
        const target = $(this).attr('id').replace('-link', '-section');
        console.log("Showing section:", target);
        
        $('.content-section').addClass('hidden');
        $('#' + target).removeClass('hidden');
        
        // Update reports when reports section is shown
        if (target === 'reports-section') {
            console.log("Reports section shown - updating charts");
            setTimeout(() => {
                updateReports();
            }, 100);
        }
    });
    
    $('#menu-toggle').on('click', function() {
        $('.sidebar').toggleClass('show');
    });
    
    // Settings link
    $('#settings-link').on('click', function() {
        if (!localStorage.getItem('currentUser')) {
            showAlert('Please login first', 'warning');
            checkAuth();
            return;
        }
        
        $('.sidebar-menu a').removeClass('active');
        $(this).addClass('active');
        $('.content-section').addClass('hidden');
        $('#settings-section').removeClass('hidden');
        
        $('#monthly-budget').val(budget);
        $('#currency').val(currency);
    });
    
    // ========== UI FUNCTIONS ==========
    
    function initCategories() {
        $('#expense-category, #filter-category, #edit-expense-category').empty();
        $('#filter-category').append('<option value="">All Categories</option>');
        
        categories.forEach(cat => {
            $('#expense-category').append(`<option value="${cat}">${cat}</option>`);
            $('#filter-category').append(`<option value="${cat}">${cat}</option>`);
            $('#edit-expense-category').append(`<option value="${cat}">${cat}</option>`);
        });
        
        $('#categories-container').empty();
        categories.forEach(cat => {
            $('#categories-container').append(`
                <span class="category-tag">
                    ${cat}
                    <i class="fas fa-times delete-category" data-category="${cat}"></i>
                </span>
            `);
        });
    }
    
    function showAlert(message, type) {
        const id = 'alert-' + Date.now();
        const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
        
        const html = `
            <div id="${id}" class="alert alert-${type} alert-dismissible fade show">
                <i class="fas ${icon} me-2"></i>
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `;
        
        $('#alert-container').append(html);
        
        setTimeout(() => {
            $('#' + id).fadeOut('slow', function() { $(this).remove(); });
        }, 3000);
    }
    
    function formatDate(date) {
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric'
        });
    }
    
    // ========== DASHBOARD ==========
    
    function updateDashboard() {
        const now = new Date();
        const monthExpenses = expenses.filter(e => {
            const d = new Date(e.date);
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        });
        
        const total = monthExpenses.reduce((s, e) => s + e.amount, 0);
        $('#total-expenses').text(currency + total.toFixed(2));
        $('#budget-amount').text(currency + budget.toFixed(2));
        
        const remaining = budget - total;
        $('#remaining-budget').text(currency + remaining.toFixed(2));
        
        const usage = total > 0 ? (total / budget) * 100 : 0;
        $('#budget-usage-bar').css('width', Math.min(usage, 100) + '%');
        $('#budget-usage-text').text(Math.round(usage) + '% used');
        
        // Top category
        const catTotals = {};
        monthExpenses.forEach(e => catTotals[e.category] = (catTotals[e.category] || 0) + e.amount);
        
        let topCat = '-', topAmt = 0;
        Object.entries(catTotals).forEach(([cat, amt]) => {
            if (amt > topAmt) { topCat = cat; topAmt = amt; }
        });
        
        $('#top-category').text(topCat);
        $('#top-category-amount').text(currency + topAmt.toFixed(2));
        
        // Recent expenses
        const recent = [...expenses].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0,5);
        $('#recent-expenses-table').empty();
        
        if (recent.length === 0) {
            $('#recent-expenses-table').append('<tr><td colspan="4" class="text-center">No expenses</td></tr>');
        } else {
            recent.forEach(e => {
                $('#recent-expenses-table').append(`
                    <tr>
                        <td>${formatDate(e.date)}</td>
                        <td>${e.description}</td>
                        <td>${e.category}</td>
                        <td>${currency}${e.amount.toFixed(2)}</td>
                    </tr>
                `);
            });
        }
        
        // Daily average
        if (expenses.length > 0) {
            const dates = expenses.map(e => new Date(e.date));
            const first = new Date(Math.min(...dates));
            const days = Math.max(1, Math.ceil((new Date() - first) / (1000*60*60*24)) + 1);
            const avg = expenses.reduce((s,e) => s + e.amount, 0) / days;
            $('#daily-average-bar').css('width', Math.min((avg/200)*100, 100) + '%');
            $('#daily-average-text').text(currency + avg.toFixed(2) + '/day');
        }
        
        updateTrendChart();
    }
    
    // ========== EXPENSES ==========
    
    $('#add-expense-form').on('submit', function(e) {
        e.preventDefault();
        
        const amount = parseFloat($('#expense-amount').val());
        const description = $('#expense-description').val().trim();
        const category = $('#expense-category').val();
        const date = $('#expense-date').val();
        
        if (!amount || !description || !category || !date) {
            showAlert('Please fill all fields', 'danger');
            return;
        }
        
        expenses.push({
            id: Date.now(),
            amount: amount,
            description: description,
            category: category,
            date: date
        });
        
        saveExpenses();
        $('#add-expense-form')[0].reset();
        $('#expense-date').val(today);
        
        showAlert('Expense added!', 'success');
        updateDashboard();
        renderExpenses();
        updateReports();
    });
    
    function renderExpenses() {
        let filtered = [...expenses];
        const cat = $('#filter-category').val();
        const start = $('#filter-start-date').val();
        const end = $('#filter-end-date').val();
        
        if (cat) filtered = filtered.filter(e => e.category === cat);
        if (start) filtered = filtered.filter(e => e.date >= start);
        if (end) filtered = filtered.filter(e => e.date <= end);
        
        filtered.sort((a,b) => new Date(b.date) - new Date(a.date));
        
        const pages = Math.ceil(filtered.length / expensesPerPage);
        const startIdx = (currentPage - 1) * expensesPerPage;
        const pageData = filtered.slice(startIdx, startIdx + expensesPerPage);
        
        $('#expenses-table').empty();
        
        if (pageData.length === 0) {
            $('#expenses-table').append('<tr><td colspan="5" class="text-center">No expenses</td></tr>');
        } else {
            pageData.forEach(e => {
                $('#expenses-table').append(`
                    <tr>
                        <td>${formatDate(e.date)}</td>
                        <td>${e.description}</td>
                        <td>${e.category}</td>
                        <td>${currency}${e.amount.toFixed(2)}</td>
                        <td>
                            <button class="btn btn-sm btn-primary edit-btn" data-id="${e.id}">
                                <i class="fas fa-edit"></i>
                            </button>
                        </td>
                    </tr>
                `);
            });
        }
        
        // Pagination
        $('#expenses-pagination').empty();
        if (pages > 1) {
            $('#expenses-pagination').append(`
                <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
                    <a class="page-link" href="#" data-page="${currentPage - 1}">Previous</a>
                </li>
            `);
            
            for (let i = 1; i <= pages; i++) {
                $('#expenses-pagination').append(`
                    <li class="page-item ${i === currentPage ? 'active' : ''}">
                        <a class="page-link" href="#" data-page="${i}">${i}</a>
                    </li>
                `);
            }
            
            $('#expenses-pagination').append(`
                <li class="page-item ${currentPage === pages ? 'disabled' : ''}">
                    <a class="page-link" href="#" data-page="${currentPage + 1}">Next</a>
                </li>
            `);
        }
    }
    
    // Filter
    $('#filter-expenses-btn').on('click', function() {
        $('#filter-panel').toggle();
    });
    
    $('#apply-filters-btn').on('click', function() {
        currentPage = 1;
        renderExpenses();
        $('#filter-panel').hide();
    });
    
    $('#reset-filters-btn').on('click', function() {
        $('#filter-category').val('');
        $('#filter-start-date').val('');
        $('#filter-end-date').val('');
        currentPage = 1;
        renderExpenses();
    });
    
    // Pagination
    $(document).on('click', '.page-link', function(e) {
        e.preventDefault();
        if (!$(this).parent().hasClass('disabled')) {
            currentPage = parseInt($(this).data('page'));
            renderExpenses();
        }
    });
    
    // Edit expense
    $(document).on('click', '.edit-btn', function() {
        const id = parseInt($(this).data('id'));
        const expense = expenses.find(e => e.id === id);
        
        if (expense) {
            $('#edit-expense-id').val(expense.id);
            $('#edit-expense-amount').val(expense.amount);
            $('#edit-expense-description').val(expense.description);
            $('#edit-expense-category').val(expense.category);
            $('#edit-expense-date').val(expense.date);
            
            $('#editModal').modal('show');
        }
    });
    
    $('#save-expense-changes').on('click', function() {
        const id = parseInt($('#edit-expense-id').val());
        const index = expenses.findIndex(e => e.id === id);
        
        if (index !== -1) {
            expenses[index] = {
                id: id,
                amount: parseFloat($('#edit-expense-amount').val()),
                description: $('#edit-expense-description').val().trim(),
                category: $('#edit-expense-category').val(),
                date: $('#edit-expense-date').val()
            };
            
            saveExpenses();
            $('#editModal').modal('hide');
            showAlert('Expense updated', 'success');
            updateDashboard();
            renderExpenses();
            updateReports();
        }
    });
    
    $('#delete-expense-btn').on('click', function() {
        if (confirm('Delete this expense?')) {
            const id = parseInt($('#edit-expense-id').val());
            expenses = expenses.filter(e => e.id !== id);
            
            saveExpenses();
            $('#editModal').modal('hide');
            showAlert('Expense deleted', 'success');
            updateDashboard();
            renderExpenses();
            updateReports();
        }
    });
    
    // Export
    $('#export-expenses-btn').on('click', function() {
        if (expenses.length === 0) {
            showAlert('No expenses to export', 'warning');
            return;
        }
        
        let csv = 'Date,Description,Category,Amount\n';
        expenses.forEach(e => {
            csv += `${e.date},${e.description},${e.category},${e.amount}\n`;
        });
        
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `expenses_${today}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        
        showAlert('Export successful', 'success');
    });
    
    // ========== CHARTS - COMPACT PROFESSIONAL VERSION ==========
    
    function initCharts() {
        console.log("Initializing compact charts...");
        
        // Check if canvas elements exist
        if (!document.getElementById('category-chart') || 
            !document.getElementById('monthly-chart') || 
            !document.getElementById('daily-trend-chart')) {
            console.log("Chart elements not found yet");
            return;
        }
        
        try {
            // Category Chart - Compact Doughnut
            const catCtx = document.getElementById('category-chart').getContext('2d');
            if (categoryChart) categoryChart.destroy();
            categoryChart = new Chart(catCtx, {
                type: 'doughnut',
                data: { 
                    labels: [], 
                    datasets: [{ 
                        data: [], 
                        backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'],
                        borderWidth: 0,
                        borderRadius: 5
                    }] 
                },
                options: { 
                    responsive: true, 
                    maintainAspectRatio: false,
                    cutout: '60%',
                    plugins: {
                        legend: { 
                            position: 'bottom',
                            labels: { boxWidth: 10, font: { size: 10 } }
                        },
                        tooltip: { 
                            callbacks: { 
                                label: (ctx) => {
                                    const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((ctx.raw / total) * 100).toFixed(1);
                                    return `${ctx.label}: ${currency}${ctx.raw} (${percentage}%)`;
                                }
                            } 
                        }
                    }
                }
            });
            
            // Monthly Chart - Compact Bar
            const monCtx = document.getElementById('monthly-chart').getContext('2d');
            if (monthlyChart) monthlyChart.destroy();
            monthlyChart = new Chart(monCtx, {
                type: 'bar',
                data: { 
                    labels: [], 
                    datasets: [{ 
                        label: 'Expenses', 
                        data: [], 
                        backgroundColor: '#36A2EB',
                        borderRadius: 5,
                        barPercentage: 0.6
                    }] 
                },
                options: { 
                    responsive: true, 
                    maintainAspectRatio: false,
                    plugins: { 
                        legend: { display: false },
                        tooltip: { 
                            callbacks: { 
                                label: (ctx) => `${currency}${ctx.raw}` 
                            } 
                        }
                    },
                    scales: { 
                        y: { 
                            beginAtZero: true,
                            grid: { display: false },
                            ticks: { 
                                callback: (value) => currency + value,
                                font: { size: 9 }
                            }
                        },
                        x: { 
                            ticks: { font: { size: 9 }, maxRotation: 45, minRotation: 45 }
                        }
                    }
                }
            });
            
            // Daily Trend Chart - Compact Line
            const dayCtx = document.getElementById('daily-trend-chart').getContext('2d');
            if (dailyTrendChart) dailyTrendChart.destroy();
            dailyTrendChart = new Chart(dayCtx, {
                type: 'line',
                data: { 
                    labels: [], 
                    datasets: [{ 
                        label: 'Daily', 
                        data: [], 
                        borderColor: '#FF6384',
                        backgroundColor: 'rgba(255, 99, 132, 0.05)',
                        tension: 0.3, 
                        fill: true,
                        pointRadius: 2,
                        pointHoverRadius: 4,
                        borderWidth: 2
                    }] 
                },
                options: { 
                    responsive: true, 
                    maintainAspectRatio: false,
                    plugins: { 
                        legend: { display: false },
                        tooltip: { 
                            callbacks: { 
                                label: (ctx) => `${currency}${ctx.raw}` 
                            } 
                        }
                    },
                    scales: { 
                        y: { 
                            beginAtZero: true,
                            grid: { display: false },
                            ticks: { 
                                callback: (value) => currency + value,
                                font: { size: 9 }
                            }
                        },
                        x: { 
                            ticks: { font: { size: 9 }, maxRotation: 45, minRotation: 45 }
                        }
                    },
                    elements: { line: { tension: 0.3 } }
                }
            });
            
            // Expense Trend Chart (Dashboard)
            const trendCtx = document.getElementById('expense-trend-chart')?.getContext('2d');
            if (trendCtx) {
                if (expenseTrendChart) expenseTrendChart.destroy();
                expenseTrendChart = new Chart(trendCtx, {
                    type: 'line',
                    data: { 
                        labels: [], 
                        datasets: [{ 
                            data: [], 
                            borderColor: '#36A2EB',
                            backgroundColor: 'rgba(54, 162, 235, 0.05)',
                            tension: 0.3, 
                            fill: true,
                            pointRadius: 2,
                            borderWidth: 2
                        }] 
                    },
                    options: { 
                        responsive: true, 
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        scales: { 
                            y: { 
                                beginAtZero: true,
                                display: false
                            },
                            x: { display: false }
                        }
                    }
                });
            }
            
            console.log("Compact charts initialized successfully");
            updateReports();
            
        } catch (error) {
            console.error("Error initializing charts:", error);
        }
    }
    
    function updateReports() {
        console.log("Updating compact reports...");
        
        // Check if charts exist
        if (!categoryChart || !monthlyChart || !dailyTrendChart) {
            console.log("Charts not ready yet");
            return;
        }
        
        const start = $('#report-start-date').val();
        const end = $('#report-end-date').val();
        
        let filtered = [...expenses];
        if (start) filtered = filtered.filter(e => e.date >= start);
        if (end) filtered = filtered.filter(e => e.date <= end);
        
        try {
            // Category Chart - Show top 5 categories, group rest as "Other"
            const catTotals = {};
            filtered.forEach(e => catTotals[e.category] = (catTotals[e.category] || 0) + e.amount);
            
            // Sort categories by amount and take top 5 + Other
            const sortedCats = Object.entries(catTotals).sort((a,b) => b[1] - a[1]);
            let catLabels = [];
            let catData = [];
            
            if (sortedCats.length > 5) {
                const top5 = sortedCats.slice(0, 5);
                const otherTotal = sortedCats.slice(5).reduce((sum, [,amt]) => sum + amt, 0);
                catLabels = [...top5.map(([cat]) => cat), 'Other'];
                catData = [...top5.map(([,amt]) => amt), otherTotal];
            } else {
                catLabels = sortedCats.map(([cat]) => cat);
                catData = sortedCats.map(([,amt]) => amt);
            }
            
            categoryChart.data.labels = catLabels;
            categoryChart.data.datasets[0].data = catData;
            categoryChart.update();
            
            // Monthly Chart - Last 6 months only
            const monthly = {};
            filtered.forEach(e => {
                const d = new Date(e.date);
                const key = d.toLocaleString('default', { month: 'short' }) + ' ' + d.getFullYear();
                monthly[key] = (monthly[key] || 0) + e.amount;
            });
            
            // Sort and take last 6 months
            const sortedMonths = Object.keys(monthly).sort((a,b) => new Date(a) - new Date(b));
            const last6Months = sortedMonths.slice(-6);
            
            monthlyChart.data.labels = last6Months;
            monthlyChart.data.datasets[0].data = last6Months.map(m => monthly[m]);
            monthlyChart.update();
            
            // Daily Chart - Last 14 days only
            const daily = {};
            filtered.forEach(e => daily[e.date] = (daily[e.date] || 0) + e.amount);
            
            const sortedDates = Object.keys(daily).sort().slice(-14);
            dailyTrendChart.data.labels = sortedDates.map(d => {
                const date = new Date(d);
                return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            });
            dailyTrendChart.data.datasets[0].data = sortedDates.map(d => daily[d]);
            dailyTrendChart.update();
            
            // Stats
            const total = filtered.reduce((s,e) => s + e.amount, 0);
            const avg = sortedDates.length ? total / sortedDates.length : 0;
            const highest = filtered.length ? Math.max(...filtered.map(e => e.amount)) : 0;
            
            $('#avg-daily-report').text(currency + avg.toFixed(2));
            $('#highest-expense').text(currency + highest.toFixed(2));
            $('#total-transactions').text(filtered.length);
            
            // Most used category
            const counts = {};
            filtered.forEach(e => counts[e.category] = (counts[e.category] || 0) + 1);
            let mostUsed = '-', maxCount = 0;
            Object.entries(counts).forEach(([cat, cnt]) => {
                if (cnt > maxCount) { mostUsed = cat; maxCount = cnt; }
            });
            $('#most-used-category').text(mostUsed);
            
            console.log("Reports updated successfully");
            
        } catch (error) {
            console.error("Error updating reports:", error);
        }
    }
    
    function updateTrendChart() {
        if (!expenseTrendChart) return;
        
        const days = [], labels = [];
        const today = new Date();
        
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            days.push(d.toISOString().split('T')[0]);
            labels.push(d.toLocaleDateString('en-US', { weekday: 'short' }));
        }
        
        const totals = days.map(date => 
            expenses.filter(e => e.date === date).reduce((s,e) => s + e.amount, 0)
        );
        
        expenseTrendChart.data.labels = labels;
        expenseTrendChart.data.datasets[0].data = totals;
        expenseTrendChart.update();
    }
    
    $('#update-reports-btn').on('click', function() {
        console.log("Update reports button clicked");
        updateReports();
    });
    
    // ========== DOCUMENTS ==========
    
    $('#pdf-upload-form').on('submit', function(e) {
        e.preventDefault();
        
        const title = $('#document-title').val();
        const category = $('#document-category').val();
        const file = $('#document-file')[0].files[0];
        
        if (!title || !file) {
            showAlert('Please fill all fields', 'danger');
            return;
        }
        
        if (file.size > 5 * 1024 * 1024) {
            showAlert('File must be less than 5MB', 'danger');
            return;
        }
        
        if (file.type !== 'application/pdf') {
            showAlert('Please upload PDF only', 'danger');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(ev) {
            documents.push({
                id: Date.now(),
                title: title,
                category: category,
                fileName: file.name,
                fileSize: file.size,
                data: ev.target.result,
                uploadDate: new Date().toISOString()
            });
            
            saveDocuments();
            $('#pdf-upload-form')[0].reset();
            renderDocuments();
            showAlert('Document uploaded', 'success');
        };
        
        reader.readAsDataURL(file);
    });
    
    function renderDocuments() {
        $('#documents-container').empty();
        
        if (documents.length === 0) {
            $('#documents-container').html('<p class="text-center text-muted py-4">No documents uploaded yet</p>');
        } else {
            documents.forEach(doc => {
                const size = doc.fileSize < 1024 ? doc.fileSize + ' B' :
                            doc.fileSize < 1024*1024 ? (doc.fileSize/1024).toFixed(1) + ' KB' :
                            (doc.fileSize/(1024*1024)).toFixed(1) + ' MB';
                
                const date = new Date(doc.uploadDate).toLocaleDateString();
                
                $('#documents-container').append(`
                    <div class="document-card">
                        <div class="d-flex align-items-center">
                            <i class="fas fa-file-pdf text-danger fa-2x me-3"></i>
                            <div class="flex-grow-1">
                                <h6 class="mb-1">${doc.title}</h6>
                                <small class="text-muted">
                                    ${doc.category} • ${size} • ${date}
                                </small>
                            </div>
                            <button class="btn btn-sm btn-primary view-pdf" data-id="${doc.id}">
                                <i class="fas fa-eye"></i>
                            </button>
                        </div>
                    </div>
                `);
            });
        }
    }
    
    $(document).on('click', '.view-pdf', function() {
        const id = $(this).data('id');
        const doc = documents.find(d => d.id === id);
        if (doc) {
            $('#pdf-viewer').attr('src', doc.data);
            $('#pdfModal').modal('show');
        }
    });
    
    // ========== SETTINGS ==========
    
    $('#settings-form').on('submit', function(e) {
        e.preventDefault();
        
        budget = parseFloat($('#monthly-budget').val());
        currency = $('#currency').val();
        
        saveSettings();
        showAlert('Settings saved', 'success');
        updateDashboard();
        updateReports();
    });
    
    $('#add-category-btn').on('click', function() {
        const newCat = $('#new-category').val().trim();
        
        if (!newCat) {
            showAlert('Enter category name', 'warning');
            return;
        }
        
        if (categories.includes(newCat)) {
            showAlert('Category already exists', 'warning');
            return;
        }
        
        categories.push(newCat);
        saveSettings();
        initCategories();
        $('#new-category').val('');
        showAlert('Category added', 'success');
    });
    
    $(document).on('click', '.delete-category', function() {
        const cat = $(this).data('category');
        
        if (expenses.some(e => e.category === cat)) {
            showAlert('Cannot delete category with expenses', 'danger');
            return;
        }
        
        if (confirm('Delete this category?')) {
            categories = categories.filter(c => c !== cat);
            saveSettings();
            initCategories();
            showAlert('Category deleted', 'success');
        }
    });
    
    // Add sample data for testing (uncomment if needed)
    /*
    function addSampleData() {
        if (expenses.length === 0) {
            const sampleExpenses = [
                { id: 1, amount: 45.99, description: 'Groceries', category: 'Food', date: '2024-02-15' },
                { id: 2, amount: 30.50, description: 'Gas', category: 'Transportation', date: '2024-02-14' },
                { id: 3, amount: 1200.00, description: 'Rent', category: 'Housing', date: '2024-02-01' },
                { id: 4, amount: 15.99, description: 'Netflix', category: 'Entertainment', date: '2024-02-10' },
                { id: 5, amount: 85.00, description: 'Electricity', category: 'Utilities', date: '2024-02-05' }
            ];
            
            expenses.push(...sampleExpenses);
            saveExpenses();
            updateDashboard();
            renderExpenses();
            updateReports();
        }
    }
    // Call this after login for testing
    // addSampleData();
    */
});