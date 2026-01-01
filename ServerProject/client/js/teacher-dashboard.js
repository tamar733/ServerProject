document.addEventListener('DOMContentLoaded', function() {
    // בדיקת אימות
    if (!authService.checkAuth() || authService.user.role !== 'Teacher') {
        window.location.href = '../index.html';
        return;
    }

    // עדכון פרטי המשתמש
    document.getElementById('userName').textContent = authService.user.name;
    document.getElementById('userRole').textContent = authService.user.role;

    // טעינת נתונים
    loadAllSubmissions();
    loadAverageGrades();

    // טיפול בכפתור יציאה
    document.getElementById('logoutBtn').addEventListener('click', function() {
        authService.logout();
    });

    // טיפול בטופס יצירת מטלה
    const createForm = document.getElementById('createAssignmentForm');
    if (createForm) {
        createForm.addEventListener('submit', handleCreateAssignment);
    }

    // טיפול בטופס מתן ציון
    const gradeForm = document.getElementById('gradeSubmissionForm');
    if (gradeForm) {
        gradeForm.addEventListener('submit', handleGradeSubmission);
    }
});

async function handleCreateAssignment(e) {
    e.preventDefault();
    
    const formData = {
        title: document.getElementById('assignmentTitle').value,
        description: document.getElementById('assignmentDescription').value,
        dueDate: document.getElementById('dueDate').value
    };

    if (!formData.title || !formData.description || !formData.dueDate) {
        showAlert('אנא מלא את כל השדות');
        return;
    }

    // בדיקה שהתאריך בעתיד
    if (new Date(formData.dueDate) <= new Date()) {
        showAlert('תאריך ההגשה חייב להיות בעתיד');
        return;
    }

    try {
        showLoading(true);
        await apiService.createAssignment(formData);
        showAlert('המטלה נוצרה בהצלחה!', 'success');
        
        // סגירת המודל ורענון הנתונים
        document.getElementById('createModal').style.display = 'none';
        document.getElementById('createAssignmentForm').reset();
        
        loadAllSubmissions();
    } catch (error) {
        showAlert('שגיאה ביצירת המטלה: ' + error.message, 'error');
    } finally {
        showLoading(false);
    }
}

async function loadAllSubmissions() {
    try {
        showLoading(true);
        const submissions = await apiService.getAllSubmissions();
        displaySubmissions(submissions);
    } catch (error) {
        showAlert('שגיאה בטעינת ההגשות: ' + error.message);
    } finally {
        showLoading(false);
    }
}

