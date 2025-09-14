// ============================================================================
// Enhanced Session Management System
// ============================================================================

class SessionManager {
  constructor() {
    this.storageKey = 'vibeX_user_session';
    this.init();
  }

  init() {
    this.validateSession();
    this.setupSessionListeners();
  }

  // Generate unique user ID
  generateUID() {
    const timestamp = Date.now();
    const randomNum = Math.floor(Math.random() * 10000);
    return `vx-${timestamp}-${randomNum}`;
  }

  // Save user session with enhanced data
  setSession(userData) {
    const sessionData = {
      ...userData,
      sessionId: this.generateUID(),
      loginTime: new Date().toISOString(),
      lastActivity: new Date().toISOString(),
      isActive: true
    };
    
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(sessionData));
      this.triggerSessionEvent('sessionCreated', sessionData);
      return true;
    } catch (error) {
      console.error('Session save failed:', error);
      return false;
    }
  }

  // Get current session
  getSession() {
    try {
      const session = localStorage.getItem(this.storageKey);
      return session ? JSON.parse(session) : null;
    } catch (error) {
      console.error('Session retrieval failed:', error);
      return null;
    }
  }

  // Update session activity
  updateActivity() {
    const session = this.getSession();
    if (session) {
      session.lastActivity = new Date().toISOString();
      localStorage.setItem(this.storageKey, JSON.stringify(session));
    }
  }

  // Clear session
  clearSession() {
    const session = this.getSession();
    if (session) {
      this.triggerSessionEvent('sessionDestroyed', session);
    }
    
    localStorage.removeItem(this.storageKey);
    
    // Clear any other related data
    localStorage.removeItem('user_preferences');
    localStorage.removeItem('booking_draft');
  }

  // Validate session integrity
  validateSession() {
    const session = this.getSession();
    if (!session) return false;

    // Check if session is expired (24 hours)
    const loginTime = new Date(session.loginTime);
    const now = new Date();
    const hoursDiff = (now - loginTime) / (1000 * 60 * 60);

    if (hoursDiff > 24) {
      console.log('Session expired, clearing...');
      this.clearSession();
      return false;
    }

    return true;
  }

  // Setup session event listeners
  setupSessionListeners() {
    // Update activity on user interaction
    ['click', 'keypress', 'scroll', 'mousemove'].forEach(event => {
      document.addEventListener(event, () => {
        this.updateActivity();
      }, { passive: true });
    });

    // Handle tab visibility changes
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.updateActivity();
      }
    });
  }

  // Trigger custom session events
  triggerSessionEvent(eventName, data) {
    const event = new CustomEvent(eventName, { detail: data });
    document.dispatchEvent(event);
  }

  // Get user display info
  getUserDisplayInfo() {
    const session = this.getSession();
    if (!session) return null;

    return {
      name: session.name || 'User',
      email: session.email || '',
      avatar: session.avatar || null,
      uid: session.uid
    };
  }
}

// ============================================================================
// Enhanced Authentication Flow
// ============================================================================

class AuthenticationFlow {
  constructor() {
    this.sessionManager = new SessionManager();
    this.init();
  }

  init() {
    this.setupAuthGuards();
    this.bindFormEvents();
    this.handleRedirects();
  }

  // Setup authentication guards
  setupAuthGuards() {
    const protectedPages = ['index.html', 'dashboard.html', 'profile.html'];
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const session = this.sessionManager.getSession();

    // Redirect to login if not authenticated
    if (!session && protectedPages.includes(currentPage)) {
      this.redirectToLogin();
      return;
    }

    // Redirect to dashboard if already authenticated and on login page
    if (session && (currentPage === 'login.html' || currentPage === '')) {
      this.redirectToDashboard();
      return;
    }

    // Update UI with user info
    if (session) {
      this.updateUIWithUserInfo(session);
    }
  }

