// ============================================
// PATIENT REGISTRATION SYSTEM - MAIN.JS
// ============================================

// Configuration
const CONFIG = {
    // Google Apps Script URL
    SCRIPT_URL: "https://script.google.com/macros/s/AKfycbyM1kYQCWYeEMea1buPqayIEhWv3e0Gl7fV1Ks8XuEkuGMC-9Nu4HugY92DCXQiZPYi/exec",
    
    // Form field IDs
    FIELDS: {
        name: 'name',
        age: 'age',
        phone: 'phone',
        procedure: 'procedure',
        doctor: 'doctor',
        assignedBy: 'assignedBy',
        payment: 'payment',
        operationDetails: 'operationDetails',
        from: 'from',
        searchPhone: 'searchPhone'
    },
    
    // Animation durations
    ANIMATION: {
        successDuration: 3000,
        fadeInDuration: 500
    }
};

// DOM Elements
const elements = {
    themeToggle: document.getElementById('themeToggle'),
    registrationForm: document.getElementById('registrationForm'),
    typeButtons: document.querySelectorAll('.patient-type-btn'),
    newPatientForm: document.getElementById('new-patient-form'),
    followupForm: document.getElementById('followup-patient-form'),
    submitBtn: document.getElementById('submitBtn'),
    searchBtn: document.getElementById('searchBtn'),
    resetBtn: document.getElementById('resetBtn'),
    patientInfo: document.getElementById('patientInfo'),
    patientDetails: document.getElementById('patientDetails')
};

// State Management
let appState = {
    isDarkTheme: false,
    isFollowUp: false,
    currentPatient: null,
    isLoading: false
};

// ============================================
// THEME MANAGEMENT
// ============================================

function toggleTheme() {
    appState.isDarkTheme = !appState.isDarkTheme;
    document.body.classList.toggle('dark', appState.isDarkTheme);
    elements.themeToggle.textContent = appState.isDarkTheme ? '☀️' : '🌙';
    
    localStorage.setItem('patientFormTheme', appState.isDarkTheme ? 'dark' : 'light');
}

function loadThemePreference() {
    const savedTheme = localStorage.getItem('patientFormTheme');
    if (savedTheme === 'dark') {
        appState.isDarkTheme = true;
        document.body.classList.add('dark');
        elements.themeToggle.textContent = '☀️';
    }
}

// ============================================
// FORM MODE MANAGEMENT
// ============================================

function switchFormMode(type) {
    appState.isFollowUp = (type === 'followup');
    
    elements.typeButtons.forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-type') === type);
    });
    
    elements.newPatientForm.style.display = type === 'new' ? 'block' : 'none';
    elements.followupForm.classList.toggle('active', type === 'followup');
    
    elements.submitBtn.textContent = type === 'new' ? 'Submit' : 'Update Patient';
    
    const fields = document.querySelectorAll('#new-patient-form input, #new-patient-form select, #new-patient-form textarea');
    fields.forEach(field => {
        field.required = (type === 'new');
    });
    
    if (type !== 'followup') {
        hidePatientInfo();
    }
}

// ============================================
// PATIENT SEARCH FUNCTIONALITY
// ============================================

