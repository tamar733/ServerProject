const API_BASE_URL = 'http://127.0.0.1:3000';

class AuthService {
    constructor() {
        this.token = localStorage.getItem('token');
        this.user = JSON.parse(localStorage.getItem('user') || 'null');
    }

    async login(userId, password, role) {
        try {
            const loginData = { userId, password };
            
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(loginData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'שגיאה בהתחברות');
            }
            
            if (data.user.role !== role) {
                throw new Error('תפקיד המשתמש אינו תואם לבחירה');
            }

            this.token = data.token;
            this.user = data.user;
            
            localStorage.setItem('token', this.token);
            localStorage.setItem('user', JSON.stringify(this.user));

            return data;
        } catch (error) {
            console.error('Login error:', error);
            // הצגת השגיאה למשתמש מיד
            const errorMessage = error.message || 'שגיאה בהתחברות';
            showAlert(errorMessage, 'error');
            throw error;
        }
    }

    async register(userData) {
        try {
            console.log('Auth service register called with:', userData);
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData)
            });

            console.log('Response status:', response.status);
            const data = await response.json();
            console.log('Response data:', data);

            if (!response.ok) {
                throw new Error(data.message || data.error || 'שגיאה ברישום');
            }

            return data;
        } catch (error) {
            console.error('Registration error:', error);
            // הצגת השגיאה למשתמש מיד
            const errorMessage = error.message || 'שגיאה ברישום';
            console.log('About to show alert:', errorMessage);
            showAlert(errorMessage, 'error');
            throw error;
        }
    }

    logout() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '../index.html';
    }

    isAuthenticated() {
        return !!this.token && !!this.user;
    }

    getAuthHeaders() {
        return {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json'
        };
    }

    redirectToDashboard() {
        if (this.user.role === 'Student') {
            window.location.href = 'pages/student-dashboard.html';
        } else if (this.user.role === 'Teacher') {
            window.location.href = 'pages/teacher-dashboard.html';
        }
    }

    checkAuth() {
        if (!this.isAuthenticated()) {
            window.location.href = '../index.html';
            return false;
        }
        return true;
    }
}

// יצירת instance גלובלי
const authService = new AuthService();

// פונקציות עזר לטיפול בשגיאות והודעות
function showAlert(message, type = 'error') {
    console.log('showAlert called:', message, type);
    
    // הסרת התראות קיימות
    const existingAlerts = document.querySelectorAll('.alert');
    existingAlerts.forEach(alert => alert.remove());

    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    
    const icon = type === 'success' ? 'fas fa-check-circle' : 
                 type === 'warning' ? 'fas fa-exclamation-triangle' : 
                 'fas fa-exclamation-circle';
    
    alertDiv.innerHTML = `
        <i class="${icon}"></i>
        <span>${message}</span>
        <button class="alert-close" onclick="this.parentElement.remove()">&times;</button>
    `;

    // חיפוש מקום להצגת ההתראה - קרוב לטופס
    let container = document.querySelector('.login-container') || 
                   document.querySelector('.auth-form') || 
                   document.querySelector('form') || 
                   document.querySelector('.container');
    
    console.log('Container found:', container);
    
    if (container) {
        // הוספה בתחילת הקונטיינר
        container.insertBefore(alertDiv, container.firstChild);
    } else {
        // אם לא נמצא קונטיינר, הצגה במיקום קבוע
        alertDiv.style.position = 'fixed';
        alertDiv.style.top = '20px';
        alertDiv.style.left = '50%';
        alertDiv.style.transform = 'translateX(-50%)';
        alertDiv.style.zIndex = '10000';
        alertDiv.style.maxWidth = '500px';
        alertDiv.style.width = '90%';
        document.body.appendChild(alertDiv);
    }

    console.log('Alert added to DOM');

    // הסרה אוטומטית אחרי 8 שניות
    setTimeout(() => {
        if (alertDiv.parentElement) {
            alertDiv.remove();
        }
    }, 8000);
}

function showLoading(show = true) {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        loadingOverlay.style.display = show ? 'flex' : 'none';
    }
}

// פונקציה לעיצוב תאריכים
function formatDate(dateString) {
    if (!dateString) return 'לא זמין';
    
    try {
        let date;
        
        // אם זה כבר אובייקט Date
        if (dateString instanceof Date) {
            date = dateString;
        }
        // אם זה מחרוזת
        else if (typeof dateString === 'string') {
            date = new Date(dateString);
        }
        // אם זה מספר (timestamp)
        else if (typeof dateString === 'number') {
            date = new Date(dateString);
        }
        // אם זה אובייקט עם תאריך
        else if (typeof dateString === 'object' && dateString.$date) {
            date = new Date(dateString.$date);
        }
        else {
            console.warn('Unknown date format:', dateString);
            return 'תאריך לא תקין';
        }
        
        if (isNaN(date.getTime())) {
            console.warn('Invalid date:', dateString);
            return 'תאריך לא תקין';
        }
        
        return date.toLocaleDateString('he-IL', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (error) {
        console.error('Date formatting error:', error, 'for date:', dateString);
        return 'תאריך לא תקין';
    }
}

// פונקציה לבדיקת תוקף תאריך
function isDatePassed(dateString) {
    if (!dateString) return false;
    
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) {
            return false;
        }
        return date < new Date();
    } catch (error) {
        console.error('Date validation error:', error, 'for date:', dateString);
        return false;
    }
}

// פונקציה ליצירת ID ייחודי
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}