  // Bind form events
  bindFormEvents() {
    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => this.handleLogin(e));
    }

    // Register form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
      registerForm.addEventListener('submit', (e) => this.handleRegister(e));
    }

    // Logout functionality
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => this.handleLogout());
    }

    // Google authentication
    const googleBtn = document.querySelector('.google-btn');
    if (googleBtn) {
      googleBtn.addEventListener('click', () => this.handleGoogleAuth());
    }
  }

  // Handle login submission
  async handleLogin(e) {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    
    const email = formData.get('email') || document.getElementById('loginEmail')?.value;
    const password = formData.get('password') || document.getElementById('loginPassword')?.value;

    if (!this.validateLoginInput(email, password)) {
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    this.setButtonLoading(submitBtn, 'Signing In...');

    try {
      // Simulate authentication API call
      await this.simulateAuthAPI(1500);
      
      const userData = {
        uid: this.sessionManager.generateUID(),
        name: this.extractNameFromEmail(email),
        email: email,
        loginMethod: 'email'
      };

      if (this.sessionManager.setSession(userData)) {
        this.setButtonSuccess(submitBtn, 'Welcome Back!');
        setTimeout(() => this.redirectToDashboard(), 1000);
      } else {
        throw new Error('Session creation failed');
      }

    } catch (error) {
      console.error('Login failed:', error);
      this.setButtonError(submitBtn, 'Login Failed');
      this.showErrorMessage('Invalid credentials or server error');
      setTimeout(() => this.resetButton(submitBtn, 'Sign In'), 2000);
    }
  }

  // Handle registration submission
  async handleRegister(e) {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    
    const userData = {
      name: formData.get('name') || document.getElementById('registerName')?.value,
      email: formData.get('email') || document.getElementById('registerEmail')?.value,
      phone: formData.get('phone') || document.getElementById('registerPhone')?.value,
      password: formData.get('password') || document.getElementById('registerPassword')?.value,
      address: formData.get('address') || document.getElementById('userAddress')?.value
    };

    if (!this.validateRegisterInput(userData)) {
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    this.setButtonLoading(submitBtn, 'Creating Account...');

    try {
      // Simulate registration API call
      await this.simulateAuthAPI(2000);
      
      const sessionData = {
        uid: this.sessionManager.generateUID(),
        ...userData,
        registrationDate: new Date().toISOString(),
        loginMethod: 'email'
      };
      delete sessionData.password; // Don't store password

      if (this.sessionManager.setSession(sessionData)) {
        this.setButtonSuccess(submitBtn, 'Account Created!');
        setTimeout(() => this.redirectToDashboard(), 1000);
      } else {
        throw new Error('Session creation failed');
      }

    } catch (error) {
      console.error('Registration failed:', error);
      this.setButtonError(submitBtn, 'Registration Failed');
      this.showErrorMessage('Registration failed. Please try again.');
      setTimeout(() => this.resetButton(submitBtn, 'Create Account'), 2000);
    }
  }

  // Handle Google authentication
  async handleGoogleAuth() {
    const googleBtn = document.querySelector('.google-btn');
    const originalHTML = googleBtn.innerHTML;
    
    googleBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Connecting...';
    googleBtn.disabled = true;

    try {
      // Simulate Google OAuth flow
      await this.simulateAuthAPI(2500);
      
      const userData = {
        uid: this.sessionManager.generateUID(),
        name: 'Google User',
        email: 'user@gmail.com',
        avatar: 'https://via.placeholder.com/100x100?text=GU',
        loginMethod: 'google',
        provider: 'google'
      };

      if (this.sessionManager.setSession(userData)) {
        googleBtn.innerHTML = '<i class="fas fa-check me-2"></i>Success!';
        googleBtn.style.background = '#28a745';
        setTimeout(() => this.redirectToDashboard(), 1000);
      } else {
        throw new Error('Session creation failed');
      }

    } catch (error) {
      console.error('Google auth failed:', error);
      googleBtn.innerHTML = '<i class="fas fa-times me-2"></i>Connection Failed';
      googleBtn.style.background = '#dc3545';
      
      setTimeout(() => {
        googleBtn.innerHTML = originalHTML;
        googleBtn.style.background = '';
        googleBtn.disabled = false;
      }, 2500);
    }
  }

  // Handle logout
  handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
      this.sessionManager.clearSession();
      this.showSuccessMessage('Logged out successfully');
      setTimeout(() => this.redirectToLogin(), 1000);
    }
  }

  // Input validation
  validateLoginInput(email, password) {
    if (!email || !password) {
      this.showErrorMessage('Please fill in all fields');
      return false;
    }

    if (!this.isValidEmail(email)) {
      this.showErrorMessage('Please enter a valid email address');
      return false;
    }

    return true;
  }

  validateRegisterInput(data) {
    const { name, email, phone, password } = data;
    
    if (!name || !email || !phone || !password) {
      this.showErrorMessage('Please fill in all required fields');
      return false;
    }

    if (name.length < 2) {
      this.showErrorMessage('Name must be at least 2 characters long');
      return false;
    }

    if (!this.isValidEmail(email)) {
      this.showErrorMessage('Please enter a valid email address');
      return false;
    }

    if (!this.isValidPhone(phone)) {
      this.showErrorMessage('Please enter a valid phone number');
      return false;
    }

    if (password.length < 6) {
      this.showErrorMessage('Password must be at least 6 characters long');
      return false;
    }

    return true;
  }

  // Utility validation methods
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  isValidPhone(phone) {
    const phoneRegex = /^(\+\d{1,3}[- ]?)?\d{10}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  }

  // Extract name from email
  extractNameFromEmail(email) {
    const name = email.split('@')[0];
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  // Simulate API calls
  simulateAuthAPI(delay = 1500) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // Simulate 90% success rate
        if (Math.random() > 0.1) {
          resolve();
        } else {
          reject(new Error('Simulated API error'));
        }
      }, delay);
    });
  }

  // UI Helper Methods
  setButtonLoading(button, text) {
    if (!button) return;
    button.classList.add('loading');
    button.innerHTML = `<i class="fas fa-spinner fa-spin me-2"></i>${text}`;
    button.disabled = true;
  }

  setButtonSuccess(button, text) {
    if (!button) return;
    button.classList.remove('loading');
    button.classList.add('success');
    button.innerHTML = `<i class="fas fa-check me-2"></i>${text}`;
  }

  setButtonError(button, text) {
    if (!button) return;
    button.classList.remove('loading');
    button.classList.add('error');
    button.innerHTML = `<i class="fas fa-times me-2"></i>${text}`;
  }

  resetButton(button, text) {
    if (!button) return;
    button.className = 'btn btn-primary';
    button.innerHTML = text;
    button.disabled = false;
  }

  // Navigation methods
  redirectToLogin() {
    window.location.href = 'login.html';
  }

  redirectToDashboard() {
    window.location.href = 'index.html';
  }

  handleRedirects() {
    // Handle any URL parameters for redirects
    const urlParams = new URLSearchParams(window.location.search);
    const redirect = urlParams.get('redirect');
    
    if (redirect && this.sessionManager.getSession()) {
      window.location.href = redirect;
    }
  }

  // Update UI with user information
  updateUIWithUserInfo(session) {
    const userDisplayInfo = this.sessionManager.getUserDisplayInfo();
    
    // Update user name displays
    const userNameElements = document.querySelectorAll('#userName, .user-name');
    userNameElements.forEach(element => {
      if (element) {
        element.textContent = `Hey, ${userDisplayInfo.name}`;
      }
    });

    // Update user UID displays
    const uidElements = document.querySelectorAll('#userUID');
    uidElements.forEach(element => {
      if (element) {
        element.textContent = userDisplayInfo.uid;
      }
    });

    // Update avatar if present
    const avatarElements = document.querySelectorAll('.user-avatar');
    avatarElements.forEach(element => {
      if (element && userDisplayInfo.avatar) {
        element.src = userDisplayInfo.avatar;
      }
    });
  }

  // Message display methods
  showErrorMessage(message) {
    this.showToast(message, 'error');
  }

  showSuccessMessage(message) {
    this.showToast(message, 'success');
  }

  showToast(message, type = 'info') {
    // Simple alert for now - can be enhanced with proper toast notifications
    const icon = type === 'error' ? '❌' : type === 'success' ? '✅' : 'ℹ️';
    alert(`${icon} ${message}`);
  }
}