async function searchPatient() {
    const phoneDigits = document.getElementById(CONFIG.FIELDS.searchPhone).value.trim();
    
    // Phone validation for search
    if (!phoneDigits) {
        showAlert('Please enter a phone number', 'warning');
        return;
    }
    
    if (phoneDigits.length !== 10) {
        showAlert('Egyptian phone numbers must be exactly 10 digits', 'warning');
        return;
    }
    
    if (phoneDigits.charAt(0) === '0') {
        showAlert('Phone number cannot start with 0', 'warning');
        return;
    }
    
    // Combine country code with phone digits
    const searchValue = '+20' + phoneDigits;
    
    // Set loading state
    setButtonLoading(elements.searchBtn, true, 'Searching...');
    appState.isLoading = true;
    
    try {
        // Construct search URL
        const searchURL = `${CONFIG.SCRIPT_URL}?action=search&phone=${encodeURIComponent(searchValue)}`;
        
        const response = await fetch(searchURL);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.error) {
            showAlert('Patient not found. Please check the phone number or register as new patient.', 'info');
            hidePatientInfo();
        } else {
            // Save patient data to state
            appState.currentPatient = data;
            
            // Fill form with patient data
            fillFormWithPatientData(data);
            
            // Display patient info
            displayPatientInfo(data);
            
            // Switch to new patient form (with filled data)
            elements.newPatientForm.style.display = 'block';
            
            showAlert('Patient found! You can now update their information.', 'success');
        }
        
    } catch (error) {
        console.error('Search error:', error);
        showAlert(`Error searching for patient: ${error.message}`, 'error');
        hidePatientInfo();
    } finally {
        setButtonLoading(elements.searchBtn, false, '🔍 Search Patient');
        appState.isLoading = false;
    }
}

function fillFormWithPatientData(patient) {
    // Extract phone digits (remove +20)
    let fullPhone = patient.phone || '';
    let phoneDigits = fullPhone;
    
    if (fullPhone.startsWith('+20')) {
        phoneDigits = fullPhone.substring(3); // Remove +20
    }
    
    document.getElementById(CONFIG.FIELDS.name).value = patient.name || '';
    document.getElementById(CONFIG.FIELDS.age).value = patient.age || '';
    document.getElementById(CONFIG.FIELDS.phone).value = phoneDigits;
    document.getElementById(CONFIG.FIELDS.procedure).value = patient.procedure || '';
    document.getElementById(CONFIG.FIELDS.doctor).value = patient.doctor || '';
    document.getElementById(CONFIG.FIELDS.assignedBy).value = patient.assignedBy || '';
    document.getElementById(CONFIG.FIELDS.payment).value = patient.payment || '';
    document.getElementById(CONFIG.FIELDS.operationDetails).value = patient.operationDetails || '';
    document.getElementById(CONFIG.FIELDS.from).value = patient.from || '';
}

function displayPatientInfo(patient) {
    // Format last visit date
    const lastVisit = patient.lastVisit ? 
        new Date(patient.lastVisit).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }) : 'Not available';
    
    // Create HTML for patient details
    const detailsHTML = `
        <p><strong>Name:</strong> ${patient.name || 'N/A'}</p>
        <p><strong>Age:</strong> ${patient.age || 'N/A'}</p>
        <p><strong>Phone:</strong> ${patient.phone || 'N/A'}</p>
        <p><strong>Last Procedure:</strong> ${patient.procedure || 'N/A'}</p>
        <p><strong>Last Doctor:</strong> ${patient.doctor || 'N/A'}</p>
        <p><strong>Last Visit:</strong> ${lastVisit}</p>
        <p><strong>Last Payment:</strong> ${patient.payment ? `EGP ${parseFloat(patient.payment).toFixed(2)}` : 'N/A'}</p>
        <p><strong>Assigned By:</strong> ${patient.assignedBy || 'N/A'}</p>
    `;
    
    elements.patientDetails.innerHTML = detailsHTML;
    elements.patientInfo.style.display = 'block';
}

function hidePatientInfo() {
    elements.patientInfo.style.display = 'none';
    elements.patientDetails.innerHTML = '';
    appState.currentPatient = null;
}

// ============================================
// FORM SUBMISSION
// ============================================