function displaySubmissions(submissions) {
    const submissionsList = document.getElementById('submissionsList');
    
    console.log('Teacher submissions received:', submissions);
    
    if (!submissions || submissions.length === 0) {
        submissionsList.innerHTML = '<div class="no-data">אין הגשות עדיין</div>';
        return;
    }

    submissionsList.innerHTML = submissions.map(submission => {
        console.log('Submission student data:', submission.studentId, typeof submission.studentId);
        console.log('Submission assignment data:', submission.assignmentId, submission.assignmentTitle);
        console.log('Submission date:', submission.submittedAt, typeof submission.submittedAt);
        
        // טיפול בכותרת המטלה
        let assignmentTitle = 'מטלה'; // ברירת מחדל
        
        if (submission.assignmentTitle) {
            assignmentTitle = submission.assignmentTitle;
        } else if (submission.assignmentId && typeof submission.assignmentId === 'object' && submission.assignmentId.title) {
            assignmentTitle = submission.assignmentId.title;
        }
        
        console.log('Final assignment title:', assignmentTitle);
        
        // טיפול בשם התלמיד
        let studentName = 'Unknown Student';
        if (typeof submission.studentId === 'object' && submission.studentId) {
            studentName = submission.studentId.name || submission.studentId.userId || 'Unknown';
        } else if (typeof submission.studentId === 'string') {
            studentName = submission.studentId;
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
            <div class="submission-header">
                <h4>${assignmentTitle}</h4>
                <span class="submission-date">${submission.submittedAt ? formatDate(submission.submittedAt) : 'תאריך הגשה לא זמין'}</span>
            </div>
            <div class="submission-details">
                <p><strong>תלמיד:</strong> ${studentName}</p>
                <p><strong>קישור:</strong> <a href="${submission.githubLink}" target="_blank">GitHub</a></p>
                ${partnerName ? `<p><strong>שותף:</strong> ${partnerName}</p>` : ''}
            </div>
            <div class="submission-grade">
                ${submission.grade !== undefined ? 
                    `<div class="grade-display ${getGradeClass(submission.grade)}">
                        <span class="grade-value">${submission.grade}</span>
                        ${submission.feedback ? `<p class="feedback">${submission.feedback}</p>` : ''}
                    </div>` :
                    `<button class="btn btn-primary" onclick="showGradeForm('${typeof submission.studentId === 'object' ? (submission.studentId._id || submission.studentId.userId) : submission.studentId}', '${typeof submission.assignmentId === 'object' ? (submission.assignmentId.id || submission.assignmentId._id) : submission.assignmentId}', '${assignmentTitle}', '${studentName}')">
                        <i class="fas fa-star"></i> תן ציון
                    </button>`
                }
            </div>
        </div>
        `;
    }).join('');
}

function showGradeForm(studentId, assignmentId, assignmentTitle, studentName) {
    console.log('showGradeForm called with:', { studentId, assignmentId, assignmentTitle, studentName });
    
    const modal = document.getElementById('gradeModal');
    
    // עדכון כותרת המודל
    document.querySelector('#gradeModal .modal-title').textContent = `מתן ציון ל${studentName} - ${assignmentTitle}`;
    
    document.getElementById('gradeStudentId').value = studentId;
    document.getElementById('gradeAssignmentId').value = assignmentId;
    
    // ניקוי הטופס
    document.getElementById('grade').value = '';
    document.getElementById('feedback').value = '';
    
    modal.style.display = 'block';
    
    // סגירת המודל
    document.querySelector('.close').onclick = function() {
        modal.style.display = 'none';
        document.getElementById('gradeSubmissionForm').reset();
    }
    
    window.onclick = function(event) {
        if (event.target == modal) {
            modal.style.display = 'none';
            document.getElementById('gradeSubmissionForm').reset();
        }
    }
}

async function handleGradeSubmission(e) {
    e.preventDefault();
    
    const studentId = document.getElementById('gradeStudentId').value;
    const assignmentId = document.getElementById('gradeAssignmentId').value;
    const grade = parseInt(document.getElementById('grade').value);
    const feedback = document.getElementById('feedback').value;

    console.log('Grading submission:', { studentId, assignmentId, grade, feedback });

    if (!grade || grade < 0 || grade > 100) {
        showAlert('אנא הזן ציון תקין (0-100)');
        return;
    }

    try {
        showLoading(true);
        const result = await apiService.gradeSubmission(studentId, assignmentId, { grade, feedback });
        showAlert('הציון נשמר בהצלחה!', 'success');
        
        // שליחת התראה לתלמיד (ולשותף אם יש) שהציון התעדכן
        await notifyStudentsGradeUpdate(result);
        
        // סגירת המודל ורענון הנתונים
        document.getElementById('gradeModal').style.display = 'none';
        document.getElementById('gradeSubmissionForm').reset();
        
        loadAllSubmissions();
        loadAverageGrades();
    } catch (error) {
        showAlert('שגיאה בשמירת הציון: ' + error.message, 'error');
    } finally {
        showLoading(false);
    }
}

// פונקציה לשליחת התראה לתלמידים על עדכון הציון
async function notifyStudentsGradeUpdate(gradeResult) {
    try {
        // אם השרת החזיר מידע על התלמידים שצריכים עדכון
        if (gradeResult && gradeResult.studentsToNotify) {
            console.log('שליחת התראות לתלמידים:', gradeResult.studentsToNotify);
            
            // כאן ניתן להוסיף לוגיקה לשליחת התראות בזמן אמת
            // לעת עתה נדפיס לקונסול לצורך דיבאג
        }
    } catch (error) {
        console.error('שגיאה בשליחת התראות:', error);
    }
}

async function loadAverageGrades() {
    try {
        const averages = await apiService.getAverageGrades();
        const submissions = await apiService.getAllSubmissions();
        
        // חישוב מספר הגשות לכל מטלה - כל הגשה עם שותף נספרת כ-2
        const submissionCounts = {};
        submissions.forEach(submission => {
            const assignmentTitle = submission.assignmentId?.title || submission.assignmentTitle || 'Unknown';
            // אם יש שותף, נספור 2 הגשות, אחרת 1
            const countToAdd = submission.partnerId ? 2 : 1;
            submissionCounts[assignmentTitle] = (submissionCounts[assignmentTitle] || 0) + countToAdd;
        });
        
        console.log('Submission counts:', submissionCounts);
        
        // הוספת מספר ההגשות לממוצעים
        const enrichedAverages = averages.map(avg => ({
            ...avg,
            submissionCount: submissionCounts[avg.assignmentTitle] || 0
        }));
        
        console.log('Enriched averages:', enrichedAverages);
        
        displayAverages(enrichedAverages);
    } catch (error) {
        console.error('שגיאה בטעינת הממוצעים:', error);
    }
}

function displayAverages(averages) {
    const averagesList = document.getElementById('averagesList');
    
    console.log('Averages received:', averages);
    
    if (!averages || averages.length === 0) {
        averagesList.innerHTML = '<div class="no-data">אין נתוני ממוצעים עדיין</div>';
        return;
    }

    averagesList.innerHTML = averages.map(avg => {
        console.log('Average item:', avg);
        
        // טיפול בכותרת המטלה
        let assignmentTitle = avg.assignmentTitle || avg._id || 'מטלה';
        
        // טיפול במספר ההגשות
        let submissionCount = avg.submissionCount || avg.count || 0;
        
        return `
        <div class="average-card">
            <h4>${assignmentTitle}</h4>
            <div class="average-value ${getGradeClass(avg.average)}">
                ${avg.average ? avg.average.toFixed(1) : '0.0'}
            </div>
            <div class="average-details">
                <span>מספר הגשות: ${submissionCount}</span>
            </div>
        </div>
        `;
    }).join('');
}

function showCreateForm() {
    const modal = document.getElementById('createModal');
    modal.style.display = 'block';
    
    // סגירת המודל
    document.querySelector('.close').onclick = function() {
        modal.style.display = 'none';
        document.getElementById('createAssignmentForm').reset();
    }
    
    window.onclick = function(event) {
        if (event.target == modal) {
            modal.style.display = 'none';
            document.getElementById('createAssignmentForm').reset();
        }
    }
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
    if (!progressBar) return;
    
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
    if (!progressBar) return;
    
    progressFill.style.width = '100%';
    
    setTimeout(() => {
        progressBar.classList.remove('active');
        progressFill.style.width = '0%';
    }, 300);
}