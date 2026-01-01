document.addEventListener('DOMContentLoaded', function() {
    // בדיקת אימות
    if (!authService.checkAuth() || authService.user.role !== 'Student') {
        window.location.href = '../index.html';
        return;
    }

    // עדכון פרטי המשתמש
    document.getElementById('userName').textContent = authService.user.name;
    document.getElementById('userRole').textContent = authService.user.role;

    // טעינת מטלות זמינות
    loadAvailableAssignments();

    // טעינת ההגשות שלי
    loadMySubmissions();

    // התחלת בדיקה תקופתית לעדכוני ציונים
    // startGradeUpdateChecker(); // הוסר - יגרום עומס שרת

    // טיפול בכפתור יציאה
    document.getElementById('logoutBtn').addEventListener('click', function() {
        authService.logout();
    });

    // טיפול בטופס הגשת מטלה
    const submitForm = document.getElementById('submitAssignmentForm');
    if (submitForm) {
        submitForm.addEventListener('submit', handleSubmitAssignment);
    }
});

async function loadAvailableAssignments() {
    try {
        const progressInterval = showProgress();
        const assignments = await apiService.getOpenAssignments();
        clearInterval(progressInterval);
        hideProgress();
        displayAssignments(assignments);
    } catch (error) {
        hideProgress();
        showAlert('שגיאה בטעינת המטלות: ' + error.message, 'error');
    }
}

function displayAssignments(assignments) {
    const assignmentsList = document.getElementById('assignmentsList');
    
    if (!assignments || assignments.length === 0) {
        assignmentsList.innerHTML = '<div class="no-data">אין מטלות זמינות כרגע</div>';
        return;
    }

    assignmentsList.innerHTML = assignments.map(assignment => {
        const assignmentId = assignment.id || assignment._id || assignment.assignmentId;
        
        return `
        <div class="assignment-card">
            <h3>${assignment.title}</h3>
            <p class="assignment-description">${assignment.description}</p>
            <div class="assignment-details">
                <span><i class="fas fa-calendar"></i> תאריך הגשה: ${formatDate(assignment.dueDate)}</span>
                <span class="${isDatePassed(assignment.dueDate) ? 'overdue' : 'active'}">
                    <i class="fas fa-clock"></i> 
                    ${isDatePassed(assignment.dueDate) ? 'פג תוקף' : 'פעילה'}
                </span>
            </div>
            <div class="assignment-actions">
                ${!isDatePassed(assignment.dueDate) && assignmentId ? 
                    `<button class="btn btn-primary" onclick="showSubmitForm('${assignmentId}', '${assignment.title.replace(/'/g, "\\'")}')"> 
                        <i class="fas fa-upload"></i> הגש מטלה
                    </button>` :
                    `<button class="btn btn-secondary" disabled>
                        <i class="fas fa-times"></i> ${assignmentId ? 'פג תוקף' : 'אין מזהה'}
                    </button>`
                }
            </div>
        </div>
        `;
    }).join('');
}

function showSubmitForm(assignmentId, assignmentTitle) {
    const modal = document.getElementById('submitModal');
    const form = document.getElementById('submitAssignmentForm');
    const assignmentIdInput = document.getElementById('assignmentId');
    
    if (!modal || !form || !assignmentIdInput) {
        console.error('Modal elements not found');
        return;
    }
    
    const modalTitle = document.getElementById('modalAssignmentTitle');
    if (modalTitle) {
        modalTitle.textContent = assignmentTitle;
    }
    
    assignmentIdInput.value = assignmentId;
    modal.style.display = 'block';
    
    const closeBtn = document.querySelector('.close');
    if (closeBtn) {
        closeBtn.onclick = function() {
            modal.style.display = 'none';
            form.reset();
        }
    }
    
    window.onclick = function(event) {
        if (event.target == modal) {
            modal.style.display = 'none';
            form.reset();
        }
    }
}

async function handleSubmitAssignment(e) {
    e.preventDefault();
    
    const assignmentIdInput = document.getElementById('assignmentId');
    const githubLinkInput = document.getElementById('githubLink');
    const partnerIdInput = document.getElementById('partnerId');
    
    if (!assignmentIdInput || !assignmentIdInput.value || assignmentIdInput.value.trim() === '') {
        showAlert('שגיאה: לא נמצא מזהה מטלה');
        return;
    }
    
    if (!githubLinkInput || !githubLinkInput.value.trim()) {
        showAlert('שגיאה: יש להזין קישור GitHub');
        return;
    }
    
    const formData = {
        assignmentId: assignmentIdInput.value.trim(),
        githubLink: githubLinkInput.value.trim(),
        partnerId: partnerIdInput && partnerIdInput.value.trim() ? partnerIdInput.value.trim() : undefined
    };

    try {
        showLoading(true);
        const result = await apiService.submitAssignment(formData);
        showAlert('המטלה הוגשה בהצלחה!', 'success');
        
        document.getElementById('submitModal').style.display = 'none';
        document.getElementById('submitAssignmentForm').reset();
        
        loadAvailableAssignments();
        loadMySubmissions();
    } catch (error) {
        showAlert('שגיאה בהגשת המטלה: ' + error.message, 'error');
    } finally {
        showLoading(false);
    }
}