async function handleFormSubmit(event) {
    event.preventDefault();
    
    if (appState.isLoading) return;
    
    if (!validateForm()) {
        return;
    }
    
    setButtonLoading(elements.submitBtn, true, 'Processing...');
    appState.isLoading = true;
    
    try {
        // Get form data
        const formData = new FormData(elements.registrationForm);
        const params = new URLSearchParams();
        
        // Add all form fields
        for (const [key, value] of formData.entries()) {
            if (value) params.append(key, value);
        }
        
        // Fix phone number: add Egyptian country code
        const phoneDigits = document.getElementById(CONFIG.FIELDS.phone).value;
        params.set('phone', '+20' + phoneDigits);
        
        // Add follow-up flag
        params.append("isFollowUp", appState.isFollowUp.toString());
        
        // Make API call
        const response = await fetch(`${CONFIG.SCRIPT_URL}?${params.toString()}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.text();
        
        // Show success message
        showSuccessAnimation(
            appState.isFollowUp ? "Patient Updated Successfully!" : "Registration Successful!",
            appState.isFollowUp ? "Patient information has been updated." : "New patient has been registered."
        );
        
        // Reset form after successful submission
        setTimeout(() => {
            resetForm();
        }, CONFIG.ANIMATION.successDuration - 1000);
        
    } catch (error) {
        console.error('Submission error:', error);
        showAlert(`Failed to submit: ${error.message}`, 'error');
    } finally {
        setButtonLoading(elements.submitBtn, false, appState.isFollowUp ? 'Update Patient' : 'Submit');
        appState.isLoading = false;
    }
}

function validateForm() {
    // For new patient mode
    if (!appState.isFollowUp) {
        const requiredFields = [
            CONFIG.FIELDS.name,
            CONFIG.FIELDS.age,
            CONFIG.FIELDS.phone,
            CONFIG.FIELDS.procedure,
            CONFIG.FIELDS.doctor,
            CONFIG.FIELDS.assignedBy,
            CONFIG.FIELDS.payment
        ];
        
        for (const fieldId of requiredFields) {
            const field = document.getElementById(fieldId);
            if (!field.value.trim()) {
                showAlert(`Please fill in the ${field.labels[0]?.textContent || fieldId} field`, 'warning');
                field.focus();
                return false;
            }
        }
        
        // Phone number validation
        const phone = document.getElementById(CONFIG.FIELDS.phone).value;
        
        // 1. Must be exactly 10 digits
        if (phone.length !== 10) {
            showAlert('Egyptian phone numbers must be exactly 10 digits', 'warning');
            document.getElementById(CONFIG.FIELDS.phone).focus();
            return false;
        }
        
        // 2. First digit cannot be 0
        if (phone.charAt(0) === '0') {
            showAlert('Phone number cannot start with 0', 'warning');
            document.getElementById(CONFIG.FIELDS.phone).focus();
            return false;
        }
        
        // 3. Must be all digits
        if (!/^\d+$/.test(phone)) {
            showAlert('Phone number must contain only digits', 'warning');
            document.getElementById(CONFIG.FIELDS.phone).focus();
            return false;
        }
        
        // Age validation
        const age = parseInt(document.getElementById(CONFIG.FIELDS.age).value);
        if (age < 0 || age > 100) {
            showAlert('Please enter a valid age (0-100)', 'warning');
            return false;
        }
        
        // Payment validation
        const payment = parseFloat(document.getElementById(CONFIG.FIELDS.payment).value);
        if (payment < 0) {
            showAlert('Payment amount cannot be negative', 'warning');
            return false;
        }
    }
    
    return true;
}

// ============================================
// FORM RESET
// ============================================

function resetForm() {
    elements.registrationForm.reset();
    hidePatientInfo();
    
    // Clear search inputs
    document.getElementById(CONFIG.FIELDS.searchPhone).value = '';
    
    // Switch back to new patient form
    switchFormMode('new');
    
    document.getElementById(CONFIG.FIELDS.name).focus();
    
    showAlert('Form has been reset', 'info');
}

// ============================================
// UI HELPERS
// ============================================

function setButtonLoading(button, isLoading, loadingText = '') {
    const originalHTML = button.dataset.originalHTML || button.innerHTML;
    
    if (isLoading) {
        button.dataset.originalHTML = originalHTML;
        button.innerHTML = `<span class="spinner"></span>${loadingText}`;
        button.classList.add('btn-loading');
        button.disabled = true;
    } else {
        button.innerHTML = originalHTML;
        button.classList.remove('btn-loading');
        button.disabled = false;
    }
}

function showAlert(message, type = 'info') {
    const existingAlert = document.querySelector('.custom-alert');
    if (existingAlert) existingAlert.remove();
    
    const alertDiv = document.createElement('div');
    alertDiv.className = `custom-alert alert-${type}`;
    alertDiv.innerHTML = `
        <span>${message}</span>
        <button class="alert-close">&times;</button>
    `;
    
    alertDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        background-color: ${getAlertColor(type)};
        color: white;
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-width: 300px;
        max-width: 400px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1001;
        animation: slideIn 0.3s ease;
    `;
    
    const closeBtn = alertDiv.querySelector('.alert-close');
    closeBtn.style.cssText = `
        background: none;
        border: none;
        color: white;
        font-size: 24px;
        cursor: pointer;
        padding: 0;
        margin-left: 15px;
        line-height: 1;
    `;
    
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => alertDiv.remove(), 300);
        }
    }, 5000);
    
    closeBtn.addEventListener('click', () => {
        alertDiv.remove();
    });
}

