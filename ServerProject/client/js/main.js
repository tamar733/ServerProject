document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded');
    
    // בדיקה אם המשתמש כבר מחובר
    if (authService.isAuthenticated()) {
        authService.redirectToDashboard();
        return;
    }

    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const showRegisterBtn = document.getElementById('showRegister');
    const showLoginBtn = document.getElementById('showLogin');

    console.log('Forms found:', {
        loginForm: !!loginForm,
        registerForm: !!registerForm,
        showRegisterBtn: !!showRegisterBtn,
        showLoginBtn: !!showLoginBtn
    });

    // החלפה בין טפסי התחברות ורישום
    showRegisterBtn.addEventListener('click', function(e) {
        e.preventDefault();
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
    });

    showLoginBtn.addEventListener('click', function(e) {
        e.preventDefault();
        registerForm.style.display = 'none';
        loginForm.style.display = 'block';
    });

    // טיפול בטופס התחברות
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const userId = document.getElementById('loginUserId').value;
        const password = document.getElementById('loginPassword').value;
        const role = document.getElementById('loginRole').value;

        try {
            showLoading(true);
            await authService.login(userId, password, role);
            showAlert('התחברות בוצעה בהצלחה!', 'success');
            setTimeout(() => {
                authService.redirectToDashboard();
            }, 1000);
        } catch (error) {
            // השגיאה כבר הוצגה ב-auth.js, לא צריך להציג שוב
        } finally {
            showLoading(false);
        }
    });

    // טיפול בטופס רישום
    if (registerForm) {
        console.log('Adding register form event listener');
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            console.log('Register form submitted');
            
            const userData = {
                userId: document.getElementById('registerUserId').value,
                name: `${document.getElementById('firstName').value} ${document.getElementById('lastName').value}`,
                email: document.getElementById('email').value,
                password: document.getElementById('registerPassword').value,
                role: document.getElementById('registerRole').value
            };

            console.log('User data:', userData);

            try {
                showLoading(true);
                console.log('Calling register service...');
                const result = await authService.register(userData);
                console.log('Register result:', result);
                showAlert('הרישום בוצע בהצלחה! אנא התחבר', 'success');
                
                // מעבר לטופס התחברות
                setTimeout(() => {
                    registerForm.style.display = 'none';
                    loginForm.style.display = 'block';
                    registerForm.reset();
                }, 1500);
            } catch (error) {
                console.error('Register error:', error);
                // השגיאה כבר הוצגה ב-auth.js, לא צריך להציג שוב
            } finally {
                showLoading(false);
            }
        });
    } else {
        console.error('Register form not found!');
    }
});