async function loadMySubmissions() {
    try {
        const submissions = await apiService.getMySubmissions();
        console.log('My submissions response:', submissions);
        displaySubmissions(submissions);
    } catch (error) {
        console.error('שגיאה בטעינת ההגשות:', error);
    }
}

function displaySubmissions(submissions) {
    const submissionsList = document.getElementById('submissionsList');
    
    console.log('Displaying submissions:', submissions);

    // אם השרת מחזיר אובייקט במקום מערך, נמיר אותו למערך
    let submissionsArray = [];
    if (submissions && typeof submissions === 'object' && !Array.isArray(submissions)) {
        // אם זה אובייקט עם mySubmissions, נפרק את ההגשות
        submissionsArray = Object.values(submissions).flatMap(item => {
            console.log('Assignment item:', item);
            if (item.mySubmissions && Array.isArray(item.mySubmissions)) {
                return item.mySubmissions.map(sub => ({
                    ...sub,
                    assignmentTitle: item.assignmentTitle,
                    classAverage: item.classAverage
                }));
            }
            return item;
        });
    } else if (Array.isArray(submissions)) {
        submissionsArray = submissions;
    }
    
    console.log('Submissions array:', submissionsArray);
    
    if (!submissionsArray || submissionsArray.length === 0) {
        submissionsList.innerHTML = '<div class="no-data">אין הגשות עדיין</div>';
        return;
    }

    submissionsList.innerHTML = submissionsArray.map(submission => {
        console.log('Student submission:', submission);
        console.log('Grade check:', {
            grade: submission.grade,
            gradeType: typeof submission.grade,
            isUndefined: submission.grade === undefined,
            isNull: submission.grade === null,
            hasGrade: submission.grade !== undefined && submission.grade !== null,
            classAverage: submission.classAverage
        });
        
        // טיפול בכותרת המטלה
        let assignmentTitle = '';
        if (submission.assignmentTitle) {
            assignmentTitle = submission.assignmentTitle;
        } else if (submission.assignmentId && typeof submission.assignmentId === 'object' && submission.assignmentId.title) {
            assignmentTitle = submission.assignmentId.title;
        } else {
            assignmentTitle = 'מטלה';
        }
        
        // טיפול בשם השותף
        let partnerName = '';
        if (submission.partnerId) {
            if (typeof submission.partnerId === 'object' && submission.partnerId) {
                partnerName = submission.partnerId.name || submission.partnerId.userId || 'Unknown Partner';
            } else if (typeof submission.partnerId === 'string') {
                partnerName = submission.partnerId;
            } else {
                partnerName = 'Unknown Partner';
            }
        }
        
        return `
        <div class="submission-card">
            <h4>${assignmentTitle}</h4>
            <div class="submission-details">
                <p><i class="fas fa-link"></i> <a href="${submission.githubLink}" target="_blank">קישור GitHub</a></p>
                ${partnerName ? `<p><i class="fas fa-user-friends"></i> שותף: ${partnerName}</p>` : ''}
                <p><i class="fas fa-calendar"></i> הוגש: ${submission.submittedAt || submission.createdAt ? formatDate(submission.submittedAt || submission.createdAt) : 'תאריך לא זמין'}</p>
            </div>
            <div class="submission-grade">
                ${submission.grade !== undefined && submission.grade !== null ? 
                    `<div class="grade ${getGradeClass(submission.grade)}">
                        <span class="grade-value">${submission.grade}</span>
                        ${submission.feedback ? `<p class="feedback">${submission.feedback}</p>` : ''}
                    </div>` :
                    `<div class="pending">ממתין לציון</div>`
                }
            </div>
            ${submission.classAverage !== undefined ? 
                `<div class="class-average">
                    <i class="fas fa-chart-line"></i>
                    <span>ממוצע כיתתי: ${submission.classAverage.toFixed(1)}</span>
                </div>` : ''
            }
        </div>
        `;
    }).join('');
}

function getGradeClass(grade) {
    if (grade >= 90) return 'excellent';
    if (grade >= 80) return 'good';
    if (grade >= 60) return 'average';
    return 'poor';
}

// פונקציה לגלילה חלקה לסקשן
function scrollToSection(sectionId) {
    const element = document.getElementById(sectionId);
    if (element) {
        const navbar = document.querySelector('.navbar');
        const navbarHeight = navbar ? navbar.offsetHeight : 0;
        const elementPosition = element.offsetTop - navbarHeight - 20;
        
        window.scrollTo({
            top: elementPosition,
            behavior: 'smooth'
        });
        
        // אנימציה קלה לסקשן
        element.style.transform = 'scale(1.02)';
        element.style.transition = 'transform 0.3s ease';
        setTimeout(() => {
            element.style.transform = 'scale(1)';
        }, 300);
    }
}