// ============================================================================
// Enhanced Location Services
// ============================================================================

class LocationService {
  constructor() {
    this.init();
  }

  init() {
    this.bindLocationEvents();
  }

  bindLocationEvents() {
    const detectLocationBtns = document.querySelectorAll('#detectLocation, .detect-location');
    detectLocationBtns.forEach(btn => {
      btn.addEventListener('click', () => this.detectUserLocation(btn));
    });
  }

  async detectUserLocation(button) {
    const targetInput = document.getElementById('userAddress') || 
                       button.parentElement.querySelector('textarea, input');
    
    if (!targetInput) {
      alert('Address input field not found');
      return;
    }

    if (!navigator.geolocation) {
      alert('Geolocation is not supported by this browser');
      return;
    }

    // Update button state
    const originalHTML = button.innerHTML;
    button.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    button.disabled = true;

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000 // 5 minutes
    };

    try {
      const position = await this.getCurrentPosition(options);
      const address = await this.reverseGeocode(position.coords);
      
      targetInput.value = address;
      button.innerHTML = '<i class="fas fa-check"></i>';
      
      // Show success feedback
      targetInput.style.borderColor = '#28a745';
      setTimeout(() => {
        targetInput.style.borderColor = '';
      }, 2000);

    } catch (error) {
      console.error('Location detection failed:', error);
      button.innerHTML = '<i class="fas fa-times"></i>';
      
      let errorMessage = 'Location detection failed. ';
      switch(error.code) {
        case 1:
          errorMessage += 'Permission denied.';
          break;
        case 2:
          errorMessage += 'Position unavailable.';
          break;
        case 3:
          errorMessage += 'Request timeout.';
          break;
        default:
          errorMessage += 'Please enter manually.';
      }
      
      alert(errorMessage);
    } finally {
      // Reset button after 2 seconds
      setTimeout(() => {
        button.innerHTML = originalHTML;
        button.disabled = false;
      }, 2000);
    }
  }

  getCurrentPosition(options) {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, options);
    });
  }

  async reverseGeocode(coords) {
    const { latitude: lat, longitude: lon } = coords;
    
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`
      );
      
      if (!response.ok) {
        throw new Error('Geocoding service unavailable');
      }
      
      const data = await response.json();
      
      if (data.display_name) {
        return data.display_name;
      } else {
        return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
      }
      
    } catch (error) {
      console.error('Reverse geocoding failed:', error);
      return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    }
  }
}

// ============================================================================
// Enhanced Booking System
// ============================================================================

class BookingSystem {
  constructor() {
    this.sessionManager = new SessionManager();
    this.init();
  }

  init() {
    this.bindBookingEvents();
    this.loadDraftBooking();
  }

  bindBookingEvents() {
    // Quick booking form
    const quickBookForm = document.getElementById('quickBookForm');
    if (quickBookForm) {
      quickBookForm.addEventListener('submit', (e) => this.handleQuickBooking(e));
    }

    // Book now buttons
    const bookNowBtns = document.querySelectorAll('.book-now-btn, [onclick*="redirectToBooking"]');
    bookNowBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.showBookingModal();
      });
    });

    // Auto-save draft while typing
    const bookingInputs = document.querySelectorAll('#quickBookForm input, #quickBookForm select, #quickBookForm textarea');
    bookingInputs.forEach(input => {
      input.addEventListener('input', () => this.saveDraftBooking());
    });
  }

  showBookingModal() {
    const modal = document.getElementById('bookNowModal');
    if (modal) {
      const bootstrapModal = new bootstrap.Modal(modal);
      bootstrapModal.show();
    } else {
      // Fallback: redirect to booking page when implemented
      // window.location.href = 'booknow.html';
      alert('🚀 Full booking page coming soon! Use the quick booking for now.');
    }
  }

  async handleQuickBooking(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    const session = this.sessionManager.getSession();
    
    if (!session) {
      alert('Please login first to make a booking');
      return;
    }

    const bookingData = {
      userId: session.uid,
      name: formData.get('name') || form.querySelector('input[placeholder*="name"]')?.value,
      contact: formData.get('contact') || form.querySelector('input[placeholder*="phone"]')?.value,
      email: formData.get('email') || form.querySelector('input[placeholder*="email"]')?.value,
      eventType: formData.get('eventType') || form.querySelector('select')?.value,
      eventDate: formData.get('eventDate') || form.querySelector('input[type="date"]')?.value,
      bookingId: `VX-${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    if (!this.validateBookingData(bookingData)) {
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    this.setButtonLoading(submitBtn, 'Processing Booking...');

    try {
      // Simulate booking API call
      await this.simulateBookingAPI(2000);
      
      // Save booking data
      this.saveBooking(bookingData);
      
      this.setButtonSuccess(submitBtn, 'Booking Confirmed!');
      
      setTimeout(() => {
        this.resetButton(submitBtn, 'Confirm Quick Booking');
        form.reset();
        this.clearDraftBooking();
        
        // Close modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('bookNowModal'));
        if (modal) modal.hide();
        
        // Show confirmation
        this.showBookingConfirmation(bookingData);
        
      }, 1500);

    } catch (error) {
      console.error('Booking failed:', error);
      this.setButtonError(submitBtn, 'Booking Failed');
      setTimeout(() => this.resetButton(submitBtn, 'Confirm Quick Booking'), 2000);
    }
  }

  validateBookingData(data) {
    const { name, contact, email, eventType, eventDate } = data;
    
    if (!name || !contact || !eventType || !eventDate) {
      alert('Please fill in all required fields');
      return false;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert('Please enter a valid email address');
      return false;
    }

    const selectedDate = new Date(eventDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      alert('Event date cannot be in the past');
      return false;
    }

    return true;
  }

  saveBooking(bookingData) {
    try {
      const bookings = JSON.parse(localStorage.getItem('user_bookings') || '[]');
      bookings.push(bookingData);
      localStorage.setItem('user_bookings', JSON.stringify(bookings));
      return true;
    } catch (error) {
      console.error('Failed to save booking:', error);
      return false;
    }
  }

  saveDraftBooking() {
    const form = document.getElementById('quickBookForm');
    if (!form) return;
    
    const formData = new FormData(form);
    const draftData = Object.fromEntries(formData);
    draftData.savedAt = new Date().toISOString();
    
    try {
      localStorage.setItem('booking_draft', JSON.stringify(draftData));
    } catch (error) {
      console.error('Failed to save draft:', error);
    }
  }

  loadDraftBooking() {
    try {
      const draft = JSON.parse(localStorage.getItem('booking_draft') || '{}');
      if (!draft.savedAt) return;
      
      // Only load if draft is less than 1 hour old
      const draftAge = Date.now() - new Date(draft.savedAt).getTime();
      if (draftAge > 3600000) { // 1 hour
        this.clearDraftBooking();
        return;
      }
      
      // Fill form with draft data
      Object.keys(draft).forEach(key => {
        if (key === 'savedAt') return;
        const input = document.querySelector(`#quickBookForm [name="${key}"]`);
        if (input) input.value = draft[key];
      });
      
    } catch (error) {
      console.error('Failed to load draft:', error);
    }
  }

  clearDraftBooking() {
    localStorage.removeItem('booking_draft');
  }

  simulateBookingAPI(delay = 1500) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // Simulate 95% success rate for bookings
        if (Math.random() > 0.05) {
          resolve();
        } else {
          reject(new Error('Booking service temporarily unavailable'));
        }
      }, delay);
    });
  }

  showBookingConfirmation(bookingData) {
    const message = `🎉 Booking Confirmed!
    
Booking ID: ${bookingData.bookingId}
Event: ${bookingData.eventType}
Date: ${new Date(bookingData.eventDate).toLocaleDateString()}

We will contact you shortly at ${bookingData.contact} to confirm the details.`;
    
    alert(message);
  }

  // Button state management (reused from auth)
  setButtonLoading(button, text) {
    if (!button) return;
    const icon = '<i class="fas fa-spinner fa-spin me-2"></i>';
    button.innerHTML = `${icon}${text}`;
    button.disabled = true;
    button.classList.add('loading');
  }

  setButtonSuccess(button, text) {
    if (!button) return;
    const icon = '<i class="fas fa-check me-2"></i>';
    button.innerHTML = `${icon}${text}`;
    button.classList.remove('loading');
    button.classList.add('success-animation');
  }

  setButtonError(button, text) {
    if (!button) return;
    const icon = '<i class="fas fa-times me-2"></i>';
    button.innerHTML = `${icon}${text}`;
    button.classList.remove('loading');
  }

  resetButton(button, text) {
    if (!button) return;
    const icon = '<i class="fas fa-check me-2"></i>';
    button.innerHTML = `${icon}${text}`;
    button.disabled = false;
    button.className = 'btn book-now-btn w-100';
  }
}