function getAlertColor(type) {
    switch (type) {
        case 'success': return '#28a745';
        case 'error': return '#dc3545';
        case 'warning': return '#ffc107';
        case 'info': return '#17a2b8';
        default: return '#6c757d';
    }
}

function showSuccessAnimation(title, message) {
    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    
    const successDiv = document.createElement('div');
    successDiv.className = 'success-animation';
    successDiv.innerHTML = `
        <div class="checkmark">✅</div>
        <h3>${title}</h3>
        <p>${message}</p>
    `;
    
    document.body.appendChild(overlay);
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
        overlay.remove();
        successDiv.remove();
    }, CONFIG.ANIMATION.successDuration);
}

// ============================================
// EVENT LISTENERS SETUP
// ============================================

function setupEventListeners() {
    // Theme toggle
    elements.themeToggle.addEventListener('click', toggleTheme);
    
    // Patient type buttons
    elements.typeButtons.forEach(button => {
        button.addEventListener('click', () => {
            const type = button.getAttribute('data-type');
            switchFormMode(type);
        });
    });
    
    // Search button
    elements.searchBtn.addEventListener('click', searchPatient);
    
    // Allow Enter key in search field
    document.getElementById(CONFIG.FIELDS.searchPhone).addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            searchPatient();
        }
    });
    
    // Real-time phone validation for main phone input
    document.getElementById(CONFIG.FIELDS.phone).addEventListener('input', function(e) {
        let value = this.value;
        
        // Remove non-digits
        value = value.replace(/\D/g, '');
        
        // Limit to 10 digits
        if (value.length > 10) {
            value = value.substring(0, 10);
        }
        
        // Prevent starting with 0
        if (value.length === 1 && value === '0') {
            value = '';
            showAlert('Phone number cannot start with 0', 'warning');
        }
        
        this.value = value;
    });
    
    // Real-time phone validation for search phone input
    document.getElementById(CONFIG.FIELDS.searchPhone).addEventListener('input', function(e) {
        let value = this.value;
        
        // Remove non-digits
        value = value.replace(/\D/g, '');
        
        // Limit to 10 digits
        if (value.length > 10) {
            value = value.substring(0, 10);
        }
        
        // Prevent starting with 0
        if (value.length === 1 && value === '0') {
            value = '';
            showAlert('Phone number cannot start with 0', 'warning');
        }
        
        this.value = value;
    });
    
    // Form submission
    elements.registrationForm.addEventListener('submit', handleFormSubmit);
    
    // Reset button
    elements.resetBtn.addEventListener('click', resetForm);
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'r') {
            e.preventDefault();
            resetForm();
        }
        if (e.key === 'Escape') {
            hidePatientInfo();
        }
    });
}

// ============================================
// INITIALIZATION
// ============================================

function initializeApp() {
    console.log('Initializing Patient Registration System...');
    
    loadThemePreference();
    setupEventListeners();
    
    setTimeout(() => {
        document.getElementById(CONFIG.FIELDS.name).focus();
    }, 100);
    
    console.log('App initialized successfully');
}

// Start the application
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}