// מצב כהה/בהיר
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    const themeIcon = document.getElementById('themeIcon');
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    themeIcon.className = newTheme === 'dark' ? 'fas fa-sun animated-icon' : 'fas fa-moon animated-icon';
}

// סרגל התקדמות
function showProgress() {
    const progressBar = document.getElementById('progressBar');
    const progressFill = document.getElementById('progressFill');
    progressBar.classList.add('active');
    progressFill.style.width = '0%';
    
    let progress = 0;
    const interval = setInterval(() => {
        progress += Math.random() * 30;
        if (progress > 90) progress = 90;
        progressFill.style.width = progress + '%';
        
        if (progress >= 90) {
            clearInterval(interval);
        }
    }, 200);
    
    return interval;
}

function hideProgress() {
    const progressBar = document.getElementById('progressBar');
    const progressFill = document.getElementById('progressFill');
    progressFill.style.width = '100%';
    
    setTimeout(() => {
        progressBar.classList.remove('active');
        progressFill.style.width = '0%';
    }, 300);
}

// איניציאליזציה
document.addEventListener('DOMContentLoaded', function() {
    // טעינת מצב שמור
    const savedTheme = localStorage.getItem('theme') || 'light';
    
    document.documentElement.setAttribute('data-theme', savedTheme);
    document.getElementById('themeIcon').className = savedTheme === 'dark' ? 'fas fa-sun animated-icon' : 'fas fa-moon animated-icon';
});

// משתנה לשמירת המצב הקודם של ההגשות
let previousSubmissions = [];
let gradeCheckInterval = null;

// פונקציה להתחלת בדיקה תקופתית לעדכוני ציונים
function startGradeUpdateChecker() {
    // בדיקה כל 10 שניות
    gradeCheckInterval = setInterval(async () => {
        try {
            const currentSubmissions = await apiService.getMySubmissions();
            checkForGradeUpdates(currentSubmissions);
        } catch (error) {
            console.error('שגיאה בבדיקת עדכוני ציונים:', error);
        }
    }, 10000); // 10 שניות
}

// פונקציה לבדיקת עדכוני ציונים
function checkForGradeUpdates(currentSubmissions) {
    let submissionsArray = [];
    if (currentSubmissions && typeof currentSubmissions === 'object' && !Array.isArray(currentSubmissions)) {
        submissionsArray = Object.values(currentSubmissions).flat();
    } else if (Array.isArray(currentSubmissions)) {
        submissionsArray = currentSubmissions;
    } else {
        return;
    }

    console.log('Checking for grade updates:', {
        current: submissionsArray.length,
        previous: previousSubmissions.length
    });

    // בדיקה אם יש עדכוני ציונים
    submissionsArray.forEach(currentSub => {
        const previousSub = previousSubmissions.find(prev => {
            // חיפוש לפי מזהה או לפי צירוף תלמיד+מטלה
            if (prev._id && currentSub._id) {
                return prev._id === currentSub._id;
            }
            
            const prevAssignmentId = prev.assignmentId?._id || prev.assignmentId;
            const currentAssignmentId = currentSub.assignmentId?._id || currentSub.assignmentId;
            const prevStudentId = prev.studentId?._id || prev.studentId;
            const currentStudentId = currentSub.studentId?._id || currentSub.studentId;
            
            return prevAssignmentId === currentAssignmentId && prevStudentId === currentStudentId;
        });

        // אם היה ציון חדש או שהציון השתנה
        if (previousSub) {
            const hadGrade = previousSub.grade !== undefined && previousSub.grade !== null;
            const hasGrade = currentSub.grade !== undefined && currentSub.grade !== null;
            const gradeChanged = previousSub.grade !== currentSub.grade;
            
            console.log('Grade comparison:', {
                assignment: currentSub.assignmentTitle || 'Unknown',
                hadGrade,
                hasGrade,
                gradeChanged,
                prevGrade: previousSub.grade,
                currentGrade: currentSub.grade
            });
            
            if ((!hadGrade && hasGrade) || (hadGrade && gradeChanged)) {
                const assignmentTitle = currentSub.assignmentTitle || 
                                     (currentSub.assignmentId && currentSub.assignmentId.title) || 
                                     'מטלה';
                
                showGradeUpdateNotification(assignmentTitle, currentSub.grade, currentSub.feedback);
            }
        }
    });

    // עדכון המצב הקודם
    previousSubmissions = [...submissionsArray];
}

// פונקציה להצגת התראה על עדכון ציון
function showGradeUpdateNotification(assignmentTitle, grade, feedback) {
    const message = `ציון חדש עבור ${assignmentTitle}: ${grade}`;
    
    console.log('הצגת התראה על עדכון ציון:', { assignmentTitle, grade, feedback });
    
    // הצגת התראה
    showAlert(message, 'success');
    
    // רענון התצוגה מיד
    loadMySubmissions();
    
    console.log('עדכון ציון חדש:', { assignmentTitle, grade, feedback });
}