// ============================================================================
// Application Initialization
// ============================================================================

class VibeXApp {
  constructor() {
    this.sessionManager = new SessionManager();
    this.authFlow = new AuthenticationFlow();
    this.locationService = new LocationService();
    this.bookingSystem = new BookingSystem();
    
    this.init();
  }

  init() {
    this.setupGlobalEventListeners();
    this.enhanceUserExperience();
    this.initializeComponents();
  }

  setupGlobalEventListeners() {
    // Form toggle events for login/register
    document.addEventListener('click', (e) => {
      if (e.target.id === 'showLogin' || e.target.getAttribute('href') === '#login') {
        e.preventDefault();
        this.showLoginForm();
      }
      
      if (e.target.id === 'showRegister' || e.target.getAttribute('href') === '#register') {
        e.preventDefault();
        this.showRegisterForm();
      }
    });

    // Global booking redirect function
    window.redirectToBooking = () => {
      this.bookingSystem.showBookingModal();
    };

    // Profile menu functionality
    window.showProfileMenu = () => {
      const session = this.sessionManager.getSession();
      if (session) {
        const options = [
          '👤 View Profile',
          '⚙️ Settings',
          '📋 My Bookings',
          '💰 Wallet',
          '🚪 Logout'
        ];
        
        const choice = prompt(`Profile Menu:\n\n${options.join('\n')}\n\nEnter option number (1-5):`);
        
        switch(choice) {
          case '5':
            this.authFlow.handleLogout();
            break;
          case '3':
            this.showUserBookings();
            break;
          default:
            alert('Feature coming soon!');
        }
      }
    };
  }

  showLoginForm() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    
    if (loginForm && registerForm) {
      registerForm.className = 'auth-form form-hidden';
      loginForm.className = 'auth-form form-visible';
    }
  }

  showRegisterForm() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    
    if (loginForm && registerForm) {
      loginForm.className = 'auth-form form-hidden';
      registerForm.className = 'auth-form form-visible';
    }
  }

  showUserBookings() {
    const bookings = JSON.parse(localStorage.getItem('user_bookings') || '[]');
    
    if (bookings.length === 0) {
      alert('📋 No bookings found. Make your first booking today!');
      return;
    }

    const bookingsList = bookings.map((booking, index) => {
      const date = new Date(booking.eventDate).toLocaleDateString();
      return `${index + 1}. ${booking.eventType} - ${date} (${booking.status})`;
    }).join('\n');

    alert(`📋 Your Bookings:\n\n${bookingsList}`);
  }

  enhanceUserExperience() {
    // Add smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function (e) {
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    // Add loading states to external links
    document.querySelectorAll('a[href^="http"]').forEach(link => {
      link.addEventListener('click', function() {
        this.innerHTML += ' <i class="fas fa-external-link-alt ms-1"></i>';
      });
    });

    // Add click effects to interactive cards
    document.querySelectorAll('.discover-card').forEach(card => {
      card.addEventListener('click', function() {
        const title = this.querySelector('.discover-title, span')?.textContent || 'This experience';
        alert(`🎉 ${title} - Coming soon! Stay tuned for amazing packages and offers.`);
      });
    });
  }

  initializeComponents() {
    // Initialize tooltips if Bootstrap is available
    if (typeof bootstrap !== 'undefined') {
      const tooltipTriggerList = [].slice.call(document.querySelectorAll('[title]'));
      tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
      });
    }

    // Set minimum date for date inputs to today
    const dateInputs = document.querySelectorAll('input[type="date"]');
    const today = new Date().toISOString().split('T')[0];
    dateInputs.forEach(input => {
      input.min = today;
    });

    // Auto-format phone numbers
    const phoneInputs = document.querySelectorAll('input[type="tel"], input[placeholder*="phone"]');
    phoneInputs.forEach(input => {
      input.addEventListener('input', this.formatPhoneNumber);
    });
  }

  formatPhoneNumber(e) {
    let value = e.target.value.replace(/\D/g, '');
    
    if (value.length >= 10) {
      if (value.startsWith('91')) {
        value = '+91 ' + value.slice(2, 7) + ' ' + value.slice(7, 12);
      } else {
        value = '+91 ' + value.slice(0, 5) + ' ' + value.slice(5, 10);
      }
    }
    
    e.target.value = value;
  }
}

// ============================================================================
// Initialize Application
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  // Initialize the main application
  window.vibeXApp = new VibeXApp();
  
  console.log('🚀 VibeX Application Initialized');
  
  // Development helpers (remove in production)
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    window.devHelpers = {
      clearSession: () => window.vibeXApp.sessionManager.clearSession(),
      getSession: () => window.vibeXApp.sessionManager.getSession(),
      clearBookings: () => localStorage.removeItem('user_bookings'),
      getBookings: () => JSON.parse(localStorage.getItem('user_bookings') || '[]')
    };
    
    console.log('🔧 Dev helpers available: window.devHelpers');
  }
});